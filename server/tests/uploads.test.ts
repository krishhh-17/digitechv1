import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { Category } from '../src/models/Category';
import { Product } from '../src/models/Product';
import { seedAdmin } from '../src/scripts/seedAdmin';
import {
  createTestApp,
  registerTestDatabaseHooks,
  seedCatalogFixture,
} from './setup';

const { mockUploadBufferToCloudinary, mockDestroyCloudinaryAsset } =
  vi.hoisted(() => ({
    mockUploadBufferToCloudinary: vi.fn(),
    mockDestroyCloudinaryAsset: vi.fn(),
  }));

vi.mock('../src/config/cloudinary', () => ({
  uploadBufferToCloudinary: mockUploadBufferToCloudinary,
  destroyCloudinaryAsset: mockDestroyCloudinaryAsset,
  getCloudinaryOptimizedUrl: vi.fn(
    (publicId: string) =>
      `https://res.cloudinary.com/demo/image/upload/f_auto,q_auto/${publicId}`
  ),
}));

registerTestDatabaseHooks();

const app = createTestApp();
const ADMIN_PASS = 'AdminPass!2026';

async function getAuthenticatedAdminAgent() {
  await seedAdmin({
    email: 'admin@digitech.test',
    password: ADMIN_PASS,
  });
  const agent = request.agent(app);
  const res = await agent
    .post('/api/v1/auth/login')
    .send({ email: 'admin@digitech.test', password: ADMIN_PASS });
  expect(res.status).toBe(200);
  return agent;
}

describe('M2 Cloudinary Uploads & Asset Lifecycle Acceptance Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUploadBufferToCloudinary.mockImplementation(
      async (_buffer: Buffer, options: { folder: string }) => ({
        url: `https://res.cloudinary.com/digitech-test/image/upload/v1700000000/${options.folder}/sample.webp`,
        publicId: `${options.folder}/sample`,
        width: 800,
        height: 600,
        format: 'webp',
      })
    );
    mockDestroyCloudinaryAsset.mockResolvedValue({ result: 'ok' });
  });

  describe('POST /api/v1/admin/uploads/image', () => {
    it('rejects missing file (400 FILE_REQUIRED), invalid MIME type (400 INVALID_FILE_TYPE), and files > 5 MB (400 FILE_TOO_LARGE)', async () => {
      const agent = await getAuthenticatedAdminAgent();

      const missingRes = await agent.post('/api/v1/admin/uploads/image');
      expect(missingRes.status).toBe(400);
      expect(missingRes.body.error.code).toBe('FILE_REQUIRED');

      const badMimeRes = await agent
        .post('/api/v1/admin/uploads/image')
        .attach('image', Buffer.from('plain text'), {
          filename: 'notes.txt',
          contentType: 'text/plain',
        });
      expect(badMimeRes.status).toBe(400);
      expect(badMimeRes.body.error.code).toBe('INVALID_FILE_TYPE');

      const oversized = Buffer.alloc(5 * 1024 * 1024 + 1, 0xff);
      const oversizedRes = await agent
        .post('/api/v1/admin/uploads/image')
        .attach('image', oversized, {
          filename: 'huge.jpg',
          contentType: 'image/jpeg',
        });
      expect(oversizedRes.status).toBe(400);
      expect(oversizedRes.body.error.code).toBe('FILE_TOO_LARGE');

      expect(mockUploadBufferToCloudinary).not.toHaveBeenCalled();
    });

    it('uploads valid JPEG, PNG, and WebP to sanitized product or category folders', async () => {
      const agent = await getAuthenticatedAdminAgent();

      const jpegRes = await agent
        .post('/api/v1/admin/uploads/image')
        .field('productSlug', 'Ultra-Wide Monitor 49"!')
        .attach('image', Buffer.from('fake-jpeg-bytes'), {
          filename: 'monitor.jpg',
          contentType: 'image/jpeg',
        });
      expect(jpegRes.status).toBe(201);
      expect(jpegRes.body).toMatchObject({
        publicId: 'digitech/products/ultra-wide-monitor-49/sample',
        width: 800,
        height: 600,
        format: 'webp',
      });
      expect(jpegRes.body.url).toContain(
        'digitech/products/ultra-wide-monitor-49/sample'
      );

      const pngRes = await agent
        .post('/api/v1/admin/uploads/image')
        .attach('image', Buffer.from('fake-png-bytes'), {
          filename: 'general.png',
          contentType: 'image/png',
        });
      expect(pngRes.status).toBe(201);
      expect(pngRes.body.publicId).toBe('digitech/products/general/sample');

      const webpCatRes = await agent
        .post('/api/v1/admin/uploads/image')
        .field('scope', 'categories')
        .attach('image', Buffer.from('fake-webp-bytes'), {
          filename: 'cat.webp',
          contentType: 'image/webp',
        });
      expect(webpCatRes.status).toBe(201);
      expect(webpCatRes.body.publicId).toBe('digitech/categories/sample');
      expect(mockUploadBufferToCloudinary).toHaveBeenCalledTimes(3);
    });
  });

  describe('DELETE /api/v1/admin/uploads/image', () => {
    it('rejects non-digitech/ publicIds (400 INVALID_PUBLIC_ID) and deletes valid digitech/ publicIds', async () => {
      const agent = await getAuthenticatedAdminAgent();

      for (const badId of [
        '',
        'other/folder/img',
        'digitech/',
        'digitech/products/../secret',
        'digitech/products\\win',
      ]) {
        const res = await agent
          .delete('/api/v1/admin/uploads/image')
          .send({ publicId: badId });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('INVALID_PUBLIC_ID');
      }
      expect(mockDestroyCloudinaryAsset).not.toHaveBeenCalled();

      const bodyDeleteRes = await agent
        .delete('/api/v1/admin/uploads/image')
        .send({ publicId: 'digitech/products/sample-item' });
      expect(bodyDeleteRes.status).toBe(200);
      expect(bodyDeleteRes.body).toEqual({
        deleted: true,
        publicId: 'digitech/products/sample-item',
      });

      const queryDeleteRes = await agent
        .delete('/api/v1/admin/uploads/image')
        .query({ publicId: 'digitech/categories/cat-thumb' });
      expect(queryDeleteRes.status).toBe(200);
      expect(mockDestroyCloudinaryAsset).toHaveBeenNthCalledWith(
        1,
        'digitech/products/sample-item'
      );
      expect(mockDestroyCloudinaryAsset).toHaveBeenNthCalledWith(
        2,
        'digitech/categories/cat-thumb'
      );
    });
  });

  describe('Product & Category DB-committed Cloudinary cleanup', () => {
    it('destroys removed product publicIds on PATCH and all publicIds on DELETE, but skips destroy if DB commit fails', async () => {
      await seedCatalogFixture();
      const agent = await getAuthenticatedAdminAgent();
      const category = await Category.findOne({ slug: 'electronics' }).lean();

      const p1 = await Product.create({
        legacyId: 21,
        sku: 'DT-0021',
        title: 'Asset Tracked Product',
        slug: 'asset-tracked-product-21',
        description: 'Product with Cloudinary images',
        price: 120,
        category: category!._id,
        images: [
          {
            url: 'https://res.cloudinary.com/demo/image/upload/v1/digitech/products/keep.jpg',
            publicId: 'digitech/products/keep',
            alt: 'Keep',
            isPrimary: true,
          },
          {
            url: 'https://res.cloudinary.com/demo/image/upload/v1/digitech/products/remove.jpg',
            publicId: 'digitech/products/remove',
            alt: 'Remove',
            isPrimary: false,
          },
        ],
      });

      // Failed DB update (duplicate SKU DT-0001) must NOT destroy existing assets
      const failedPatch = await agent
        .patch(`/api/v1/admin/products/${p1._id}`)
        .send({
          sku: 'DT-0001',
          images: [],
        });
      expect(failedPatch.status).toBe(409);
      expect(mockDestroyCloudinaryAsset).not.toHaveBeenCalled();

      // Successful PATCH removing one image destroys only the removed publicId
      const okPatch = await agent
        .patch(`/api/v1/admin/products/${p1._id}`)
        .send({
          images: [
            {
              url: 'https://res.cloudinary.com/demo/image/upload/v1/digitech/products/keep.jpg',
              publicId: 'digitech/products/keep',
              alt: 'Keep',
              isPrimary: true,
            },
          ],
        });
      expect(okPatch.status).toBe(200);
      expect(mockDestroyCloudinaryAsset).toHaveBeenCalledTimes(1);
      expect(mockDestroyCloudinaryAsset).toHaveBeenCalledWith(
        'digitech/products/remove'
      );

      vi.clearAllMocks();

      // Missing product delete (404) must not invoke destroy
      const missingDelete = await agent.delete(
        '/api/v1/admin/products/507f1f77bcf86cd799439011'
      );
      expect(missingDelete.status).toBe(404);
      expect(mockDestroyCloudinaryAsset).not.toHaveBeenCalled();

      // Successful DELETE destroys remaining attached publicId
      const okDelete = await agent.delete(`/api/v1/admin/products/${p1._id}`);
      expect(okDelete.status).toBe(200);
      expect(mockDestroyCloudinaryAsset).toHaveBeenCalledTimes(1);
      expect(mockDestroyCloudinaryAsset).toHaveBeenCalledWith(
        'digitech/products/keep'
      );
    });

    it('destroys replaced/removed category thumbnail publicId only after DB commit succeeds', async () => {
      await seedCatalogFixture();
      const agent = await getAuthenticatedAdminAgent();

      const catRes = await agent.post('/api/v1/admin/categories').send({
        name: 'Audio Systems',
        thumbnail: {
          url: 'https://res.cloudinary.com/demo/image/upload/v1/digitech/categories/audio-1.jpg',
          publicId: 'digitech/categories/audio-1',
        },
      });
      expect(catRes.status).toBe(201);
      const catId = catRes.body.category._id as string;

      // Failed DB update (duplicate slug 'electronics') must NOT destroy audio-1
      const failedCatPatch = await agent
        .patch(`/api/v1/admin/categories/${catId}`)
        .send({ slug: 'electronics', thumbnail: null });
      expect(failedCatPatch.status).toBe(409);
      expect(mockDestroyCloudinaryAsset).not.toHaveBeenCalled();

      // Replace thumbnail -> destroys audio-1
      const replaceRes = await agent
        .patch(`/api/v1/admin/categories/${catId}`)
        .send({
          thumbnail: {
            url: 'https://res.cloudinary.com/demo/image/upload/v1/digitech/categories/audio-2.jpg',
            publicId: 'digitech/categories/audio-2',
          },
        });
      expect(replaceRes.status).toBe(200);
      expect(mockDestroyCloudinaryAsset).toHaveBeenCalledWith(
        'digitech/categories/audio-1'
      );

      vi.clearAllMocks();

      // Attach a product so DELETE returns 409 CATEGORY_IN_USE without destroying audio-2
      const prodRes = await agent.post('/api/v1/admin/products').send({
        title: 'Studio Monitor',
        description: 'Active speaker',
        price: 250,
        category: catId,
      });
      expect(prodRes.status).toBe(201);

      const blockedDelete = await agent.delete(
        `/api/v1/admin/categories/${catId}`
      );
      expect(blockedDelete.status).toBe(409);
      expect(blockedDelete.body.error.code).toBe('CATEGORY_IN_USE');
      expect(mockDestroyCloudinaryAsset).not.toHaveBeenCalled();

      // Remove product, then delete category -> destroys audio-2
      await agent.delete(`/api/v1/admin/products/${prodRes.body.product._id}`);
      vi.clearAllMocks();

      const okDelete = await agent.delete(`/api/v1/admin/categories/${catId}`);
      expect(okDelete.status).toBe(200);
      expect(mockDestroyCloudinaryAsset).toHaveBeenCalledWith(
        'digitech/categories/audio-2'
      );
    });
  });
});
