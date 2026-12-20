import {
  assert,
  assertEqual,
  createCookieClient,
  createTestRunner,
  loadAdminCredentials,
  loginAs,
} from './helpers.mjs';

export async function runAdminCrudAndUploadsTests() {
  const admin = createCookieClient();
  const { test, finish } = createTestRunner('Admin CRUD (Categories, Products, Users) & Upload Middleware');

  const creds = await loadAdminCredentials();
  const adminUser = await loginAs(admin, creds.email, creds.password);

  let catId = null;
  let prodId = null;
  let userId = null;

  await test('GET /admin/dashboard returns KPIs and enquiryBreakdown', async () => {
    const res = await admin.request('/admin/dashboard');
    assertEqual(res.status, 200, 'status');
    assert(typeof res.data?.kpis?.totalProducts === 'number', 'totalProducts');
    assert(typeof res.data?.kpis?.activeCategories === 'number', 'activeCategories');
    assert(res.data?.enquiryBreakdown !== undefined, 'enquiryBreakdown');
  });

  await test('Categories CRUD: create, get/:id, update, duplicate 409', async () => {
    const slug = `qa-cat-${Date.now()}`;
    const created = await admin.request('/admin/categories', {
      method: 'POST',
      body: { name: 'QA Test Category', slug, description: 'temp', sortOrder: 99 },
    });
    assertEqual(created.status, 201, 'create category');
    catId = created.data.category._id;

    const fetched = await admin.request(`/admin/categories/${catId}`);
    assertEqual(fetched.status, 200, 'get category by id');
    assertEqual(fetched.data.category.slug, slug, 'matched slug');

    const updated = await admin.request(`/admin/categories/${catId}`, {
      method: 'PATCH',
      body: { name: 'QA Test Category Updated', description: 'updated' },
    });
    assertEqual(updated.status, 200, 'patch category');
    assertEqual(updated.data.category.name, 'QA Test Category Updated', 'updated name');

    const dup = await admin.request('/admin/categories', {
      method: 'POST',
      body: { name: 'QA Duplicate', slug },
    });
    assertEqual(dup.status, 409, 'duplicate slug 409');
    assertEqual(dup.data?.error?.code, 'DUPLICATE_KEY', 'DUPLICATE_KEY code');
  });

  await test('Products CRUD: create, get/:id, public sync, update, CATEGORY_IN_USE 409', async () => {
    assert(catId, 'requires catId');
    const created = await admin.request('/admin/products', {
      method: 'POST',
      body: {
        title: 'QA Test Hardware Module',
        description: 'Automated test item',
        price: 129.99,
        category: catId,
        stockQty: 5,
        isActive: true,
        isFeatured: false,
        specs: { Interface: 'NVMe PCIe 4.0' },
      },
    });
    assertEqual(created.status, 201, 'create product');
    prodId = created.data.product._id;
    assert(created.data.product.sku, 'auto-generated SKU');

    const fetched = await admin.request(`/admin/products/${prodId}`);
    assertEqual(fetched.status, 200, 'get product by id');

    // Verify category delete blocked while product references it
    const blockedDel = await admin.request(`/admin/categories/${catId}`, {
      method: 'DELETE',
    });
    assertEqual(blockedDel.status, 409, 'delete in-use category 409');
    assertEqual(blockedDel.data?.error?.code, 'CATEGORY_IN_USE', 'CATEGORY_IN_USE code');

    // Verify visible on public storefront API
    const pub = await admin.request(`/products/${prodId}`);
    assertEqual(pub.status, 200, 'visible on public API');

    // Update price & deactivate -> disappears from public API
    const patched = await admin.request(`/admin/products/${prodId}`, {
      method: 'PATCH',
      body: { price: 149.5, isActive: false },
    });
    assertEqual(patched.status, 200, 'patch product');
    assertEqual(patched.data.product.price, 149.5, 'updated price');

    const pubHidden = await admin.request(`/products/${prodId}`);
    assertEqual(pubHidden.status, 404, 'inactive product hidden from public API');
  });

  await test('Invalid ObjectId triggers 400 INVALID_ID', async () => {
    const res = await admin.request('/admin/products/not-an-object-id');
    assertEqual(res.status, 400, 'status');
    assertEqual(res.data?.error?.code, 'INVALID_ID', 'error.code');
  });

  await test('Users CRUD: create, list, update, self-delete/demote guards, delete', async () => {
    const email = `qa-staff-${Date.now()}@digitech.local`;
    const created = await admin.request('/admin/users', {
      method: 'POST',
      body: {
        name: 'QA Staff Member',
        email,
        password: 'StaffPassword!2026',
        role: 'editor',
      },
    });
    assertEqual(created.status, 201, 'create user');
    userId = created.data.user._id;

    const list = await admin.request('/admin/users');
    assertEqual(list.status, 200, 'list users');
    assert(
      list.data.users.some((u) => u._id === userId),
      'created user appears in list'
    );

    const patched = await admin.request(`/admin/users/${userId}`, {
      method: 'PATCH',
      body: { name: 'QA Staff Updated', isActive: false },
    });
    assertEqual(patched.status, 200, 'patch user');
    assertEqual(patched.data.user.name, 'QA Staff Updated', 'updated name');

    const selfDel = await admin.request(`/admin/users/${adminUser.id}`, {
      method: 'DELETE',
    });
    assertEqual(selfDel.status, 400, 'cannot delete self');
    assertEqual(selfDel.data?.error?.code, 'CANNOT_DELETE_SELF', 'CANNOT_DELETE_SELF');

    const selfDemote = await admin.request(`/admin/users/${adminUser.id}`, {
      method: 'PATCH',
      body: { role: 'editor' },
    });
    assertEqual(selfDemote.status, 400, 'cannot demote self');
    assertEqual(selfDemote.data?.error?.code, 'CANNOT_DEMOTE_SELF', 'CANNOT_DEMOTE_SELF');
  });

  await test('Upload middleware rejects missing file (400) and invalid MIME (400)', async () => {
    const emptyForm = new FormData();
    const missing = await admin.request('/admin/uploads/image', {
      method: 'POST',
      body: emptyForm,
    });
    assertEqual(missing.status, 400, 'missing file status');
    assertEqual(missing.data?.error?.code, 'FILE_REQUIRED', 'FILE_REQUIRED code');

    const badMimeForm = new FormData();
    badMimeForm.append(
      'image',
      new Blob(['hello text'], { type: 'text/plain' }),
      'bad.txt'
    );
    const badMime = await admin.request('/admin/uploads/image', {
      method: 'POST',
      body: badMimeForm,
    });
    assertEqual(badMime.status, 400, 'invalid MIME status');
    assertEqual(badMime.data?.error?.code, 'INVALID_FILE_TYPE', 'INVALID_FILE_TYPE code');
  });

  await test('Upload delete rejects non-digitech/ or traversal publicIds (400)', async () => {
    const bad1 = await admin.request(
      '/admin/uploads/image?publicId=other-folder/file',
      { method: 'DELETE' }
    );
    assertEqual(bad1.status, 400, 'non-digitech prefix rejected');
    assertEqual(bad1.data?.error?.code, 'INVALID_PUBLIC_ID', 'INVALID_PUBLIC_ID code');

    const bad2 = await admin.request(
      '/admin/uploads/image?publicId=digitech/../secret',
      { method: 'DELETE' }
    );
    assertEqual(bad2.status, 400, 'path traversal rejected');
  });

  // Cleanup in dependency order
  if (userId) {
    await admin.request(`/admin/users/${userId}`, { method: 'DELETE' });
  }
  if (prodId) {
    const delProd = await admin.request(`/admin/products/${prodId}`, {
      method: 'DELETE',
    });
    assertEqual(delProd.status, 200, 'cleanup delete product');
  }
  if (catId) {
    const delCat = await admin.request(`/admin/categories/${catId}`, {
      method: 'DELETE',
    });
    assertEqual(delCat.status, 200, 'cleanup delete category');
  }

  return finish();
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('test-admin-crud-and-uploads.mjs')) {
  const result = await runAdminCrudAndUploadsTests();
  if (result.failed > 0) process.exit(1);
}
