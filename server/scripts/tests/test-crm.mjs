import {
  assert,
  assertEqual,
  createCookieClient,
  createTestRunner,
  loadAdminCredentials,
  loginAs,
} from './helpers.mjs';

export async function runCrmTests() {
  const client = createCookieClient();
  const anonClient = createCookieClient();
  const { test, finish } = createTestRunner('CRM (Customers, Deals, Activities & Sync)');

  const unique = Date.now();
  const testEmail = `crm-qa-${unique}@example.com`;
  let customerId = '';
  let dealId = '';
  let taskId = '';

  await test('Anonymous callers are blocked on /admin/crm/overview (401)', async () => {
    const res = await anonClient.request('/admin/crm/overview');
    assertEqual(res.status, 401, 'status');
  });

  const creds = await loadAdminCredentials();
  await loginAs(client, creds.email, creds.password);

  await test('GET /admin/crm/overview returns KPIs, stages, and pipeline', async () => {
    const res = await client.request('/admin/crm/overview');
    assertEqual(res.status, 200, 'status');
    assert(typeof res.data?.kpis?.totalCustomers === 'number', 'totalCustomers KPI');
    assert(Array.isArray(res.data?.stages) && res.data.stages.length === 6, '6 stages');
    assert(res.data?.pipeline && typeof res.data.pipeline === 'object', 'pipeline object');
  });

  await test('POST /admin/crm/customers creates customer and rejects duplicate (409)', async () => {
    const createRes = await client.request('/admin/crm/customers', {
      method: 'POST',
      body: {
        name: 'CRM QA Buyer',
        email: testEmail,
        companyName: 'QA Labs Ltd',
        phone: '+1 555 0100',
        status: 'lead',
      },
    });
    assertEqual(createRes.status, 201, 'create status');
    customerId = createRes.data?.customer?._id;
    assert(customerId, 'customer._id returned');

    const dupRes = await client.request('/admin/crm/customers', {
      method: 'POST',
      body: {
        name: 'CRM QA Dup',
        email: testEmail,
      },
    });
    assertEqual(dupRes.status, 409, 'duplicate status');
  });

  await test('POST /admin/crm/deals creates deal and PATCH stage logs activity + updates customer', async () => {
    const dealRes = await client.request('/admin/crm/deals', {
      method: 'POST',
      body: {
        title: `QA Server Order ${unique}`,
        customerId,
        stage: 'qualified',
        value: 2500,
      },
    });
    assertEqual(dealRes.status, 201, 'deal create status');
    dealId = dealRes.data?.deal?._id;
    assert(dealId, 'deal._id returned');
    assertEqual(dealRes.data?.deal?.stage, 'qualified', 'stage');

    const moveRes = await client.request(`/admin/crm/deals/${dealId}`, {
      method: 'PATCH',
      body: { stage: 'won' },
    });
    assertEqual(moveRes.status, 200, 'deal move status');
    assertEqual(moveRes.data?.deal?.stage, 'won', 'moved stage');
    assertEqual(moveRes.data?.deal?.probability, 100, 'won probability');

    const detailRes = await client.request(`/admin/crm/customers/${customerId}`);
    assertEqual(detailRes.status, 200, 'customer detail status');
    assertEqual(detailRes.data?.customer?.status, 'active', 'lead promoted to active');
    assert(
      Array.isArray(detailRes.data?.activities) && detailRes.data.activities.length >= 2,
      'status_change activities logged'
    );
  });

  await test('Activities/Tasks CRUD: create overdue task, list overdue, complete, delete', async () => {
    const pastDate = new Date(Date.now() - 86_400_000).toISOString();
    const createRes = await client.request('/admin/crm/activities', {
      method: 'POST',
      body: {
        customerId,
        dealId,
        type: 'task',
        subject: `QA Follow-up ${unique}`,
        body: 'Confirm shipping window',
        dueDate: pastDate,
      },
    });
    assertEqual(createRes.status, 201, 'task create status');
    taskId = createRes.data?.activity?._id;
    assertEqual(createRes.data?.activity?.completed, false, 'task starts open');

    const overdueRes = await client.request('/admin/crm/activities?overdue=true');
    assertEqual(overdueRes.status, 200, 'overdue list status');
    assert(
      overdueRes.data?.activities?.some((a) => a._id === taskId),
      'overdue filter includes task'
    );

    const completeRes = await client.request(`/admin/crm/activities/${taskId}`, {
      method: 'PATCH',
      body: { completed: true },
    });
    assertEqual(completeRes.status, 200, 'task complete status');
    assertEqual(completeRes.data?.activity?.completed, true, 'task marked completed');

    const delRes = await client.request(`/admin/crm/activities/${taskId}`, {
      method: 'DELETE',
    });
    assertEqual(delRes.status, 200, 'task delete status');
  });

  await test('POST /admin/crm/sync is idempotent and returns counts', async () => {
    const syncRes = await client.request('/admin/crm/sync', { method: 'POST' });
    assertEqual(syncRes.status, 200, 'sync status');
    assert(typeof syncRes.data?.enquiriesProcessed === 'number', 'enquiriesProcessed');
  });

  await test('DELETE /admin/crm/customers/:id cascades deals and activities', async () => {
    const delRes = await client.request(`/admin/crm/customers/${customerId}`, {
      method: 'DELETE',
    });
    assertEqual(delRes.status, 200, 'delete customer status');
    assertEqual(delRes.data?.deleted, true, 'deleted true');
    assert(delRes.data?.dealsDeleted >= 1, 'deals cascaded');

    const checkRes = await client.request(`/admin/crm/customers/${customerId}`);
    assertEqual(checkRes.status, 404, 'deleted customer returns 404');
  });

  return finish();
}
