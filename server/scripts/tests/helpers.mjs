// Shared helper utilities for DigiTech API & middleware JS test scripts.
// Uses native Node.js fetch (zero external dependencies) and parses cleanly in Node 18+.

export const BASE_ORIGIN = process.env.API_ORIGIN || 'http://localhost:4000';
export const API_BASE = process.env.API_BASE_URL || `${BASE_ORIGIN}/api/v1`;

export function createCookieClient() {
  const cookies = new Map();

  function storeSetCookies(headers) {
    const raw =
      typeof headers.getSetCookie === 'function'
        ? headers.getSetCookie()
        : headers.get('set-cookie')
          ? [headers.get('set-cookie')]
          : [];

    for (const line of raw) {
      if (!line) continue;
      const firstPart = line.split(';')[0] || '';
      const eqIndex = firstPart.indexOf('=');
      if (eqIndex === -1) continue;
      const name = firstPart.slice(0, eqIndex).trim();
      const value = firstPart.slice(eqIndex + 1).trim();
      if (!value) {
        cookies.delete(name);
      } else {
        cookies.set(name, value);
      }
    }
  }

  function buildCookieHeader() {
    if (cookies.size === 0) return '';
    return Array.from(cookies.entries())
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
  }

  async function request(urlOrPath, options = {}) {
    const isAbsolute =
      urlOrPath.startsWith('http://') || urlOrPath.startsWith('https://');
    const url = isAbsolute
      ? urlOrPath
      : `${API_BASE}${urlOrPath.startsWith('/') ? '' : '/'}${urlOrPath}`;

    const headers = new Headers(options.headers || {});
    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }

    const cookieHeader = buildCookieHeader();
    if (cookieHeader && !headers.has('Cookie')) {
      headers.set('Cookie', cookieHeader);
    }

    let body = options.body;
    if (
      body !== undefined &&
      body !== null &&
      typeof body === 'object' &&
      !(body instanceof FormData)
    ) {
      if (!headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      body = JSON.stringify(body);
    }

    const response = await fetch(url, {
      ...options,
      headers,
      body,
    });

    storeSetCookies(response.headers);

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson
      ? await response.json().catch(() => null)
      : await response.text().catch(() => '');

    return {
      ok: response.ok,
      status: response.status,
      headers: response.headers,
      contentType,
      data,
    };
  }

  return {
    request,
    cookies,
    clearCookies() {
      cookies.clear();
    },
  };
}

export function createTestRunner(suiteName) {
  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      passed += 1;
      console.log(`  PASS  ${name}`);
    } catch (err) {
      failed += 1;
      const msg = err && err.message ? err.message : String(err);
      console.error(`  FAIL  ${name}`);
      console.error(`        ${msg}`);
    }
  }

  function finish() {
    console.log(`\n[${suiteName}] ${passed} passed, ${failed} failed`);
    return { suiteName, passed, failed };
  }

  console.log(`\n=== ${suiteName} ===`);
  return { test, finish };
}

export function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

export function assertEqual(actual, expected, label) {
  if (actual !== expected) {
    throw new Error(
      `${label || 'Value mismatch'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    );
  }
}

export async function loadAdminCredentials() {
  const email = process.env.ADMIN_SEED_EMAIL;
  const password = process.env.ADMIN_SEED_PASSWORD;
  if (email && password) {
    return { email: email.trim(), password: password.trim() };
  }

  const fs = await import('node:fs');
  const path = await import('node:path');
  const url = await import('node:url');

  const currentDir = path.dirname(url.fileURLToPath(import.meta.url));
  const envPath = path.resolve(currentDir, '../../.env');

  if (!fs.existsSync(envPath)) {
    throw new Error(
      'Missing ADMIN_SEED_EMAIL / ADMIN_SEED_PASSWORD and server/.env not found'
    );
  }

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  const map = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    map[key] = val;
  }

  if (!map.ADMIN_SEED_EMAIL || !map.ADMIN_SEED_PASSWORD) {
    throw new Error(
      'ADMIN_SEED_EMAIL or ADMIN_SEED_PASSWORD missing in server/.env'
    );
  }

  return {
    email: map.ADMIN_SEED_EMAIL,
    password: map.ADMIN_SEED_PASSWORD,
  };
}

export async function loginAs(client, email, password) {
  const res = await client.request('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  assertEqual(res.status, 200, 'login status');
  assert(res.data && res.data.user && res.data.user.email, 'login user payload');
  return res.data.user;
}
