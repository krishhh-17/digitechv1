import {
  assert,
  assertEqual,
  createCookieClient,
  createTestRunner,
  loadAdminCredentials,
  loginAs,
} from './helpers.mjs';

export async function runEnquiriesFullFlowTests() {
  const pub = createCookieClient();
  const admin = createCookieClient();
  const { test, finish } = createTestRunner('Enquiries Full E2E Flow (Tamper Protection, Tracking, CSV, Delete)');

  const creds = await loadAdminCredentials();
  const adminUser = await loginAs(admin, creds.email, creds.password);

  let tempCatId = null;
  let tempProd = null;
  let createdRef = null;
  let createdEnquiryId = null;
  const buyerEmail = `qa-buyer-${Date.now()}@example.com`;

  // Setup isolated test product with known price & stock
  const catRes = await admin.request('/admin/categories', {
    method: 'POST',
    body: { name: 'QA Enquiry Cat', slug: `qa-enq-cat-${Date.now()}` },
  });
  assertEqual(catRes.status, 201, 'setup category');
  tempCatId = catRes.data.category._id;

  const prodRes = await admin.request('/admin/products', {
    method: 'POST',
    body: {
      title: 'QA Quoted SSD',
      description: 'Test SSD for enquiry pricing check',
      price: 75.25,
      category: tempCatId,
      stockQty: 3,
      isActive: true,
    },
  });
  assertEqual(prodRes.status, 201, 'setup product');
  tempProd = prodRes.data.product;

  await test('POST /enquiries rejects empty items for Quotation Request (400)', async () => {
    const res = await pub.request('/enquiries', {
      method: 'POST',
      body: {
        fullName: 'Empty Cart Buyer',
        email: buyerEmail,
        requestType: 'Quotation Request',
        items: [],
      },
    });
    assertEqual(res.status, 400, 'status');
    assertEqual(res.data?.error?.code, 'VALIDATION_ERROR', 'error.code');
  });

  await test('POST /enquiries rejects quantity exceeding stockQty (409 INSUFFICIENT_STOCK)', async () => {
    const res = await pub.request('/enquiries', {
      method: 'POST',
      body: {
        fullName: 'Over Stock Buyer',
        email: buyerEmail,
        requestType: 'Quotation Request',
        items: [{ productId: tempProd._id, quantity: 99 }],
      },
    });
    assertEqual(res.status, 409, 'status');
    assertEqual(res.data?.error?.code, 'INSUFFICIENT_STOCK', 'error.code');
  });

  await test('POST /enquiries computes total server-side (ignores injected price/total)', async () => {
    const res = await pub.request('/enquiries', {
      method: 'POST',
      body: {
        fullName: 'QA Full Flow Buyer',
        companyName: 'Test Corp',
        email: buyerEmail,
        requestType: 'Quotation Request',
        notes: 'Please quote 2 units',
        totalAmount: 0.01,
        items: [{ productId: tempProd._id, quantity: 2, unitPrice: 0.01 }],
      },
    });
    assertEqual(res.status, 201, 'status');
    createdRef = res.data.enquiry.referenceId;
    assert(createdRef.startsWith('DTQ-'), 'referenceId format DTQ-');
    assertEqual(res.data.enquiry.totalAmount, 150.5, 'server-computed total (75.25 * 2)');
    assertEqual(res.data.enquiry.status, 'new', 'initial status new');
  });

  await test('Admin lists, inspects, updates status/quote/assignee/note on enquiry', async () => {
    assert(createdRef, 'requires createdRef');
    const list = await admin.request(`/admin/enquiries?search=${encodeURIComponent(createdRef)}`);
    assertEqual(list.status, 200, 'list status');
    assertEqual(list.data.enquiries.length, 1, 'found created enquiry');
    createdEnquiryId = list.data.enquiries[0]._id;

    const detail = await admin.request(`/admin/enquiries/${createdEnquiryId}`);
    assertEqual(detail.status, 200, 'detail status');

    const updated = await admin.request(`/admin/enquiries/${createdEnquiryId}`, {
      method: 'PATCH',
      body: {
        status: 'quoted',
        quotedAmount: 140,
        assignedTo: adminUser.id,
        internalNote: 'Applied volume discount for QA test',
      },
    });
    assertEqual(updated.status, 200, 'patch status');
    assertEqual(updated.data.enquiry.status, 'quoted', 'status quoted');
    assertEqual(updated.data.enquiry.quotedAmount, 140, 'quotedAmount 140');
    assert(updated.data.enquiry.internalNotes.length === 1, 'internal note recorded');
  });

  await test('Public GET /enquiries/track/:ref requires matching email and syncs live status', async () => {
    const wrong = await pub.request(
      `/enquiries/track/${createdRef}?email=wrong@example.com`
    );
    assertEqual(wrong.status, 404, 'wrong email rejected 404');

    const ok = await pub.request(
      `/enquiries/track/${createdRef}?email=${encodeURIComponent(buyerEmail)}`
    );
    assertEqual(ok.status, 200, 'matching email succeeds');
    assertEqual(ok.data.enquiry.status, 'quoted', 'synced status quoted');
    assertEqual(ok.data.enquiry.quotedAmount, 140, 'synced quotedAmount');
  });

  await test('GET /admin/enquiries/export returns CSV containing referenceId', async () => {
    const res = await admin.request(
      `/admin/enquiries/export?search=${encodeURIComponent(createdRef)}`
    );
    assertEqual(res.status, 200, 'status');
    assert(
      res.contentType.includes('text/csv'),
      `expected text/csv, got ${res.contentType}`
    );
    assert(res.data.includes(createdRef), 'CSV includes test referenceId');
  });

  await test('DELETE /admin/enquiries/:id deletes enquiry and cleans up', async () => {
    const del = await admin.request(`/admin/enquiries/${createdEnquiryId}`, {
      method: 'DELETE',
    });
    assertEqual(del.status, 200, 'delete status');
    assertEqual(del.data.deleted, true, 'deleted true');
    createdEnquiryId = null;
  });

  // Cleanup temp product & category
  if (createdEnquiryId) {
    await admin.request(`/admin/enquiries/${createdEnquiryId}`, { method: 'DELETE' });
  }
  if (tempProd?._id) {
    await admin.request(`/admin/products/${tempProd._id}`, { method: 'DELETE' });
  }
  if (tempCatId) {
    await admin.request(`/admin/categories/${tempCatId}`, { method: 'DELETE' });
  }

  return finish();
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('test-enquiries-full-flow.mjs')) {
  const result = await runEnquiriesFullFlowTests();
  if (result.failed > 0) process.exit(1);
}
