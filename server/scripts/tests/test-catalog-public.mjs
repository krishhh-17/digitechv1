import {
  assert,
  assertEqual,
  createCookieClient,
  createTestRunner,
} from './helpers.mjs';

export async function runCatalogPublicTests() {
  const client = createCookieClient();
  const { test, finish } = createTestRunner('Public Catalog API & Query Validation');

  let firstProduct = null;
  let firstCategory = null;

  await test('GET /categories returns active categories with productCount', async () => {
    const res = await client.request('/categories');
    assertEqual(res.status, 200, 'status');
    assert(Array.isArray(res.data?.categories), 'categories array');
    assert(res.data.categories.length > 0, 'at least 1 category seeded');
    firstCategory = res.data.categories[0];
    assert(typeof firstCategory.slug === 'string', 'category slug');
    assert(typeof firstCategory.productCount === 'number', 'productCount');
  });

  await test('GET /products returns paginated product list', async () => {
    const res = await client.request('/products?limit=5&page=1');
    assertEqual(res.status, 200, 'status');
    assert(Array.isArray(res.data?.products), 'products array');
    assert(res.data.products.length > 0, 'at least 1 product');
    assertEqual(res.data.pagination?.limit, 5, 'pagination.limit');
    firstProduct = res.data.products[0];
    assert(typeof firstProduct.price === 'number', 'numeric price');
    assert(typeof firstProduct.image === 'string', 'image string');
  });

  await test('GET /products filters by category slug', async () => {
    assert(firstCategory, 'requires firstCategory');
    const res = await client.request(
      `/products?category=${encodeURIComponent(firstCategory.slug)}&limit=100`
    );
    assertEqual(res.status, 200, 'status');
    assert(
      res.data.products.every((p) => p.category === firstCategory.slug),
      'all products match category slug'
    );
  });

  await test('GET /products supports minPrice, maxPrice, minRating, sort', async () => {
    const res = await client.request(
      '/products?minPrice=10&maxPrice=200&minRating=3&sort=price-asc'
    );
    assertEqual(res.status, 200, 'status');
    const items = res.data.products || [];
    for (let i = 0; i < items.length; i += 1) {
      assert(items[i].price >= 10 && items[i].price <= 200, 'price within bounds');
      assert(items[i].rating.rate >= 3, 'rating >= 3');
      if (i > 0) {
        assert(items[i].price >= items[i - 1].price, 'sorted ascending');
      }
    }
  });

  await test('GET /products supports search and featured query params', async () => {
    const res = await client.request('/products?search=jacket&featured=true');
    assertEqual(res.status, 200, 'status');
    assert(Array.isArray(res.data?.products), 'products array');
  });

  await test('GET /products rejects invalid query params (400 VALIDATION_ERROR)', async () => {
    const res = await client.request('/products?minPrice=-10&minRating=9');
    assertEqual(res.status, 400, 'status');
    assertEqual(res.data?.error?.code, 'VALIDATION_ERROR', 'error.code');
  });

  await test('GET /products/:idOrSlug resolves by legacyId, _id, slug, and SKU', async () => {
    assert(firstProduct, 'requires firstProduct');
    for (const identifier of [
      String(firstProduct.id),
      String(firstProduct._id),
      firstProduct.slug,
      firstProduct.sku,
    ]) {
      const res = await client.request(
        `/products/${encodeURIComponent(identifier)}`
      );
      assertEqual(res.status, 200, `lookup by ${identifier}`);
      assertEqual(res.data?.product?._id, firstProduct._id, 'matched _id');
      assert(Array.isArray(res.data?.related), 'related array present');
    }
  });

  await test('GET /products/:idOrSlug returns 404 for unknown product', async () => {
    const res = await client.request('/products/nonexistent-product-slug-xyz');
    assertEqual(res.status, 404, 'status');
    assertEqual(res.data?.error?.code, 'PRODUCT_NOT_FOUND', 'error.code');
  });

  return finish();
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('test-catalog-public.mjs')) {
  const result = await runCatalogPublicTests();
  if (result.failed > 0) process.exit(1);
}
