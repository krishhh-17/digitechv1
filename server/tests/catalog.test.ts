import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { connectDatabase, disconnectDatabase } from '../src/config/db';
import { Category } from '../src/models/Category';
import { Counter, PRODUCT_LEGACY_ID_COUNTER } from '../src/models/Counter';
import { Product } from '../src/models/Product';
import { seedCatalog } from '../src/scripts/seedCatalog';
import {
  createTestApp,
  getTestMongoUri,
  registerTestDatabaseHooks,
  seedCatalogFixture,
} from './setup';

registerTestDatabaseHooks();

const app = createTestApp();

describe('M1 Catalog & Health Acceptance Tests', () => {
  describe('GET /api/v1/health', () => {
    it('returns 200 with connected db status', async () => {
      const res = await request(app).get('/api/v1/health');

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        status: 'ok',
        db: 'connected',
      });
      expect(typeof res.body.uptime).toBe('number');
    });

    it('returns 503 when database is disconnected', async () => {
      await disconnectDatabase();
      try {
        const res = await request(app).get('/api/v1/health');
        expect(res.status).toBe(503);
        expect(res.body).toMatchObject({
          status: 'degraded',
          db: 'disconnected',
        });
      } finally {
        const uri = getTestMongoUri();
        if (uri) {
          await connectDatabase(uri);
        }
      }
    });
  });

  describe('seedCatalog()', () => {
    it('seeds 4 categories, 20 products with stockQty 25, counter >= 20, and is idempotent', async () => {
      const firstRun = await seedCatalog();
      expect(firstRun).toEqual({ categoriesSeeded: 4, productsSeeded: 20 });

      const categories = await Category.find().sort({ sortOrder: 1 }).lean();
      expect(categories.map((c) => c.slug)).toEqual([
        'electronics',
        'jewelery',
        'mens-clothing',
        'womens-clothing',
      ]);

      const products = await Product.find().sort({ legacyId: 1 }).lean();
      expect(products).toHaveLength(20);
      expect(products.every((p) => p.stockQty === 25)).toBe(true);
      expect(products.every((p) => p.isActive === true)).toBe(true);
      expect(products[0]?.legacyId).toBe(1);
      expect(products[0]?.sku).toBe('DT-0001');
      expect(products[19]?.legacyId).toBe(20);
      expect(products[19]?.sku).toBe('DT-0020');

      const counter = await Counter.findById(PRODUCT_LEGACY_ID_COUNTER).lean();
      expect(counter?.seq).toBeGreaterThanOrEqual(20);

      // Re-run to verify idempotency
      const secondRun = await seedCatalog();
      expect(secondRun).toEqual({ categoriesSeeded: 4, productsSeeded: 20 });
      expect(await Category.countDocuments()).toBe(4);
      expect(await Product.countDocuments()).toBe(20);
      const counterAfter = await Counter.findById(
        PRODUCT_LEGACY_ID_COUNTER
      ).lean();
      expect(counterAfter?.seq).toBeGreaterThanOrEqual(20);
    });
  });

  describe('GET /api/v1/categories', () => {
    it('returns active categories sorted by sortOrder with live active productCount excluding inactive items', async () => {
      await seedCatalogFixture();

      // Deactivate one electronics product and deactivate the jewelery category
      await Product.updateOne({ legacyId: 9 }, { $set: { isActive: false } });
      await Category.updateOne(
        { slug: 'jewelery' },
        { $set: { isActive: false } }
      );

      const res = await request(app).get('/api/v1/categories');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.categories)).toBe(true);

      const slugs = res.body.categories.map(
        (c: { slug: string }) => c.slug
      );
      expect(slugs).toEqual([
        'electronics',
        'mens-clothing',
        'womens-clothing',
      ]);

      const bySlug = Object.fromEntries(
        res.body.categories.map((c: { slug: string; productCount: number }) => [
          c.slug,
          c.productCount,
        ])
      );
      // Seeded counts: electronics=6 (minus 1 inactive = 5), mens-clothing=4, womens-clothing=6
      expect(bySlug['electronics']).toBe(5);
      expect(bySlug['mens-clothing']).toBe(4);
      expect(bySlug['womens-clothing']).toBe(6);
    });
  });

  describe('GET /api/v1/products', () => {
    it('returns seeded products satisfying the storefront Product contract', async () => {
      await seedCatalogFixture();

      const res = await request(app).get('/api/v1/products');
      expect(res.status).toBe(200);
      expect(res.body.pagination).toEqual({
        page: 1,
        limit: 50,
        total: 20,
        totalPages: 1,
      });
      expect(res.body.products).toHaveLength(20);

      const first = res.body.products[0];
      expect(typeof first.id).toBe('number');
      expect(first.id).toBe(1);
      expect(typeof first._id).toBe('string');
      expect(first.sku).toBe('DT-0001');
      expect(typeof first.slug).toBe('string');
      expect(typeof first.title).toBe('string');
      expect(typeof first.price).toBe('number');
      expect(typeof first.description).toBe('string');
      expect(first.category).toBe('mens-clothing');
      expect(typeof first.image).toBe('string');
      expect(Array.isArray(first.images)).toBe(true);
      expect(first.rating).toEqual({ rate: 3.9, count: 120 });
      expect(first.stockQty).toBe(25);
      expect(typeof first.isFeatured).toBe('boolean');
      expect(typeof first.specs).toBe('object');
    });

    it('filters by search (title, description, sku), category (slug, name, _id), price range, minRating, and featured', async () => {
      await seedCatalogFixture();

      // Search by SKU
      const skuRes = await request(app)
        .get('/api/v1/products')
        .query({ search: 'DT-0014' });
      expect(skuRes.status).toBe(200);
      expect(skuRes.body.products).toHaveLength(1);
      expect(skuRes.body.products[0].id).toBe(14);

      // Search by title keyword
      const titleRes = await request(app)
        .get('/api/v1/products')
        .query({ search: 'SanDisk' });
      expect(titleRes.status).toBe(200);
      expect(titleRes.body.products.map((p: { id: number }) => p.id)).toEqual([
        10,
      ]);

      // Category by slug
      const catSlugRes = await request(app)
        .get('/api/v1/products')
        .query({ category: 'electronics' });
      expect(catSlugRes.status).toBe(200);
      expect(catSlugRes.body.pagination.total).toBe(6);
      expect(
        catSlugRes.body.products.every(
          (p: { category: string }) => p.category === 'electronics'
        )
      ).toBe(true);

      // Category by display name (case-insensitive)
      const catNameRes = await request(app)
        .get('/api/v1/products')
        .query({ category: "men's clothing" });
      expect(catNameRes.status).toBe(200);
      expect(catNameRes.body.pagination.total).toBe(4);
      expect(
        catNameRes.body.products.every(
          (p: { category: string }) => p.category === 'mens-clothing'
        )
      ).toBe(true);

      // Category by ObjectId
      const jeweleryCat = await Category.findOne({ slug: 'jewelery' }).lean();
      const catIdRes = await request(app)
        .get('/api/v1/products')
        .query({ category: String(jeweleryCat!._id) });
      expect(catIdRes.status).toBe(200);
      expect(catIdRes.body.pagination.total).toBe(4);

      // Price range + minRating
      const priceRatingRes = await request(app)
        .get('/api/v1/products')
        .query({ minPrice: '100', maxPrice: '700', minRating: '4.5' });
      expect(priceRatingRes.status).toBe(200);
      expect(
        priceRatingRes.body.products.every(
          (p: { price: number; rating: { rate: number } }) =>
            p.price >= 100 && p.price <= 700 && p.rating.rate >= 4.5
        )
      ).toBe(true);
      expect(
        priceRatingRes.body.products.map((p: { id: number }) => p.id)
      ).toEqual([5, 11, 12]);

      // Featured flag
      const featuredRes = await request(app)
        .get('/api/v1/products')
        .query({ featured: 'true' });
      expect(featuredRes.status).toBe(200);
      expect(featuredRes.body.pagination.total).toBe(6);
      expect(
        featuredRes.body.products.every(
          (p: { isFeatured: boolean }) => p.isFeatured === true
        )
      ).toBe(true);

      const nonFeaturedRes = await request(app)
        .get('/api/v1/products')
        .query({ featured: 'false' });
      expect(nonFeaturedRes.status).toBe(200);
      expect(nonFeaturedRes.body.pagination.total).toBe(14);
    });

    it('sorts by price-asc, price-desc, rating-desc, name-asc, and newest', async () => {
      await seedCatalogFixture();

      const priceAsc = await request(app)
        .get('/api/v1/products')
        .query({ sort: 'price-asc' });
      const ascPrices: number[] = priceAsc.body.products.map(
        (p: { price: number }) => p.price
      );
      expect(ascPrices).toEqual([...ascPrices].sort((a, b) => a - b));

      const priceDesc = await request(app)
        .get('/api/v1/products')
        .query({ sort: 'price-desc' });
      const descPrices: number[] = priceDesc.body.products.map(
        (p: { price: number }) => p.price
      );
      expect(descPrices).toEqual([...descPrices].sort((a, b) => b - a));

      const ratingDesc = await request(app)
        .get('/api/v1/products')
        .query({ sort: 'rating-desc' });
      const rates: number[] = ratingDesc.body.products.map(
        (p: { rating: { rate: number } }) => p.rating.rate
      );
      expect(rates).toEqual([...rates].sort((a, b) => b - a));

      const nameAsc = await request(app)
        .get('/api/v1/products')
        .query({ sort: 'name-asc' });
      const titles: string[] = nameAsc.body.products.map(
        (p: { title: string }) => p.title
      );
      expect(titles).toEqual([...titles].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));

      // Create a newer product after seeding to verify newest sort
      const electronicsCat = await Category.findOne({
        slug: 'electronics',
      }).lean();
      await Product.create({
        legacyId: 21,
        sku: 'DT-0021',
        title: 'Zebra Brand New Workstation Dock',
        slug: 'zebra-brand-new-workstation-dock-21',
        description: 'Newest commercial dock added after initial catalog seed.',
        price: 199,
        category: electronicsCat!._id,
        images: [
          {
            url: 'https://example.com/dock.jpg',
            publicId: '',
            alt: 'Dock',
            isPrimary: true,
          },
        ],
        rating: { rate: 4.0, count: 1 },
        stockQty: 10,
        isFeatured: false,
        isActive: true,
      });

      const newestRes = await request(app)
        .get('/api/v1/products')
        .query({ sort: 'newest', limit: '3' });
      expect(newestRes.status).toBe(200);
      expect(newestRes.body.products[0].id).toBe(21);
    });

    it('paginates results accurately and validates query parameters', async () => {
      await seedCatalogFixture();

      const page2 = await request(app)
        .get('/api/v1/products')
        .query({ page: '2', limit: '6' });
      expect(page2.status).toBe(200);
      expect(page2.body.pagination).toEqual({
        page: 2,
        limit: 6,
        total: 20,
        totalPages: 4,
      });
      expect(page2.body.products.map((p: { id: number }) => p.id)).toEqual([
        7, 8, 9, 10, 11, 12,
      ]);

      const page4 = await request(app)
        .get('/api/v1/products')
        .query({ page: '4', limit: '6' });
      expect(page4.status).toBe(200);
      expect(page4.body.products.map((p: { id: number }) => p.id)).toEqual([
        19, 20,
      ]);

      const invalidLimit = await request(app)
        .get('/api/v1/products')
        .query({ limit: '500' });
      expect(invalidLimit.status).toBe(400);
      expect(invalidLimit.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('excludes inactive products and products belonging to inactive categories, and applies Cloudinary f_auto,q_auto', async () => {
      await seedCatalogFixture();

      await Product.updateOne(
        { legacyId: 1 },
        {
          $set: {
            images: [
              {
                url: 'https://res.cloudinary.com/digitech-demo/image/upload/v1700000000/digitech/products/pack.jpg',
                publicId: 'digitech/products/pack',
                alt: 'Pack',
                isPrimary: true,
              },
            ],
          },
        }
      );
      await Product.updateOne({ legacyId: 2 }, { $set: { isActive: false } });
      await Category.updateOne(
        { slug: 'jewelery' },
        { $set: { isActive: false } }
      );

      const res = await request(app).get('/api/v1/products');
      expect(res.status).toBe(200);
      // 20 total - 1 inactive product (#2) - 4 in inactive jewelery category = 15
      expect(res.body.pagination.total).toBe(15);

      const ids: number[] = res.body.products.map((p: { id: number }) => p.id);
      expect(ids).not.toContain(2);
      expect(ids).not.toContain(5);
      expect(ids).not.toContain(6);
      expect(ids).not.toContain(7);
      expect(ids).not.toContain(8);

      const product1 = res.body.products.find(
        (p: { id: number }) => p.id === 1
      );
      expect(product1.image).toBe(
        'https://res.cloudinary.com/digitech-demo/image/upload/f_auto,q_auto/v1700000000/digitech/products/pack.jpg'
      );
    });
  });

  describe('GET /api/v1/products/:idOrSlug', () => {
    it('resolves active product by legacyId, slug, sku, and _id with up to 3 active related products', async () => {
      await seedCatalogFixture();

      const target = await Product.findOne({ legacyId: 9 }).lean();
      expect(target).not.toBeNull();

      for (const identifier of [
        '9',
        target!.slug,
        target!.sku,
        target!.sku.toLowerCase(),
        String(target!._id),
      ]) {
        const res = await request(app).get(`/api/v1/products/${identifier}`);
        expect(res.status).toBe(200);
        expect(res.body.product.id).toBe(9);
        expect(res.body.product.category).toBe('electronics');
        expect(res.body.related.length).toBeGreaterThan(0);
        expect(res.body.related.length).toBeLessThanOrEqual(3);
        expect(
          res.body.related.every(
            (p: { id: number; category: string }) =>
              p.id !== 9 && p.category === 'electronics'
          )
        ).toBe(true);
      }
    });

    it('returns 404 when product is missing, inactive, or its category is inactive', async () => {
      await seedCatalogFixture();

      const missingNumeric = await request(app).get('/api/v1/products/99999');
      expect(missingNumeric.status).toBe(404);
      expect(missingNumeric.body.error.code).toBe('PRODUCT_NOT_FOUND');

      const missingSlug = await request(app).get(
        '/api/v1/products/non-existent-product-slug'
      );
      expect(missingSlug.status).toBe(404);

      const missingObjectId = await request(app).get(
        '/api/v1/products/507f1f77bcf86cd799439011'
      );
      expect(missingObjectId.status).toBe(404);

      // Deactivate product 3
      const p3 = await Product.findOneAndUpdate(
        { legacyId: 3 },
        { $set: { isActive: false } },
        { new: true }
      ).lean();

      for (const id of ['3', p3!.slug, p3!.sku, String(p3!._id)]) {
        const res = await request(app).get(`/api/v1/products/${id}`);
        expect(res.status).toBe(404);
      }

      // Deactivate jewelery category; product 5 should now return 404
      await Category.updateOne(
        { slug: 'jewelery' },
        { $set: { isActive: false } }
      );
      const resCatInactive = await request(app).get('/api/v1/products/5');
      expect(resCatInactive.status).toBe(404);
    });

    it('excludes inactive products from related list', async () => {
      await seedCatalogFixture();

      // Mens-clothing has 4 items (1, 2, 3, 4). Deactivate 2 and 3.
      await Product.updateMany(
        { legacyId: { $in: [2, 3] } },
        { $set: { isActive: false } }
      );

      const res = await request(app).get('/api/v1/products/1');
      expect(res.status).toBe(200);
      expect(res.body.related.map((p: { id: number }) => p.id)).toEqual([4]);
    });
  });

  describe('Unknown API route', () => {
    it('returns 404 with standard error payload', async () => {
      const res = await request(app).get('/api/v1/does-not-exist');
      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        error: {
          code: 'NOT_FOUND',
          message: 'Route GET /api/v1/does-not-exist not found',
          details: [],
        },
      });
    });
  });
});
