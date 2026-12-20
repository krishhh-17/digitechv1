import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getOptimizedImageUrl } from '../../src/utils/storeUtils';
import { env } from '../src/config/env';
import { Category } from '../src/models/Category';
import { Counter, PRODUCT_LEGACY_ID_COUNTER } from '../src/models/Counter';
import { Enquiry } from '../src/models/Enquiry';
import { Product } from '../src/models/Product';
import { User, type UserRole } from '../src/models/User';
import { applyCloudinaryAutoTransform } from '../src/modules/products/products.mapper';
import { BCRYPT_COST, seedAdmin } from '../src/scripts/seedAdmin';
import { seedCatalog } from '../src/scripts/seedCatalog';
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
const EDITOR_PASS = 'EditorPass!2026';

async function createUser(params: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isActive?: boolean;
}) {
  const passwordHash = await bcrypt.hash(params.password, BCRYPT_COST);
  return User.create({
    name: params.name,
    email: params.email,
    passwordHash,
    role: params.role,
    isActive: params.isActive ?? true,
  });
}

async function loginAs(email: string, password: string) {
  const agent = request.agent(app);
  const res = await agent.post('/api/v1/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  return agent;
}

describe('Gate 2 Empirical Challenging Probes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUploadBufferToCloudinary.mockImplementation(
      async (_buffer: Buffer, options: { folder: string }) => ({
        url: `https://res.cloudinary.com/digitech-test/image/upload/v1700000000/${options.folder}/probe.webp`,
        publicId: `${options.folder}/probe`,
        width: 640,
        height: 480,
        format: 'webp',
      })
    );
    mockDestroyCloudinaryAsset.mockResolvedValue({ result: 'ok' });
  });

  describe('1. Regex / ReDoS & special-character search probes', () => {
    it('handles ReDoS and regex metacharacters safely in public products, admin products, and admin enquiries search', async () => {
      await seedCatalogFixture();
      await seedAdmin({ email: 'admin@digitech.test', password: ADMIN_PASS });
      const adminAgent = await loginAs('admin@digitech.test', ADMIN_PASS);

      const category = await Category.findOne({ slug: 'electronics' }).lean();
      await Product.create({
        legacyId: 21,
        sku: 'DT-0021',
        title: `${'a'.repeat(30)}! Special [Drive] \\ USB 3.0`,
        slug: 'special-drive-21',
        description: 'Contains literal $regex and (a+)+ pattern',
        price: 99,
        category: category!._id,
        stockQty: 5,
      });

      await Enquiry.create({
        referenceId: 'DTQ-260101-9001',
        fullName: 'Alice (a+)+ [Test]',
        companyName: 'Regex \\ Corp',
        email: 'alice@regex.test',
        requestType: 'Technical Support',
        items: [],
        totalAmount: 0,
        status: 'new',
      });

      const adversarialQueries = [
        '(a+)+',
        '(a+)+$',
        '((((((((((a+)+)+)+)+)+)+)+)+)+$',
        '[',
        '\\',
        '$regex',
        '.*',
        '^$',
      ];

      const start = Date.now();
      for (const q of adversarialQueries) {
        const pubRes = await request(app)
          .get('/api/v1/products')
          .query({ search: q });
        expect(pubRes.status).toBe(200);

        const adminProdRes = await adminAgent
          .get('/api/v1/admin/products')
          .query({ search: q });
        expect(adminProdRes.status).toBe(200);

        const adminEnqRes = await adminAgent
          .get('/api/v1/admin/enquiries')
          .query({ search: q });
        expect(adminEnqRes.status).toBe(200);
      }
      const elapsedMs = Date.now() - start;
      expect(elapsedMs).toBeLessThan(3000);

      // Literal match check: searching "(a+)+" finds the product containing literal "(a+)+"
      const literalParenRes = await request(app)
        .get('/api/v1/products')
        .query({ search: '(a+)+' });
      expect(literalParenRes.status).toBe(200);
      expect(literalParenRes.body.products).toHaveLength(1);
      expect(literalParenRes.body.products[0].sku).toBe('DT-0021');

      // Literal dot check: "3.0" should match "USB 3.0" (legacyId 9 & 21) and NOT arbitrary "3X0"
      await Product.create({
        legacyId: 22,
        sku: 'DT-0022',
        title: 'Adapter 3X0',
        slug: 'adapter-3x0-22',
        description: 'No dot here',
        price: 19,
        category: category!._id,
        stockQty: 5,
      });
      const dotRes = await request(app)
        .get('/api/v1/products')
        .query({ search: '3.0' });
      expect(dotRes.status).toBe(200);
      const skus = dotRes.body.products.map((p: { sku: string }) => p.sku);
      expect(skus).toContain('DT-0021');
      expect(skus).not.toContain('DT-0022');
    });
  });

  describe('2. Concurrent product creation & Counter legacyId increments', () => {
    it('assigns unique sequential legacyId, sku, and slug for 5 concurrent product creations with distinct titles', async () => {
      await seedCatalogFixture();
      await seedAdmin({ email: 'admin@digitech.test', password: ADMIN_PASS });
      const adminAgent = await loginAs('admin@digitech.test', ADMIN_PASS);
      const category = await Category.findOne({ slug: 'electronics' }).lean();

      const responses = await Promise.all(
        [1, 2, 3, 4, 5].map((i) =>
          adminAgent.post('/api/v1/admin/products').send({
            title: `Concurrent Distinct Hardware ${i}`,
            description: `Description ${i}`,
            price: 100 + i,
            category: String(category!._id),
            stockQty: 10,
          })
        )
      );

      for (const res of responses) {
        expect(res.status).toBe(201);
      }

      const legacyIds = responses.map((r) => r.body.product.legacyId as number);
      const skus = responses.map((r) => r.body.product.sku as string);
      const slugs = responses.map((r) => r.body.product.slug as string);

      expect(new Set(legacyIds).size).toBe(5);
      expect(new Set(skus).size).toBe(5);
      expect(new Set(slugs).size).toBe(5);
      expect(legacyIds.slice().sort((a, b) => a - b)).toEqual([21, 22, 23, 24, 25]);
    });

    it('handles 5 concurrent product creations with IDENTICAL titles and omitted slug without E11000 collision', async () => {
      await seedCatalogFixture();
      await seedAdmin({ email: 'admin@digitech.test', password: ADMIN_PASS });
      const adminAgent = await loginAs('admin@digitech.test', ADMIN_PASS);
      const category = await Category.findOne({ slug: 'electronics' }).lean();

      const responses = await Promise.all(
        [1, 2, 3, 4, 5].map(() =>
          adminAgent.post('/api/v1/admin/products').send({
            title: 'Identical Concurrent Switch',
            description: 'Duplicate title without explicit slug',
            price: 299,
            category: String(category!._id),
            stockQty: 10,
          })
        )
      );

      for (const res of responses) {
        expect(res.status).toBe(201);
      }

      const slugs = responses.map((r) => r.body.product.slug as string);
      expect(new Set(slugs).size).toBe(5);
    });
  });

  describe('3. Concurrent seedCatalog() idempotency', () => {
    it('completes Promise.all([seedCatalog(), seedCatalog()]) cleanly without E11000 errors', async () => {
      const [res1, res2] = await Promise.all([seedCatalog(), seedCatalog()]);
      expect(res1.categoriesSeeded).toBe(4);
      expect(res2.productsSeeded).toBe(20);
      expect(await Category.countDocuments({})).toBe(4);
      expect(await Product.countDocuments({})).toBe(20);

      const counter = await Counter.findById(PRODUCT_LEGACY_ID_COUNTER).lean();
      expect(counter?.seq).toBe(20);
    });
  });

  describe('4. RBAC & JWT boundary edge cases', () => {
    it('rejects tampered and expired JWTs via both cookie and Bearer header', async () => {
      const admin = await seedAdmin({
        email: 'admin@digitech.test',
        password: ADMIN_PASS,
      });

      const validToken = jwt.sign(
        { sub: admin.id, email: admin.email, role: 'admin' },
        env.JWT_SECRET,
        { expiresIn: '1h' }
      );
      const parts = validToken.split('.');
      const tamperedToken = `${parts[0]}.${parts[1]}.tamperedSignature123`;

      const expiredToken = jwt.sign(
        { sub: admin.id, email: admin.email, role: 'admin' },
        env.JWT_SECRET,
        { expiresIn: -10 }
      );

      for (const badToken of [tamperedToken, expiredToken]) {
        const bearerRes = await request(app)
          .get('/api/v1/admin/dashboard')
          .set('Authorization', `Bearer ${badToken}`);
        expect(bearerRes.status).toBe(401);

        const cookieRes = await request(app)
          .get('/api/v1/admin/dashboard')
          .set('Cookie', [`digitech_token=${badToken}`]);
        expect(cookieRes.status).toBe(401);
      }
    });

    it('checks Bearer vs cookie precedence and inactive admin holding unexpired cookie', async () => {
      const admin = await seedAdmin({
        email: 'admin@digitech.test',
        password: ADMIN_PASS,
      });
      const editor = await createUser({
        name: 'Editor User',
        email: 'editor@digitech.test',
        password: EDITOR_PASS,
        role: 'editor',
      });

      const adminToken = jwt.sign(
        { sub: admin.id, email: admin.email, role: 'admin' },
        env.JWT_SECRET,
        { expiresIn: '1h' }
      );
      const editorToken = jwt.sign(
        { sub: String(editor._id), email: editor.email, role: 'editor' },
        env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      // Cookie takes precedence over Bearer header
      const cookieWinsRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', [`digitech_token=${editorToken}`])
        .set('Authorization', `Bearer ${adminToken}`);
      expect(cookieWinsRes.status).toBe(200);
      expect(cookieWinsRes.body.user.role).toBe('editor');

      // What if cookie is stale/invalid while Bearer is valid?
      const staleCookieValidBearer = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', ['digitech_token=invalid.stale.cookie'])
        .set('Authorization', `Bearer ${adminToken}`);
      expect(staleCookieValidBearer.status).toBe(401);

      // Inactive admin holding unexpired cookie
      const adminAgent = await loginAs('admin@digitech.test', ADMIN_PASS);
      await User.updateOne({ _id: admin.id }, { $set: { isActive: false } });
      const resAfterDeactivate = await adminAgent.get('/api/v1/admin/products');
      expect(resAfterDeactivate.status).toBe(401);
    });

    it('blocks editor with 403 on every admin-only route', async () => {
      await seedCatalogFixture();
      await createUser({
        name: 'Editor User',
        email: 'editor@digitech.test',
        password: EDITOR_PASS,
        role: 'editor',
      });
      const editorAgent = await loginAs('editor@digitech.test', EDITOR_PASS);
      const product = await Product.findOne({ legacyId: 1 }).lean();
      const category = await Category.findOne({ slug: 'electronics' }).lean();

      const checks = [
        editorAgent.delete(`/api/v1/admin/products/${product!._id}`),
        editorAgent.post('/api/v1/admin/categories').send({ name: 'Blocked' }),
        editorAgent
          .patch(`/api/v1/admin/categories/${category!._id}`)
          .send({ name: 'Blocked' }),
        editorAgent.delete(`/api/v1/admin/categories/${category!._id}`),
        editorAgent.get('/api/v1/admin/enquiries/export'),
      ];

      for (const reqPromise of checks) {
        const res = await reqPromise;
        expect(res.status).toBe(403);
        expect(res.body.error.code).toBe('FORBIDDEN');
      }
    });
  });

  describe('5. Enquiry price/stock tampering & numeric boundary probes', () => {
    it('handles decimal rounding (0.1 + 0.2 === 0.3), duplicate identifiers for same product, and ignores injected fields', async () => {
      await seedCatalogFixture();
      const category = await Category.findOne({ slug: 'electronics' }).lean();

      const pA = await Product.create({
        legacyId: 21,
        sku: 'DT-0021',
        title: 'Penny Part A',
        slug: 'penny-part-a-21',
        description: '0.10 item',
        price: 0.1,
        category: category!._id,
        stockQty: 10,
      });
      const pB = await Product.create({
        legacyId: 22,
        sku: 'DT-0022',
        title: 'Penny Part B',
        slug: 'penny-part-b-22',
        description: '0.20 item',
        price: 0.2,
        category: category!._id,
        stockQty: 5,
      });

      // 0.1 + 0.2 rounding
      const decimalRes = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Decimal Tester',
          email: 'dec@test.local',
          requestType: 'Quotation Request',
          status: 'won',
          totalAmount: 0.01,
          items: [
            { productId: pA.legacyId, quantity: 1, unitPrice: 0.01 },
            { productId: pB.legacyId, quantity: 1, unitPrice: 0.01 },
          ],
        });
      expect(decimalRes.status).toBe(201);
      expect(decimalRes.body.enquiry.status).toBe('new');
      expect(decimalRes.body.enquiry.totalAmount).toBe(0.3);

      // Duplicate lines for pB across _id + legacyId + sku within stockQty (1 + 2 + 2 = 5 <= 5)
      const dupWithinStock = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Multi Identifier',
          email: 'multi@test.local',
          requestType: 'Quotation Request',
          items: [
            { productId: String(pB._id), quantity: 1 },
            { productId: pB.legacyId, quantity: 2 },
            { productId: pB.sku, quantity: 2 },
          ],
        });
      expect(dupWithinStock.status).toBe(201);
      expect(dupWithinStock.body.enquiry.items).toHaveLength(1);
      expect(dupWithinStock.body.enquiry.items[0].quantity).toBe(5);
      expect(dupWithinStock.body.enquiry.totalAmount).toBe(1);

      // Duplicate lines for pB across _id + legacyId + sku exceeding stockQty (2 + 2 + 2 = 6 > 5)
      const dupOverStock = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Over Stock Multi',
          email: 'over@test.local',
          requestType: 'Bulk Order Enquiry',
          items: [
            { productId: String(pB._id), quantity: 2 },
            { productId: pB.legacyId, quantity: 2 },
            { productId: pB.sku, quantity: 2 },
          ],
        });
      expect(dupOverStock.status).toBe(409);
      expect(dupOverStock.body.error.code).toBe('INSUFFICIENT_STOCK');

      // Duplicate lines summing > 999
      const dupOverMaxQty = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Over Max Qty',
          email: 'max@test.local',
          requestType: 'Bulk Order Enquiry',
          items: [
            { productId: String(pA._id), quantity: 500 },
            { productId: pA.legacyId, quantity: 500 },
          ],
        });
      expect(dupOverMaxQty.status).toBe(400);
      expect(dupOverMaxQty.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects quantity 0, quantity 1000, quotedAmount -1, and non-finite numeric strings', async () => {
      await seedCatalogFixture();
      await seedAdmin({ email: 'admin@digitech.test', password: ADMIN_PASS });
      const adminAgent = await loginAs('admin@digitech.test', ADMIN_PASS);
      const category = await Category.findOne({ slug: 'electronics' }).lean();

      for (const badQty of [0, 1000]) {
        const res = await request(app)
          .post('/api/v1/enquiries')
          .send({
            fullName: 'Qty Tester',
            email: 'qty@test.local',
            requestType: 'Quotation Request',
            items: [{ productId: 1, quantity: badQty }],
          });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }

      const enqRes = await request(app)
        .post('/api/v1/enquiries')
        .send({
          fullName: 'Quote Tester',
          email: 'quote@test.local',
          requestType: 'Quotation Request',
          items: [{ productId: 1, quantity: 1 }],
        });
      expect(enqRes.status).toBe(201);
      const enqDoc = await Enquiry.findOne({
        referenceId: enqRes.body.enquiry.referenceId,
      }).lean();

      const negQuoteRes = await adminAgent
        .patch(`/api/v1/admin/enquiries/${enqDoc!._id}`)
        .send({ quotedAmount: -1 });
      expect(negQuoteRes.status).toBe(400);
      expect(negQuoteRes.body.error.code).toBe('VALIDATION_ERROR');

      // String "Infinity" coerced by z.coerce.number() without finite guard!
      const infQuoteRes = await adminAgent
        .patch(`/api/v1/admin/enquiries/${enqDoc!._id}`)
        .send({ quotedAmount: 'Infinity' });
      expect(infQuoteRes.status).toBe(400);

      const infPriceRes = await adminAgent
        .post('/api/v1/admin/products')
        .send({
          title: 'Infinite Price Product',
          description: 'Test finite price guard',
          price: 'Infinity',
          category: String(category!._id),
        });
      expect(infPriceRes.status).toBe(400);
    });
  });

  describe('6. Cloudinary upload/cleanup & URL transform contract probes', () => {
    it('sanitizes traversal in productSlug, blocks invalid delete publicIds, and preserves kept publicIds on PATCH', async () => {
      await seedCatalogFixture();
      await seedAdmin({ email: 'admin@digitech.test', password: ADMIN_PASS });
      const adminAgent = await loginAs('admin@digitech.test', ADMIN_PASS);
      const category = await Category.findOne({ slug: 'electronics' }).lean();

      const travRes = await adminAgent
        .post('/api/v1/admin/uploads/image')
        .field('productSlug', '../../etc/passwd')
        .attach('image', Buffer.from('fake-img'), {
          filename: 'img.jpg',
          contentType: 'image/jpeg',
        });
      expect(travRes.status).toBe(201);
      expect(travRes.body.publicId).toBe('digitech/products/etc-passwd/probe');
      expect(travRes.body.publicId).not.toContain('..');

      const dotOnlySlugRes = await adminAgent
        .post('/api/v1/admin/uploads/image')
        .field('productSlug', '../..')
        .attach('image', Buffer.from('fake-img'), {
          filename: 'img.jpg',
          contentType: 'image/jpeg',
        });
      expect(dotOnlySlugRes.status).toBe(201);
      expect(dotOnlySlugRes.body.publicId).toBe('digitech/products/general/probe');

      // Delete traversal / missing / array query checks
      for (const badId of ['digitech/../other', 'digitech/products/../other', '']) {
        const res = await adminAgent
          .delete('/api/v1/admin/uploads/image')
          .send({ publicId: badId });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('INVALID_PUBLIC_ID');
      }

      const missingDelRes = await adminAgent.delete(
        '/api/v1/admin/uploads/image'
      );
      expect(missingDelRes.status).toBe(400);
      expect(missingDelRes.body.error.code).toBe('INVALID_PUBLIC_ID');

      const arrayQueryDelRes = await adminAgent.delete(
        '/api/v1/admin/uploads/image?publicId=digitech/a&publicId=digitech/b'
      );
      expect(arrayQueryDelRes.status).toBe(400);

      // PATCH product preserves kept publicId and destroys only removed one
      const createRes = await adminAgent.post('/api/v1/admin/products').send({
        title: 'Multi Asset Product',
        description: 'Has two cloudinary images and one external',
        price: 50,
        category: String(category!._id),
        images: [
          {
            url: 'https://res.cloudinary.com/demo/image/upload/v1/digitech/products/a.jpg',
            publicId: 'digitech/products/a',
            alt: 'A',
            isPrimary: true,
          },
          {
            url: 'https://res.cloudinary.com/demo/image/upload/v1/digitech/products/b.jpg',
            publicId: 'digitech/products/b',
            alt: 'B',
            isPrimary: false,
          },
          {
            url: 'https://fakestoreapi.com/img/ext.jpg',
            publicId: 'external',
            alt: 'Ext',
            isPrimary: false,
          },
        ],
      });
      expect(createRes.status).toBe(201);
      const pid = createRes.body.product._id as string;

      const patchRes = await adminAgent
        .patch(`/api/v1/admin/products/${pid}`)
        .send({
          images: [
            {
              url: 'https://res.cloudinary.com/demo/image/upload/v1/digitech/products/a.jpg',
              publicId: 'digitech/products/a',
              alt: 'A',
              isPrimary: true,
            },
          ],
        });
      expect(patchRes.status).toBe(200);
      expect(mockDestroyCloudinaryAsset).toHaveBeenCalledTimes(1);
      expect(mockDestroyCloudinaryAsset).toHaveBeenCalledWith(
        'digitech/products/b'
      );
    });

    it('combines applyCloudinaryAutoTransform (backend) and getOptimizedImageUrl (frontend) without double transforms or broken URLs', () => {
      const rawVersioned =
        'https://res.cloudinary.com/noppahxn/image/upload/v1700000000/digitech/products/switch.webp';
      const backendVersioned = applyCloudinaryAutoTransform(rawVersioned);
      expect(backendVersioned).toBe(
        'https://res.cloudinary.com/noppahxn/image/upload/f_auto,q_auto/v1700000000/digitech/products/switch.webp'
      );
      expect(getOptimizedImageUrl(backendVersioned)).toBe(
        'https://res.cloudinary.com/noppahxn/image/upload/f_auto,q_auto/v1700000000/digitech/products/switch.webp'
      );
      expect(getOptimizedImageUrl(backendVersioned, 400)).toBe(
        'https://res.cloudinary.com/noppahxn/image/upload/f_auto,q_auto,w_400/v1700000000/digitech/products/switch.webp'
      );
      expect(getOptimizedImageUrl(getOptimizedImageUrl(backendVersioned, 400), 800)).toBe(
        'https://res.cloudinary.com/noppahxn/image/upload/f_auto,q_auto,w_800/v1700000000/digitech/products/switch.webp'
      );

      const rawUnversioned =
        'https://res.cloudinary.com/noppahxn/image/upload/digitech/products/switch.webp';
      const backendUnversioned = applyCloudinaryAutoTransform(rawUnversioned);
      expect(backendUnversioned).toBe(
        'https://res.cloudinary.com/noppahxn/image/upload/f_auto,q_auto/digitech/products/switch.webp'
      );
      expect(getOptimizedImageUrl(backendUnversioned, 1200)).toBe(
        'https://res.cloudinary.com/noppahxn/image/upload/f_auto,q_auto,w_1200/digitech/products/switch.webp'
      );

      // Partial existing transform (e.g. f_auto only) should not double f_auto
      const partialTransform =
        'https://res.cloudinary.com/noppahxn/image/upload/f_auto/v1700000000/digitech/products/switch.webp';
      const backendPartial = applyCloudinaryAutoTransform(partialTransform);
      const frontendPartial = getOptimizedImageUrl(backendPartial, 400);
      expect(frontendPartial.match(/f_auto/g)?.length).toBe(1);

      // Non-Cloudinary URL remains untouched
      const externalUrl =
        'https://fakestoreapi.com/img/81fPKd-2AYL._AC_SL1500_.jpg';
      expect(getOptimizedImageUrl(applyCloudinaryAutoTransform(externalUrl), 400)).toBe(
        externalUrl
      );
    });
  });
});

