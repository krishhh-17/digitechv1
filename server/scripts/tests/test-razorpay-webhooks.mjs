import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import {
  assert,
  assertEqual,
  createCookieClient,
  createTestRunner,
  loadAdminCredentials,
  loginAs,
} from './helpers.mjs';

const MOCK_WEBHOOK_SECRET = 'digitech-mock-webhook-secret';

function isPlaceholderOrEmpty(value) {
  const trimmed = value ? String(value).trim() : '';
  if (!trimmed) return true;
  if (/^<[^>]+>$/.test(trimmed)) return true;
  if (/^(your_|change-this|placeholder)/i.test(trimmed)) return true;
  return false;
}

function resolveWebhookSecret() {
  if (!isPlaceholderOrEmpty(process.env.RAZORPAY_WEBHOOK_SECRET)) {
    return process.env.RAZORPAY_WEBHOOK_SECRET.trim();
  }

  const currentDir = path.dirname(url.fileURLToPath(import.meta.url));
  const envPath = path.resolve(currentDir, '../../.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex === -1) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      const val = trimmed.slice(eqIndex + 1).trim();
      if (key === 'RAZORPAY_WEBHOOK_SECRET' && !isPlaceholderOrEmpty(val)) {
        return val;
      }
    }
  }

  return MOCK_WEBHOOK_SECRET;
}

function signWebhookBody(rawBody, secret) {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}

export async function runRazorpayWebhookTests() {
  const pub = createCookieClient();
  const admin = createCookieClient();
  const { test, finish } = createTestRunner(
    'Razorpay Payments & Signed-Webhook Flow (Offline Mock/Test Mode)'
  );

  const creds = await loadAdminCredentials();
  await loginAs(admin, creds.email, creds.password);

  const webhookSecret = resolveWebhookSecret();
  const stamp = Date.now();
  const buyerEmail = `qa-razorpay-${stamp}@example.com`;

  let mode = 'mock';
  let tempCatId = null;
  let tempProd = null;
  let ref1 = null;
  let ref2 = null;
  let order1 = null;
  let order2 = null;
  const createdEnquiryIds = [];

  try {
    await test('GET /payments/config returns public config without exposing secrets', async () => {
      const res = await pub.request('/payments/config');
      assertEqual(res.status, 200, 'config status');
      assert(
        res.data?.mode === 'mock' || res.data?.mode === 'live',
        'valid mode'
      );
      mode = res.data.mode;
      assert(typeof res.data.keyId === 'string' && res.data.keyId.length > 0, 'keyId');
      assert(
        res.data.currency === 'USD' || res.data.currency === 'INR',
        'currency USD or INR'
      );
      assertEqual(
        res.data.webhookEndpoint,
        '/api/v1/payments/webhook',
        'webhookEndpoint'
      );
      assert(!('keySecret' in res.data), 'no keySecret');
      assert(!('webhookSecret' in res.data), 'no webhookSecret');
    });

    await test('POST /payments/webhook rejects missing (400) and invalid (401) signatures', async () => {
      const rawBody = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: `pay_bad_sig_${stamp}`,
              order_id: `order_bad_sig_${stamp}`,
              amount: 1000,
              currency: 'USD',
            },
          },
        },
      });

      const missingRes = await pub.request('/payments/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: rawBody,
      });
      assertEqual(missingRes.status, 400, 'missing signature status');
      assertEqual(
        missingRes.data?.error?.code,
        'WEBHOOK_SIGNATURE_MISSING',
        'missing signature error code'
      );

      const badSigRes = await pub.request('/payments/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Razorpay-Signature': signWebhookBody(rawBody, 'wrong-webhook-secret'),
        },
        body: rawBody,
      });
      assertEqual(badSigRes.status, 401, 'invalid signature status');
      assertEqual(
        badSigRes.data?.error?.code,
        'INVALID_WEBHOOK_SIGNATURE',
        'invalid signature error code'
      );
    });

    if (mode !== 'mock') {
      console.log(
        '  INFO  Razorpay mode is live; skipping offline mock order & simulate-webhook steps.'
      );
    } else {
      // Setup isolated category + product for payment tests
      const catRes = await admin.request('/admin/categories', {
        method: 'POST',
        body: {
          name: `QA Razorpay Cat ${stamp}`,
          slug: `qa-rzp-cat-${stamp}`,
        },
      });
      assertEqual(catRes.status, 201, 'setup category');
      tempCatId = catRes.data.category._id;

      const prodRes = await admin.request('/admin/products', {
        method: 'POST',
        body: {
          title: `QA Razorpay Router ${stamp}`,
          description: 'Test hardware for offline Razorpay webhook suite',
          price: 125.5,
          category: tempCatId,
          stockQty: 10,
          isActive: true,
        },
      });
      assertEqual(prodRes.status, 201, 'setup product');
      tempProd = prodRes.data.product;

      const enqRes1 = await pub.request('/enquiries', {
        method: 'POST',
        body: {
          fullName: 'Razorpay QA Buyer 1',
          companyName: 'Webhook Test Labs',
          email: buyerEmail,
          requestType: 'Quotation Request',
          items: [{ productId: tempProd._id, quantity: 2 }],
        },
      });
      assertEqual(enqRes1.status, 201, 'create enquiry 1');
      ref1 = enqRes1.data.enquiry.referenceId;

      const enqList1 = await admin.request(
        `/admin/enquiries?search=${encodeURIComponent(ref1)}`
      );
      if (enqList1.data?.enquiries?.[0]?._id) {
        createdEnquiryIds.push(enqList1.data.enquiries[0]._id);
      }

      await test('POST /payments/orders creates mock order with server-derived amount and idempotent reuse', async () => {
        const res = await pub.request('/payments/orders', {
          method: 'POST',
          body: { referenceId: ref1, email: buyerEmail },
        });
        assertEqual(res.status, 201, 'create order status');
        assertEqual(res.data.mode, 'mock', 'order mode');
        assert(res.data.payment?.razorpayOrderId?.startsWith('order_mock_'), 'mock order id');
        assertEqual(res.data.payment.amount, 251, 'server-derived amount (125.5 * 2)');
        assertEqual(res.data.payment.amountPaise, 25100, 'amountPaise');
        assertEqual(res.data.payment.status, 'created', 'initial payment status');
        order1 = res.data.payment;

        const reuse = await pub.request('/payments/orders', {
          method: 'POST',
          body: { referenceId: ref1, email: buyerEmail },
        });
        assertEqual(reuse.status, 200, 'idempotent reuse status');
        assertEqual(
          reuse.data.payment.razorpayOrderId,
          order1.razorpayOrderId,
          'reused razorpayOrderId'
        );
      });

      const signedEventId = `evt_qa_cap_${stamp}`;
      const capturedPayload = JSON.stringify({
        entity: 'event',
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: `pay_qa_cap_${stamp}`,
              entity: 'payment',
              amount: order1.amountPaise,
              currency: order1.currency,
              status: 'captured',
              order_id: order1.razorpayOrderId,
              method: 'card',
            },
          },
        },
      });
      const capturedSig = signWebhookBody(capturedPayload, webhookSecret);

      await test('POST /payments/webhook accepts validly HMAC-SHA256-signed payment.captured and marks enquiry paid', async () => {
        const res = await pub.request('/payments/webhook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Razorpay-Signature': capturedSig,
            'X-Razorpay-Event-Id': signedEventId,
          },
          body: capturedPayload,
        });
        assertEqual(res.status, 200, 'webhook status');
        assertEqual(res.data?.received, true, 'received true');
        assertEqual(res.data?.paymentStatus, 'captured', 'paymentStatus captured');
        assertEqual(res.data?.enquiryPaymentStatus, 'paid', 'enquiryPaymentStatus paid');
      });

      await test('GET /payments/status/:referenceId and /enquiries/track/:referenceId reflect paid state', async () => {
        const payStatus = await pub.request(
          `/payments/status/${encodeURIComponent(ref1)}?email=${encodeURIComponent(buyerEmail)}`
        );
        assertEqual(payStatus.status, 200, 'payment status HTTP 200');
        assertEqual(payStatus.data?.enquiry?.paymentStatus, 'paid', 'status paymentStatus paid');
        assert(Boolean(payStatus.data?.enquiry?.paidAt), 'status paidAt set');
        assertEqual(payStatus.data?.payment?.status, 'captured', 'payment summary captured');

        const track = await pub.request(
          `/enquiries/track/${encodeURIComponent(ref1)}?email=${encodeURIComponent(buyerEmail)}`
        );
        assertEqual(track.status, 200, 'track status HTTP 200');
        assertEqual(track.data?.enquiry?.paymentStatus, 'paid', 'track paymentStatus paid');
        assert(Boolean(track.data?.enquiry?.paidAt), 'track paidAt set');
      });

      await test('POST /payments/webhook deduplicates replayed eventKey (duplicate: true)', async () => {
        const replay = await pub.request('/payments/webhook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Razorpay-Signature': capturedSig,
            'X-Razorpay-Event-Id': signedEventId,
          },
          body: capturedPayload,
        });
        assertEqual(replay.status, 200, 'replay status');
        assertEqual(replay.data?.received, true, 'replay received');
        assertEqual(replay.data?.duplicate, true, 'replay duplicate true');
      });

      await test('POST /payments/simulate-webhook works in mock mode for payment.failed and payment.captured', async () => {
        const enqRes2 = await pub.request('/enquiries', {
          method: 'POST',
          body: {
            fullName: 'Razorpay QA Buyer 2',
            email: buyerEmail,
            requestType: 'Quotation Request',
            items: [{ productId: tempProd._id, quantity: 1 }],
          },
        });
        assertEqual(enqRes2.status, 201, 'create enquiry 2');
        ref2 = enqRes2.data.enquiry.referenceId;

        const enqList2 = await admin.request(
          `/admin/enquiries?search=${encodeURIComponent(ref2)}`
        );
        if (enqList2.data?.enquiries?.[0]?._id) {
          createdEnquiryIds.push(enqList2.data.enquiries[0]._id);
        }

        const ord2Res = await pub.request('/payments/orders', {
          method: 'POST',
          body: { referenceId: ref2, email: buyerEmail },
        });
        assertEqual(ord2Res.status, 201, 'create order 2');
        order2 = ord2Res.data.payment;

        const simFail = await pub.request('/payments/simulate-webhook', {
          method: 'POST',
          body: {
            razorpayOrderId: order2.razorpayOrderId,
            event: 'payment.failed',
            method: 'upi',
          },
        });
        assertEqual(simFail.status, 200, 'simulate fail status');
        assertEqual(simFail.data?.paymentStatus, 'failed', 'simulated fail status');

        const simCap = await pub.request('/payments/simulate-webhook', {
          method: 'POST',
          body: {
            razorpayOrderId: order2.razorpayOrderId,
            event: 'payment.captured',
            method: 'card',
          },
        });
        assertEqual(simCap.status, 200, 'simulate captured status');
        assertEqual(simCap.data?.paymentStatus, 'captured', 'simulated captured status');
      });

      await test('Admin /admin/payments, /admin/payments/:id, /admin/diagnostics & /admin/dashboard expose payment data without secrets', async () => {
        const listRes = await admin.request(
          `/admin/payments?search=${encodeURIComponent(ref1)}`
        );
        assertEqual(listRes.status, 200, 'admin payments list status');
        assertEqual(listRes.data?.payments?.length, 1, 'found payment for ref1');
        const paymentId = listRes.data.payments[0]._id;

        const detailRes = await admin.request(`/admin/payments/${paymentId}`);
        assertEqual(detailRes.status, 200, 'admin payment detail status');
        assertEqual(detailRes.data?.payment?.referenceId, ref1, 'detail referenceId');
        assert(
          Array.isArray(detailRes.data?.payment?.webhookEvents) &&
            detailRes.data.payment.webhookEvents.length >= 1,
          'webhookEvents audit log populated'
        );

        const diagRes = await admin.request('/admin/diagnostics');
        assertEqual(diagRes.status, 200, 'diagnostics status');
        assertEqual(diagRes.data?.razorpay?.mode, 'mock', 'diagnostics razorpay mode');
        assertEqual(
          diagRes.data?.razorpay?.webhookEndpoint,
          '/api/v1/payments/webhook',
          'diagnostics webhookEndpoint'
        );
        assert(
          typeof diagRes.data?.database?.collections?.payments === 'number',
          'diagnostics payments collection count'
        );
        assert(!JSON.stringify(diagRes.data).includes(webhookSecret), 'no secret in diagnostics');

        const dashRes = await admin.request('/admin/dashboard');
        assertEqual(dashRes.status, 200, 'dashboard status');
        assert(
          typeof dashRes.data?.kpis?.paidPaymentsCount === 'number' &&
            dashRes.data.kpis.paidPaymentsCount >= 1,
          'dashboard paidPaymentsCount >= 1'
        );
        assert(
          typeof dashRes.data?.kpis?.paidRevenue === 'number' &&
            dashRes.data.kpis.paidRevenue > 0,
          'dashboard paidRevenue > 0'
        );
      });
    }
  } finally {
    for (const enqId of createdEnquiryIds) {
      await admin.request(`/admin/enquiries/${enqId}`, { method: 'DELETE' }).catch(() => {});
    }
    if (tempProd?._id) {
      await admin.request(`/admin/products/${tempProd._id}`, { method: 'DELETE' }).catch(() => {});
    }
    if (tempCatId) {
      await admin.request(`/admin/categories/${tempCatId}`, { method: 'DELETE' }).catch(() => {});
    }
  }

  return finish();
}

if (
  import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` ||
  process.argv[1]?.endsWith('test-razorpay-webhooks.mjs')
) {
  const result = await runRazorpayWebhookTests();
  if (result.failed > 0) process.exit(1);
}
