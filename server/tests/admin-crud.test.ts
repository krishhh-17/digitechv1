import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { Category } from '../src/models/Category';
import { Enquiry } from '../src/models/Enquiry';
import { Product } from '../src/models/Product';
import { seedAdmin } from '../src/scripts/seedAdmin';
import {
  createTestApp,
  registerTestDatabaseHooks,
  seedCatalogFixture,
} from './setup';

vi.mock('../src/config/cloudinary', () => ({
  uploadBufferToCloudinary: vi.fn(),
  destroyCloudinaryAsset: vi.fn(async () => ({ result: 'ok' })),
  getCloudinaryOptimizedUrl: vi.fn((publicId: string) => publicId),
}));

registerTestDatabaseHooks();

const app = createTestApp();
const ADMIN_PASS = 'AdminPass!2026';

async function getAdminAgent() {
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

describe('M2 Admin Dashboard & Catalog CRUD Acceptance Tests', () => {
  describe('GET /api/v1/admin/dashboard', () => {
    it('computes KPIs, quotedValue across quoted and won (quotedAmount ?? totalAmount), enquiryBreakdown, and recentEnquiries', async () => {
      await seedCatalogFixture();
      const agent = await getAdminAgent();

      const electronics = await Category.findOne({ slug: 'electronics' }).lean();
      // Deactivate 1 seeded product and set 2 seeded products out of stock
      await Product.updateOne(
        { legacyId: 1 },
        { $set: { isActive: false, stockQty: 0 } }
      );
      await Product.updateOne({ legacyId: 2 }, { $set: { stockQty: 0 } });
      await Category.updateOne(
        { slug: 'jewelery' },
        { $set: { isActive: false } }
      );

      const sampleProd = await Product.findOne({ legacyId: 9 }).lean();

      await Enquiry.create([
        {
          referenceId: 'DTQ-260101-0001',
          fullName: 'Alice New',
          email: 'alice@example.com',
          requestType: 'Quotation Request',
          items: [
            {
              productId: sampleProd!._id,
              legacyId: sampleProd!.legacyId,
              sku: sampleProd!.sku,
              title: sampleProd!.title,
              unitPrice: 64,
              quantity: 2,
            },
          ],
          totalAmount: 128,
          status: 'new',
        },
        {
          referenceId: 'DTQ-260101-0002',
          fullName: 'Bob Reviewing',
          email: 'bob@example.com',
          requestType: 'Technical Support',
          items: [],
          totalAmount: 0,
          status: 'reviewing',
        },
        {
          referenceId: 'DTQ-260101-0003',
          fullName: 'Carol Quoted Override',
          email: 'carol@example.com',
          requestType: 'Bulk Order Enquiry',
          items: [],
          totalAmount: 500,
          quotedAmount: 450.25,
          status: 'quoted',
        },
        {
          referenceId: 'DTQ-260101-0004',
          fullName: 'Dave Quoted Fallback',
          email: 'dave@example.com',
          requestType: 'Quotation Request',
          items: [],
          totalAmount: 300.5,
          status: 'quoted',
        },
        {
          referenceId: 'DTQ-260101-0005',
          fullName: 'Eve Won',
          email: 'eve@example.com',
          requestType: 'Quotation Request',
          items: [],
          totalAmount: 1000,
          quotedAmount: 920.75,
          status: 'won',
        },
        {
          referenceId: 'DTQ-260101-0006',
          fullName: 'Frank Closed',
          email: 'frank@example.com',
          requestType: 'Installation Consultation',
          items: [],
          totalAmount: 200,
          status: 'closed',
        },
      ]);

      expect(electronics).not.toBeNull();

      const res = await agent.get('/api/v1/admin/dashboard');
      expect(res.status).toBe(200);

      expect(res.body.kpis).toEqual({
        totalProducts: 20,
        activeProducts: 19,
        outOfStockCount: 2,
        activeCategories: 3,
        totalEnquiries: 6,
        newEnquiries: 1,
        quotedEnquiries: 2,
        // quoted (450.25 + 300.50) + won (920.75) = 1671.5
        quotedValue: 1671.5,
        paidPaymentsCount: 0,
        paidRevenue: 0,
      });

      expect(res.body.enquiryBreakdown).toEqual({
        new: 1,
        reviewing: 1,
        quoted: 2,
        won: 1,
        closed: 1,
      });

      expect(Array.isArray(res.body.recentEnquiries)).toBe(true);
      expect(res.body.recentEnquiries).toHaveLength(6);
    });
  });

  describe('Admin Products CRUD (/api/v1/admin/products)', () => {
    it('lists inactive/draft products and supports search, category, isActive, and pagination filters', async () => {
      await seedCatalogFixture();
      const agent = await getAdminAgent();

      await Product.updateOne({ legacyId: 1 }, { $set: { isActive: false } });
      await Product.updateOne({ legacyId: 2 }, { $set: { isActive: false } });

      const allRes = await agent
        .get('/api/v1/admin/products')
        .query({ limit: '10', page: '1' });
      expect(allRes.status).toBe(200);
      expect(allRes.body.pagination).toEqual({
        page: 1,
        limit: 10,
        total: 20,
        totalPages: 2,
      });

      const inactiveRes = await agent
        .get('/api/v1/admin/products')
        .query({ isActive: 'false' });
      expect(inactiveRes.status).toBe(200);
      expect(inactiveRes.body.pagination.total).toBe(2);
      expect(
        inactiveRes.body.products.every(
          (p: { isActive: boolean }) => p.isActive === false
        )
      ).toBe(true);

      const searchCatRes = await agent
        .get('/api/v1/admin/products')
        .query({ category: 'electronics', search: 'Samsung', isActive: 'true' });
      expect(searchCatRes.status).toBe(200);
      expect(searchCatRes.body.products).toHaveLength(1);
      expect(searchCatRes.body.products[0].sku).toBe('DT-0014');
    });

    it('creates products with auto-assigned legacyId (21+), sku, and unique slug, and validates image limit & ObjectIds', async () => {
      await seedCatalogFixture();
      const agent = await getAdminAgent();
      const electronics = await Category.findOne({ slug: 'electronics' }).lean();

      const create1 = await agent.post('/api/v1/admin/products').send({
        title: 'Commercial NAS Rack 8-Bay',
        description: '8-bay enterprise network attached storage chassis.',
        price: 1299.5,
        category: String(electronics!._id),
        stockQty: 15,
        isFeatured: true,
        specs: { Bays: '8 x 3.5"', Network: '10GbE Dual' },
      });
      expect(create1.status).toBe(201);
      expect(create1.body.product).toMatchObject({
        legacyId: 21,
        id: 21,
        sku: 'DT-0021',
        slug: 'commercial-nas-rack-8-bay',
        stockQty: 15,
        isFeatured: true,
        isActive: true,
        specs: { Bays: '8 x 3.5"', Network: '10GbE Dual' },
      });

      // Duplicate title auto-disambiguates slug and increments legacyId to 22
      const create2 = await agent.post('/api/v1/admin/products').send({
        title: 'Commercial NAS Rack 8-Bay',
        description: 'Second revision NAS unit.',
        price: 1399.5,
        category: String(electronics!._id),
      });
      expect(create2.status).toBe(201);
      expect(create2.body.product.legacyId).toBe(22);
      expect(create2.body.product.sku).toBe('DT-0022');
      expect(create2.body.product.slug).toBe('commercial-nas-rack-8-bay-22');

      // Reject > 5 images
      const sixImages = Array.from({ length: 6 }, (_, i) => ({
        url: `https://example.com/img-${i}.jpg`,
        publicId: '',
        alt: `Img ${i}`,
        isPrimary: i === 0,
      }));
      const tooManyImages = await agent.post('/api/v1/admin/products').send({
        title: 'Too Many Images',
        description: 'Should fail validation',
        price: 10,
        category: String(electronics!._id),
        images: sixImages,
      });
      expect(tooManyImages.status).toBe(400);
      expect(tooManyImages.body.error.code).toBe('VALIDATION_ERROR');

      // Reject invalid :id across GET / PATCH / DELETE
      for (const method of ['get', 'patch', 'delete'] as const) {
        const invalidIdRes = await agent[method](
          '/api/v1/admin/products/not-a-mongo-id'
        );
        expect(invalidIdRes.status).toBe(400);
        expect(invalidIdRes.body.error.code).toBe('INVALID_ID');
      }

      // Update & delete
      const prodId = create1.body.product._id as string;
      const patchRes = await agent
        .patch(`/api/v1/admin/products/${prodId}`)
        .send({ price: 1199, isActive: false });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.product.price).toBe(1199);
      expect(patchRes.body.product.isActive).toBe(false);

      const getRes = await agent.get(`/api/v1/admin/products/${prodId}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.product.isActive).toBe(false);

      const delRes = await agent.delete(`/api/v1/admin/products/${prodId}`);
      expect(delRes.status).toBe(200);
      expect(delRes.body).toEqual({ deleted: true, id: prodId });

      const getAfterDel = await agent.get(`/api/v1/admin/products/${prodId}`);
      expect(getAfterDel.status).toBe(404);
    });
  });

  describe('Admin Categories CRUD (/api/v1/admin/categories)', () => {
    it('creates, lists, updates, deletes categories, and blocks deletion (409 CATEGORY_IN_USE) when referenced by products', async () => {
      await seedCatalogFixture();
      const agent = await getAdminAgent();

      // Seeded electronics has 6 products -> delete must return 409 CATEGORY_IN_USE
      const electronics = await Category.findOne({ slug: 'electronics' }).lean();
      const blockedDelete = await agent.delete(
        `/api/v1/admin/categories/${electronics!._id}`
      );
      expect(blockedDelete.status).toBe(409);
      expect(blockedDelete.body.error.code).toBe('CATEGORY_IN_USE');

      // Create new inactive category
      const createRes = await agent.post('/api/v1/admin/categories').send({
        name: 'Power Backup',
        description: 'UPS and surge units',
        sortOrder: 5,
        isActive: false,
      });
      expect(createRes.status).toBe(201);
      expect(createRes.body.category).toMatchObject({
        name: 'Power Backup',
        slug: 'power-backup',
        sortOrder: 5,
        isActive: false,
        productCount: 0,
      });
      const catId = createRes.body.category._id as string;

      // Admin list includes inactive category
      const listRes = await agent.get('/api/v1/admin/categories');
      expect(listRes.status).toBe(200);
      expect(listRes.body.categories).toHaveLength(5);

      // Update category
      const patchRes = await agent
        .patch(`/api/v1/admin/categories/${catId}`)
        .send({ name: 'UPS & Power Backup', isActive: true });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.category.name).toBe('UPS & Power Backup');
      expect(patchRes.body.category.isActive).toBe(true);

      // Delete unused category succeeds
      const deleteRes = await agent.delete(
        `/api/v1/admin/categories/${catId}`
      );
      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body).toEqual({ deleted: true, id: catId });

      // Invalid category ID -> 400 INVALID_ID
      const invalidCatRes = await agent.delete(
        '/api/v1/admin/categories/bad-id'
      );
      expect(invalidCatRes.status).toBe(400);
      expect(invalidCatRes.body.error.code).toBe('INVALID_ID');
    });
  });
});
