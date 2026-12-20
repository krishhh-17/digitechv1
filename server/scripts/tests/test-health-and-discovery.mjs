import {
  BASE_ORIGIN,
  assert,
  assertEqual,
  createCookieClient,
  createTestRunner,
} from './helpers.mjs';

export async function runHealthAndDiscoveryTests() {
  const client = createCookieClient();
  const { test, finish } = createTestRunner('Health, Discovery & Core Middleware');

  await test('GET / returns API index JSON (200)', async () => {
    const res = await client.request(`${BASE_ORIGIN}/`);
    assertEqual(res.status, 200, 'status');
    assertEqual(res.data?.status, 'ok', 'status field');
    assertEqual(res.data?.baseUrl, '/api/v1', 'baseUrl');
    assert(res.data?.endpoints?.products, 'endpoints.products present');
  });

  await test('GET /api/v1 returns v1 endpoint index (200)', async () => {
    const res = await client.request(`${BASE_ORIGIN}/api/v1`);
    assertEqual(res.status, 200, 'status');
    assertEqual(res.data?.version, 'v1', 'version');
    assert(res.data?.endpoints?.health, 'endpoints.health present');
  });

  await test('GET /health alias returns ok and connected db (200)', async () => {
    const res = await client.request(`${BASE_ORIGIN}/health`);
    assertEqual(res.status, 200, 'status');
    assertEqual(res.data?.status, 'ok', 'status field');
    assertEqual(res.data?.db, 'connected', 'db connected');
  });

  await test('GET /api/v1/health returns uptime and db status (200)', async () => {
    const res = await client.request('/health');
    assertEqual(res.status, 200, 'status');
    assertEqual(res.data?.db, 'connected', 'db connected');
    assert(typeof res.data?.uptime === 'number', 'numeric uptime');
  });

  await test('Helmet security headers are attached', async () => {
    const res = await client.request('/health');
    assert(
      res.headers.get('x-content-type-options') === 'nosniff',
      'X-Content-Type-Options: nosniff expected'
    );
  });

  await test('CORS allows configured frontend origin with credentials', async () => {
    const res = await client.request('/health', {
      headers: { Origin: 'http://localhost:3000' },
    });
    assertEqual(
      res.headers.get('access-control-allow-origin'),
      'http://localhost:3000',
      'Access-Control-Allow-Origin'
    );
    assertEqual(
      res.headers.get('access-control-allow-credentials'),
      'true',
      'Access-Control-Allow-Credentials'
    );
  });

  await test('Unknown route triggers notFoundHandler (404 JSON)', async () => {
    const res = await client.request('/does-not-exist-check');
    assertEqual(res.status, 404, 'status');
    assertEqual(res.data?.error?.code, 'NOT_FOUND', 'error.code');
  });

  return finish();
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('test-health-and-discovery.mjs')) {
  const result = await runHealthAndDiscoveryTests();
  if (result.failed > 0) process.exit(1);
}
