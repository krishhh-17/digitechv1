import {
  assert,
  assertEqual,
  createCookieClient,
  createTestRunner,
  loadAdminCredentials,
  loginAs,
} from './helpers.mjs';

export async function runAuthAndRbacTests() {
  const anon = createCookieClient();
  const admin = createCookieClient();
  const editor = createCookieClient();
  const { test, finish } = createTestRunner('Auth, Session Cookie, JWT & RBAC Middleware');

  let tempEditorId = null;
  const tempEditorEmail = `qa-editor-${Date.now()}@digitech.local`;
  const tempEditorPassword = 'EditorTest!2026';

  await test('GET /auth/session returns 200 authenticated:false when signed out', async () => {
    const res = await anon.request('/auth/session');
    assertEqual(res.status, 200, 'status');
    assertEqual(res.data?.authenticated, false, 'authenticated');
    assertEqual(res.data?.user, null, 'user is null');
  });

  await test('GET /auth/me returns 401 when unauthenticated', async () => {
    const res = await anon.request('/auth/me');
    assertEqual(res.status, 401, 'status');
    assertEqual(res.data?.error?.code, 'UNAUTHORIZED', 'error.code');
  });

  await test('GET /auth/me rejects tampered Bearer token (401)', async () => {
    const res = await anon.request('/auth/me', {
      headers: { Authorization: 'Bearer not-a-valid-jwt-token' },
    });
    assertEqual(res.status, 401, 'status');
  });

  await test('POST /auth/login validates body with Zod (400)', async () => {
    const res = await anon.request('/auth/login', {
      method: 'POST',
      body: { email: 'not-an-email', password: '' },
    });
    assertEqual(res.status, 400, 'status');
    assertEqual(res.data?.error?.code, 'VALIDATION_ERROR', 'error.code');
  });

  await test('POST /auth/login rejects wrong password (401)', async () => {
    const creds = await loadAdminCredentials();
    const res = await anon.request('/auth/login', {
      method: 'POST',
      body: { email: creds.email, password: 'WrongPassword!123' },
    });
    assertEqual(res.status, 401, 'status');
    assertEqual(res.data?.error?.code, 'INVALID_CREDENTIALS', 'error.code');
  });

  await test('Admin login sets HttpOnly cookie and unlocks /auth/session + /auth/me', async () => {
    const creds = await loadAdminCredentials();
    const user = await loginAs(admin, creds.email, creds.password);
    assertEqual(user.role, 'admin', 'admin role');
    assert(admin.cookies.has('digitech_token'), 'digitech_token cookie stored');

    const sess = await admin.request('/auth/session');
    assertEqual(sess.status, 200, 'session status');
    assertEqual(sess.data?.authenticated, true, 'session authenticated');

    const me = await admin.request('/auth/me');
    assertEqual(me.status, 200, 'me status');
    assertEqual(me.data?.user?.email, creds.email, 'me email');
  });

  await test('Protected admin & upload routes reject anonymous callers (401)', async () => {
    for (const path of [
      '/admin/dashboard',
      '/admin/products',
      '/admin/categories',
      '/admin/enquiries',
      '/admin/users',
    ]) {
      const res = await anon.request(path);
      assertEqual(res.status, 401, `anon GET ${path}`);
    }
    const delUpload = await anon.request(
      '/admin/uploads/image?publicId=digitech/products/test',
      { method: 'DELETE' }
    );
    assertEqual(delUpload.status, 401, 'anon DELETE /admin/uploads/image');
  });

  await test('RBAC blocks editor role (403) on admin-only endpoints', async () => {
    const created = await admin.request('/admin/users', {
      method: 'POST',
      body: {
        name: 'QA Temp Editor',
        email: tempEditorEmail,
        password: tempEditorPassword,
        role: 'editor',
      },
    });
    assertEqual(created.status, 201, 'create temp editor');
    tempEditorId = created.data.user._id;

    await loginAs(editor, tempEditorEmail, tempEditorPassword);

    // Allowed for editor
    const dash = await editor.request('/admin/dashboard');
    assertEqual(dash.status, 200, 'editor GET /admin/dashboard');
    const prods = await editor.request('/admin/products');
    assertEqual(prods.status, 200, 'editor GET /admin/products');

    // Forbidden for editor
    const createCat = await editor.request('/admin/categories', {
      method: 'POST',
      body: { name: 'Forbidden Cat' },
    });
    assertEqual(createCat.status, 403, 'editor POST /admin/categories');

    const exportCsv = await editor.request('/admin/enquiries/export');
    assertEqual(exportCsv.status, 403, 'editor GET /admin/enquiries/export');

    const createUser = await editor.request('/admin/users', {
      method: 'POST',
      body: {
        name: 'Nope',
        email: 'nope@digitech.local',
        password: 'Password!123',
        role: 'editor',
      },
    });
    assertEqual(createUser.status, 403, 'editor POST /admin/users');

    const delProd = await editor.request('/admin/products/507f1f77bcf86cd799439011', {
      method: 'DELETE',
    });
    assertEqual(delProd.status, 403, 'editor DELETE /admin/products/:id');

    const delEnq = await editor.request('/admin/enquiries/507f1f77bcf86cd799439011', {
      method: 'DELETE',
    });
    assertEqual(delEnq.status, 403, 'editor DELETE /admin/enquiries/:id');
  });

  await test('POST /auth/logout clears cookie and invalidates session check', async () => {
    const out = await editor.request('/auth/logout', { method: 'POST' });
    assertEqual(out.status, 200, 'logout status');
    const sess = await editor.request('/auth/session');
    assertEqual(sess.data?.authenticated, false, 'session false after logout');
  });

  // Cleanup temporary editor account
  if (tempEditorId) {
    await admin.request(`/admin/users/${tempEditorId}`, { method: 'DELETE' });
  }

  return finish();
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('test-auth-and-rbac.mjs')) {
  const result = await runAuthAndRbacTests();
  if (result.failed > 0) process.exit(1);
}
