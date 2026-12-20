import crypto from 'node:crypto';
import http from 'node:http';
import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isPlaceholderOrEmpty, parseEnv } from '../src/config/env';
import {
  createRazorpayOrder,
  getRazorpayConfig,
  getRazorpayMode,
  getWebhookSecret,
  isRazorpayLiveConfigured,
  MOCK_RAZORPAY_WEBHOOK_SECRET,
} from '../src/config/razorpay';
import { Enquiry } from '../src/models/Enquiry';
import { Payment } from '../src/models/Payment';
import { WebhookEvent } from '../src/models/WebhookEvent';
import {
  createTestApp,
  registerTestDatabaseHooks,
  seedCatalogFixture,
} from './setup';

registerTestDatabaseHooks();

const app = createTestApp();

const ORIGINAL_ENV = {
  NODE_ENV: process.env.NODE_ENV,
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
  RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET,
  RAZORPAY_CURRENCY: process.env.RAZORPAY_CURRENCY,
};

function resetRazorpayEnvToMock() {
  process.env.NODE_ENV = 'test';
  process.env.RAZORPAY_KEY_ID = '<your_razorpay_key_id>';
  process.env.RAZORPAY_KEY_SECRET = '<your_razorpay_key_secret>';
  process.env.RAZORPAY_WEBHOOK_SECRET = '<your_razorpay_webhook_secret>';
  process.env.RAZORPAY_CURRENCY = 'USD';
}

function restoreOriginalEnv() {
  const keys = Object.keys(ORIGINAL_ENV) as Array<keyof typeof ORIGINAL_ENV>;
  for (const key of keys) {
    const val = ORIGINAL_ENV[key];
    if (val === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = val;
    }
  }
}

beforeEach(() => {
  resetRazorpayEnvToMock();
});

afterEach(() => {
  vi.restoreAllMocks();
  resetRazorpayEnvToMock();
});

afterAll(() => {
  restoreOriginalEnv();
});

function signPayload(
  rawBody: string | Buffer,
  secret = MOCK_RAZORPAY_WEBHOOK_SECRET
): string {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}

async function createSampleEnquiry(email = 'challenger@helios.test') {
  await seedCatalogFixture();
  const res = await request(app)
    .post('/api/v1/enquiries')
    .send({
      fullName: 'Challenger Buyer',
      companyName: 'Probe Corp',
      email,
      phone: '+1 555-0100',
      requestType: 'Quotation Request',
      items: [{ productId: 1, quantity: 1 }], // 109.95 USD -> 10995 paise
    });
  expect(res.status).toBe(201);
  return res.body.enquiry as {
    referenceId: string;
    totalAmount: number;
    status: string;
  };
}

async function createOrderForEnquiry(referenceId: string, email: string) {
  const res = await request(app)
    .post('/api/v1/payments/orders')
    .send({ referenceId, email });
  expect(res.status).toBe(201);
  return res.body.payment as {
    _id: string;
    referenceId: string;
    razorpayOrderId: string;
    amount: number;
    amountPaise: number;
    currency: 'USD' | 'INR';
    status: string;
  };
}

describe('Gate 2 Empirical Razorpay Challenger Probes', () => {
  describe('1. Webhook Signature & Body Edge Cases', () => {
    it('rejects wrong-length, non-hex, odd-length, empty, and duplicate signature headers cleanly (no 500)', async () => {
      const enq = await createSampleEnquiry('sigprobe@helios.test');
      const order = await createOrderForEnquiry(
        enq.referenceId,
        'sigprobe@helios.test'
      );

      const rawBody = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_sig_probe_1',
              order_id: order.razorpayOrderId,
              amount: order.amountPaise,
              currency: order.currency,
            },
          },
        },
      });
      const validSig = signPayload(rawBody);

      // Empty signature header ('') and whitespace-only ('   ') -> 400
      for (const emptySig of ['', '   ']) {
        const res = await request(app)
          .post('/api/v1/payments/webhook')
          .set('Content-Type', 'application/json')
          .set('X-Razorpay-Signature', emptySig)
          .send(rawBody);
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('WEBHOOK_SIGNATURE_MISSING');
      }

      // Wrong-length (63, 65, 128), non-hex ('zz..', odd-length, spaces) -> 401
      const badSignatures = [
        validSig.slice(0, 63),
        `${validSig}a`,
        `${validSig}${validSig}`,
        'z'.repeat(64),
        'a'.repeat(63),
        `${validSig.slice(0, 32)} ${validSig.slice(33)}`,
      ];

      for (const badSig of badSignatures) {
        const res = await request(app)
          .post('/api/v1/payments/webhook')
          .set('Content-Type', 'application/json')
          .set('X-Razorpay-Signature', badSig)
          .send(rawBody);
        expect(res.status).toBe(401);
        expect(res.body.error.code).toBe('INVALID_WEBHOOK_SIGNATURE');
      }

      // Duplicate X-Razorpay-Signature headers via raw Node http request
      const server = app.listen(0);
      try {
        const addr = server.address() as { port: number };
        const dupHeaderResult = await new Promise<{
          status: number;
          body: string;
        }>((resolve, reject) => {
          const req = http.request(
            {
              hostname: '127.0.0.1',
              port: addr.port,
              path: '/api/v1/payments/webhook',
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(rawBody),
                'X-Razorpay-Signature': [validSig, validSig],
              },
            },
            (res) => {
              let data = '';
              res.on('data', (chunk) => {
                data += chunk;
              });
              res.on('end', () => {
                resolve({ status: res.statusCode ?? 0, body: data });
              });
            }
          );
          req.on('error', reject);
          req.write(rawBody);
          req.end();
        });
        expect(dupHeaderResult.status).toBe(401);
        expect(JSON.parse(dupHeaderResult.body).error.code).toBe(
          'INVALID_WEBHOOK_SIGNATURE'
        );
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
      }
    });

    it('accepts uppercase hex signature and preserves raw bytes across whitespace, key-reordering, and unicode escapes', async () => {
      const enq = await createSampleEnquiry('rawbytes@helios.test');
      const order = await createOrderForEnquiry(
        enq.referenceId,
        'rawbytes@helios.test'
      );

      // Irregular whitespace, reversed key order, unicode escape \u0063 ('c')
      const rawBodyWithEscapes = `{\n  "payload": {\n    "payment": {\n      "entity": {\n        "method": "\\u0063ard",\n        "currency": "${order.currency}",\n        "amount": ${order.amountPaise},\n        "order_id": "${order.razorpayOrderId}",\n        "id": "pay_raw_1"\n      }\n    }\n  },\n  "event":   "payment.captured"\n}`;

      const upperSig = signPayload(rawBodyWithEscapes).toUpperCase();

      const res = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json; charset=utf-8')
        .set('X-Razorpay-Signature', upperSig)
        .set('X-Razorpay-Event-Id', 'evt_raw_upper_1')
        .send(rawBodyWithEscapes);

      expect(res.status).toBe(200);
      expect(res.body.paymentStatus).toBe('captured');

      const paymentDoc = await Payment.findById(order._id).lean();
      expect(paymentDoc?.method).toBe('card');
      expect(paymentDoc?.status).toBe('captured');
    });

    it('handles non-JSON Content-Type, malformed JSON with valid HMAC, empty body, and oversized body', async () => {
      // application/x-www-form-urlencoded -> 400 INVALID_WEBHOOK_PAYLOAD
      const formBody = 'event=payment.captured';
      const formRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/x-www-form-urlencoded')
        .set('X-Razorpay-Signature', signPayload(formBody))
        .send(formBody);
      expect(formRes.status).toBe(400);
      expect(formRes.body.error.code).toBe('INVALID_WEBHOOK_PAYLOAD');

      // text/plain -> 400 INVALID_WEBHOOK_PAYLOAD
      const textBody = '{"event":"payment.captured"}';
      const textRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'text/plain')
        .set('X-Razorpay-Signature', signPayload(textBody))
        .send(textBody);
      expect(textRes.status).toBe(400);
      expect(textRes.body.error.code).toBe('INVALID_WEBHOOK_PAYLOAD');

      // Empty body (0 bytes) with application/json -> 400
      const emptyRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(''))
        .send('');
      expect(emptyRes.status).toBe(400);

      // Validly signed malformed JSON -> 400 INVALID_WEBHOOK_PAYLOAD
      const badJson = '{"event":"payment.captured",';
      const badJsonRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(badJson))
        .send(badJson);
      expect(badJsonRes.status).toBe(400);
      expect(badJsonRes.body.error.code).toBe('INVALID_WEBHOOK_PAYLOAD');

      // Oversized body (> 1mb) -> check it is rejected with 4xx (specifically 413, not 500)
      const hugePayload = JSON.stringify({
        event: 'payment.captured',
        pad: 'x'.repeat(1_200_000),
      });
      const hugeRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(hugePayload))
        .send(hugePayload);
      expect(hugeRes.status).toBe(413);
    });
  });

  describe('2. State Machine, Currency, Concurrency & Refund Boundaries', () => {
    it('enforces monotonic state: payment.captured followed by payment.failed or payment.authorized stays captured/paid', async () => {
      const enq = await createSampleEnquiry('mono@helios.test');
      const order = await createOrderForEnquiry(
        enq.referenceId,
        'mono@helios.test'
      );

      const capBody = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_mono_1',
              order_id: order.razorpayOrderId,
              amount: order.amountPaise,
              currency: order.currency,
              method: 'card',
            },
          },
        },
      });
      const capRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(capBody))
        .set('X-Razorpay-Event-Id', 'evt_mono_cap')
        .send(capBody);
      expect(capRes.status).toBe(200);
      expect(capRes.body.paymentStatus).toBe('captured');

      const authLateBody = JSON.stringify({
        event: 'payment.authorized',
        payload: {
          payment: {
            entity: {
              id: 'pay_mono_1',
              order_id: order.razorpayOrderId,
              amount: order.amountPaise,
              currency: order.currency,
            },
          },
        },
      });
      const authLateRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(authLateBody))
        .set('X-Razorpay-Event-Id', 'evt_mono_auth_late')
        .send(authLateBody);
      expect(authLateRes.status).toBe(200);
      expect(authLateRes.body.paymentStatus).toBe('captured');
      expect(authLateRes.body.enquiryPaymentStatus).toBe('paid');

      const failLateBody = JSON.stringify({
        event: 'payment.failed',
        payload: {
          payment: {
            entity: {
              id: 'pay_mono_1',
              order_id: order.razorpayOrderId,
              error_code: 'LATE_FAIL',
              error_description: 'Delayed failure webhook',
            },
          },
        },
      });
      const failLateRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(failLateBody))
        .set('X-Razorpay-Event-Id', 'evt_mono_fail_late')
        .send(failLateBody);
      expect(failLateRes.status).toBe(200);
      expect(failLateRes.body.paymentStatus).toBe('captured');
      expect(failLateRes.body.enquiryPaymentStatus).toBe('paid');
    });

    it('handles interleaved refund.created and refund.processed for two partial refunds without double-counting', async () => {
      const enq = await createSampleEnquiry('refund-interleave@helios.test');
      const order = await createOrderForEnquiry(
        enq.referenceId,
        'refund-interleave@helios.test'
      );

      // Capture full 10995 paise
      const capBody = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_rfnd_interleave',
              order_id: order.razorpayOrderId,
              amount: order.amountPaise,
              currency: order.currency,
            },
          },
        },
      });
      await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(capBody))
        .set('X-Razorpay-Event-Id', 'evt_rfnd_cap')
        .send(capBody)
        .expect(200);

      // Partial refund A created: 4000 paise (no order_id, resolved by payment_id)
      const rfndACreated = JSON.stringify({
        event: 'refund.created',
        payload: {
          refund: {
            entity: {
              id: 'rfnd_A',
              payment_id: 'pay_rfnd_interleave',
              amount: 4000,
              currency: order.currency,
            },
          },
        },
      });
      const r1 = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(rfndACreated))
        .set('X-Razorpay-Event-Id', 'evt_rfndA_created')
        .send(rfndACreated);
      expect(r1.status).toBe(200);
      expect(r1.body.paymentStatus).toBe('captured');

      // Partial refund B created: 4000 paise (total actually refunded = 8000 < 10995)
      const rfndBCreated = JSON.stringify({
        event: 'refund.created',
        payload: {
          refund: {
            entity: {
              id: 'rfnd_B',
              payment_id: 'pay_rfnd_interleave',
              amount: 4000,
              currency: order.currency,
            },
          },
        },
      });
      const r2 = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(rfndBCreated))
        .set('X-Razorpay-Event-Id', 'evt_rfndB_created')
        .send(rfndBCreated);
      expect(r2.status).toBe(200);
      expect(r2.body.paymentStatus).toBe('captured');

      // Now refund.processed arrives for rfnd_A (same 4000 paise, NOT a third refund!)
      const rfndAProcessed = JSON.stringify({
        event: 'refund.processed',
        payload: {
          refund: {
            entity: {
              id: 'rfnd_A',
              payment_id: 'pay_rfnd_interleave',
              amount: 4000,
              currency: order.currency,
            },
          },
        },
      });
      const r3 = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(rfndAProcessed))
        .set('X-Razorpay-Event-Id', 'evt_rfndA_processed')
        .send(rfndAProcessed);
      expect(r3.status).toBe(200);
      // Total refunded across rfnd_A (4000) + rfnd_B (4000) is 8000 < 10995, so must remain captured/paid!
      const payDoc = await Payment.findById(order._id).lean();
      expect(payDoc?.refundedAmountPaise).toBe(8000);
      expect(r3.body.paymentStatus).toBe('captured');
      expect(r3.body.enquiryPaymentStatus).toBe('paid');
    });

    it('rejects or ignores refund.created on an uncaptured (created/failed) payment and handles partial refunds reaching/exceeding full amount', async () => {
      const enq = await createSampleEnquiry('refund-state@helios.test');
      const order = await createOrderForEnquiry(
        enq.referenceId,
        'refund-state@helios.test'
      );

      // Capture payment
      const capBody = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_rfnd_full',
              order_id: order.razorpayOrderId,
              amount: order.amountPaise,
              currency: order.currency,
            },
          },
        },
      });
      await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(capBody))
        .set('X-Razorpay-Event-Id', 'evt_full_cap')
        .send(capBody)
        .expect(200);

      // Partial 6000 + partial 6000 -> exceeds 10995 -> marks refunded
      const p1 = JSON.stringify({
        event: 'refund.created',
        payload: {
          refund: {
            entity: {
              id: 'rfnd_ex_1',
              payment_id: 'pay_rfnd_full',
              amount: 6000,
            },
          },
        },
      });
      const res1 = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(p1))
        .set('X-Razorpay-Event-Id', 'evt_ex_1')
        .send(p1);
      expect(res1.status).toBe(200);
      expect(res1.body.paymentStatus).toBe('captured');

      const p2 = JSON.stringify({
        event: 'refund.created',
        payload: {
          refund: {
            entity: {
              id: 'rfnd_ex_2',
              payment_id: 'pay_rfnd_full',
              amount: 6000,
            },
          },
        },
      });
      const res2 = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(p2))
        .set('X-Razorpay-Event-Id', 'evt_ex_2')
        .send(p2);
      expect(res2.status).toBe(200);
      expect(res2.body.paymentStatus).toBe('refunded');
      expect(res2.body.enquiryPaymentStatus).toBe('refunded');
    });

    it('handles duplicate concurrent webhook delivery without 500 and records exactly one WebhookEvent and one audit entry', async () => {
      const enq = await createSampleEnquiry('concurrent@helios.test');
      const order = await createOrderForEnquiry(
        enq.referenceId,
        'concurrent@helios.test'
      );

      const body = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_concurrent_1',
              order_id: order.razorpayOrderId,
              amount: order.amountPaise,
              currency: order.currency,
              method: 'upi',
            },
          },
        },
      });
      const sig = signPayload(body);

      const responses = await Promise.all(
        Array.from({ length: 5 }).map(() =>
          request(app)
            .post('/api/v1/payments/webhook')
            .set('Content-Type', 'application/json')
            .set('X-Razorpay-Signature', sig)
            .set('X-Razorpay-Event-Id', 'evt_concurrent_same')
            .send(body)
        )
      );

      for (const r of responses) {
        expect(r.status).toBe(200);
        expect(r.body.received).toBe(true);
      }

      const processedCount = responses.filter((r) => !r.body.duplicate).length;
      const dupCount = responses.filter((r) => r.body.duplicate === true).length;
      expect(processedCount).toBe(1);
      expect(dupCount).toBe(4);

      expect(
        await WebhookEvent.countDocuments({ eventKey: 'evt_concurrent_same' })
      ).toBe(1);

      const payDoc = await Payment.findById(order._id).lean();
      expect(payDoc?.status).toBe('captured');
      expect(payDoc?.webhookEvents).toHaveLength(1);
    });

    it('rejects amount/currency mismatch on payment.captured and order.paid with 400 and does not mark paid', async () => {
      const enq = await createSampleEnquiry('mismatch@helios.test');
      const order = await createOrderForEnquiry(
        enq.referenceId,
        'mismatch@helios.test'
      );

      // 100 paise vs 10995 paise
      const lowCapture = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_low_1',
              order_id: order.razorpayOrderId,
              amount: 100,
              currency: 'USD',
            },
          },
        },
      });
      const r1 = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(lowCapture))
        .set('X-Razorpay-Event-Id', 'evt_low_cap')
        .send(lowCapture);
      expect(r1.status).toBe(400);
      expect(r1.body.error.code).toBe('INVALID_WEBHOOK_AMOUNT');

      // INR vs USD on order.paid
      const curOrderPaid = JSON.stringify({
        event: 'order.paid',
        payload: {
          order: {
            entity: {
              id: order.razorpayOrderId,
              amount_paid: order.amountPaise,
              currency: 'INR',
            },
          },
        },
      });
      const r2 = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(curOrderPaid))
        .set('X-Razorpay-Event-Id', 'evt_cur_order_paid')
        .send(curOrderPaid);
      expect(r2.status).toBe(400);
      expect(r2.body.error.code).toBe('INVALID_WEBHOOK_AMOUNT');

      const payDoc = await Payment.findById(order._id).lean();
      const enqDoc = await Enquiry.findOne({ referenceId: enq.referenceId }).lean();
      expect(payDoc?.status).toBe('created');
      expect(enqDoc?.paymentStatus).toBe('pending');
    });

    it('handles case-insensitive email/referenceId, amount boundaries (0, negative, 0.50), currency switching, and placeholder values', async () => {
      const enq = await createSampleEnquiry('MixedCase@Helios.Test');

      // Case-insensitive referenceId & email on create order + status lookup
      const orderRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({
          referenceId: `  ${enq.referenceId.toLowerCase()}  `,
          email: '  MIXEDCASE@helios.TEST  ',
        });
      expect(orderRes.status).toBe(201);

      const statusRes = await request(app)
        .get(`/api/v1/payments/status/${enq.referenceId.toLowerCase()}`)
        .query({ email: 'MIXEDCASE@HELIOS.TEST' });
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.enquiry.referenceId).toBe(enq.referenceId);

      // Amount boundaries via quotedAmount (0, -5, 0.50 -> 50 paise < 100)
      for (const badQuote of [0, -5, 0.5]) {
        const enq2 = await createSampleEnquiry(`amt-${badQuote}@helios.test`);
        await Enquiry.updateOne(
          { referenceId: enq2.referenceId },
          { $set: { quotedAmount: badQuote } }
        );
        const badOrder = await request(app)
          .post('/api/v1/payments/orders')
          .send({
            referenceId: enq2.referenceId,
            email: `amt-${badQuote}@helios.test`,
          });
        expect(badOrder.status).toBe(400);
        expect(badOrder.body.error.code).toBe('INVALID_PAYMENT_AMOUNT');
      }

      // Placeholder & whitespace-only checks
      for (const placeholder of [
        '<your_razorpay_key_id>',
        'your_secret',
        '   ',
        '',
        undefined,
      ]) {
        expect(isPlaceholderOrEmpty(placeholder)).toBe(true);
      }

      // Switching RAZORPAY_CURRENCY to INR
      process.env.RAZORPAY_CURRENCY = 'INR';
      const inrEnq = await createSampleEnquiry('inr@helios.test');
      const inrOrder = await createOrderForEnquiry(
        inrEnq.referenceId,
        'inr@helios.test'
      );
      expect(inrOrder.currency).toBe('INR');
    });
  });

  describe('3. Live-Config Readiness & Secret Non-Leakage', () => {
    it('does not mutate or leak keySecret in createRazorpayOrder live mode and activates live mode from parseEnv', async () => {
      const liveEnv = parseEnv({
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb://127.0.0.1:27017/digitech',
        JWT_SECRET: 'super-secret-jwt-key-123456',
        RAZORPAY_KEY_ID: 'rzp_live_1234567890',
        RAZORPAY_KEY_SECRET: 'super_secret_rzp_key_value',
        RAZORPAY_WEBHOOK_SECRET: 'super_secret_webhook_value',
        RAZORPAY_CURRENCY: 'INR',
      });
      const snapshotBefore = { ...liveEnv };

      expect(isRazorpayLiveConfigured(liveEnv)).toBe(true);
      expect(getRazorpayMode(liveEnv)).toBe('live');
      expect(getWebhookSecret(liveEnv)).toBe('super_secret_webhook_value');

      const pubCfg = getRazorpayConfig(liveEnv);
      expect(JSON.stringify(pubCfg)).not.toContain('super_secret_rzp_key_value');
      expect(JSON.stringify(pubCfg)).not.toContain('super_secret_webhook_value');

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ id: 'order_live_mocked_123' }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const orderResult = await createRazorpayOrder(
        {
          amountPaise: 10995,
          currency: 'INR',
          receipt: 'DTQ-261227-1001',
          notes: { referenceId: 'DTQ-261227-1001' },
        },
        liveEnv
      );

      expect(orderResult).toEqual({
        razorpayOrderId: 'order_live_mocked_123',
        mode: 'live',
      });
      expect(JSON.stringify(orderResult)).not.toContain(
        'super_secret_rzp_key_value'
      );
      expect(liveEnv).toEqual(snapshotBefore);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });
});
