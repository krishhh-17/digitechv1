import crypto from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isPlaceholderOrEmpty, parseEnv } from '../src/config/env';
import {
  getRazorpayConfig,
  getRazorpayMode,
  getWebhookSecret,
  isRazorpayLiveConfigured,
  MOCK_RAZORPAY_KEY_ID,
  MOCK_RAZORPAY_WEBHOOK_SECRET,
} from '../src/config/razorpay';
import { Enquiry } from '../src/models/Enquiry';
import { Payment } from '../src/models/Payment';
import { WebhookEvent } from '../src/models/WebhookEvent';
import { seedAdmin } from '../src/scripts/seedAdmin';
import { User } from '../src/models/User';
import {
  createTestApp,
  registerTestDatabaseHooks,
  seedCatalogFixture,
} from './setup';

registerTestDatabaseHooks();

const app = createTestApp();
const ADMIN_PASS = 'AdminPass!2026';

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
  resetRazorpayEnvToMock();
});

afterAll(() => {
  restoreOriginalEnv();
});

function signPayload(
  rawBody: string | Buffer,
  secret = MOCK_RAZORPAY_WEBHOOK_SECRET
): string {
  return crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');
}

async function createSampleEnquiry(overrides: Partial<{
  email: string;
  productLegacyId: number;
  quantity: number;
  requestType: 'Quotation Request' | 'Bulk Order Enquiry' | 'Technical Support';
}> = {}) {
  await seedCatalogFixture();
  const res = await request(app)
    .post('/api/v1/enquiries')
    .send({
      fullName: 'Ava Patel',
      companyName: 'Helios Systems',
      email: overrides.email ?? 'ava@helios.test',
      phone: '+1 555-0199',
      requestType: overrides.requestType ?? 'Quotation Request',
      items:
        overrides.requestType === 'Technical Support'
          ? []
          : [
              {
                productId: overrides.productLegacyId ?? 1,
                quantity: overrides.quantity ?? 2,
              },
            ],
    });
  expect(res.status).toBe(201);
  return res.body.enquiry as {
    referenceId: string;
    totalAmount: number;
    status: string;
  };
}

async function getStaffAgent(role: 'admin' | 'editor' = 'admin') {
  const email =
    role === 'admin' ? 'admin@digitech.test' : 'editor@digitech.test';
  if (role === 'admin') {
    await seedAdmin({ email, password: ADMIN_PASS, name: 'Test Admin' });
  } else {
    const bcrypt = await import('bcryptjs');
    const passwordHash = await bcrypt.default.hash(ADMIN_PASS, 10);
    await User.create({
      name: 'Test Editor',
      email,
      passwordHash,
      role: 'editor',
      isActive: true,
    });
  }
  const agent = request.agent(app);
  const loginRes = await agent
    .post('/api/v1/auth/login')
    .send({ email, password: ADMIN_PASS });
  expect(loginRes.status).toBe(200);
  return agent;
}

describe('M3 Razorpay Config, Orders & Signed-Webhook Tests', () => {
  describe('Credential-ready environment & mode detection (offline)', () => {
    it('detects placeholder/empty credentials as mock mode and valid credentials as live mode via parseEnv & razorpay helpers', () => {
      expect(isPlaceholderOrEmpty(undefined)).toBe(true);
      expect(isPlaceholderOrEmpty('')).toBe(true);
      expect(isPlaceholderOrEmpty('<your_razorpay_key_id>')).toBe(true);
      expect(isPlaceholderOrEmpty('your_razorpay_key')).toBe(true);
      expect(isPlaceholderOrEmpty('placeholder-secret')).toBe(true);
      expect(isPlaceholderOrEmpty('rzp_test_1234567890')).toBe(false);

      const mockEnv = parseEnv({
        NODE_ENV: 'test',
        RAZORPAY_KEY_ID: '<your_razorpay_key_id>',
        RAZORPAY_KEY_SECRET: '<your_razorpay_key_secret>',
        RAZORPAY_WEBHOOK_SECRET: '<your_razorpay_webhook_secret>',
      });
      expect(mockEnv.RAZORPAY_CURRENCY).toBe('USD');
      expect(isRazorpayLiveConfigured(mockEnv)).toBe(false);
      expect(getRazorpayMode(mockEnv)).toBe('mock');
      expect(getRazorpayConfig(mockEnv)).toMatchObject({
        mode: 'mock',
        configured: false,
        keyId: MOCK_RAZORPAY_KEY_ID,
        currency: 'USD',
        hasKeyId: false,
        hasKeySecret: false,
        hasWebhookSecret: false,
      });
      expect(getWebhookSecret(mockEnv)).toBe(MOCK_RAZORPAY_WEBHOOK_SECRET);

      const liveEnv = parseEnv({
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb://127.0.0.1:27017/digitech',
        JWT_SECRET: 'super-strong-jwt-secret-16plus',
        RAZORPAY_KEY_ID: 'rzp_live_abc123',
        RAZORPAY_KEY_SECRET: 'live_key_secret_xyz',
        RAZORPAY_WEBHOOK_SECRET: 'live_whsec_987',
        RAZORPAY_CURRENCY: 'inr',
      });
      expect(liveEnv.RAZORPAY_CURRENCY).toBe('INR');
      expect(isRazorpayLiveConfigured(liveEnv)).toBe(true);
      expect(getRazorpayMode(liveEnv)).toBe('live');
      expect(getRazorpayConfig(liveEnv)).toMatchObject({
        mode: 'live',
        configured: true,
        keyId: 'rzp_live_abc123',
        currency: 'INR',
        hasKeyId: true,
        hasKeySecret: true,
        hasWebhookSecret: true,
      });
      expect(getWebhookSecret(liveEnv)).toBe('live_whsec_987');

      // Production without webhook secret must fail closed (503)
      expect(() =>
        getWebhookSecret({
          NODE_ENV: 'production',
          RAZORPAY_WEBHOOK_SECRET: '<your_razorpay_webhook_secret>',
        })
      ).toThrow(/not configured/i);
    });
  });

  describe('GET /api/v1/payments/config', () => {
    it('returns mock public config with zero secret leakage and reflects RAZORPAY_CURRENCY', async () => {
      const res = await request(app).get('/api/v1/payments/config');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        mode: 'mock',
        keyId: MOCK_RAZORPAY_KEY_ID,
        currency: 'USD',
        webhookEndpoint: '/api/v1/payments/webhook',
      });
      const serialized = JSON.stringify(res.body);
      expect(serialized).not.toContain(MOCK_RAZORPAY_WEBHOOK_SECRET);
      expect(res.body).not.toHaveProperty('keySecret');
      expect(res.body).not.toHaveProperty('webhookSecret');

      process.env.RAZORPAY_CURRENCY = 'INR';
      const inrRes = await request(app).get('/api/v1/payments/config');
      expect(inrRes.status).toBe(200);
      expect(inrRes.body.currency).toBe('INR');
    });
  });

  describe('POST /api/v1/payments/orders', () => {
    it('derives amount and currency server-side, enforces email gating, and idempotently reuses created orders', async () => {
      const enq = await createSampleEnquiry({
        email: 'Buyer@Helios.Test',
        productLegacyId: 1, // 109.95
        quantity: 2, // 219.90
      });

      // Wrong email -> 404
      const wrongEmailRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: enq.referenceId, email: 'other@helios.test' });
      expect(wrongEmailRes.status).toBe(404);
      expect(wrongEmailRes.body.error.code).toBe('ENQUIRY_NOT_FOUND');

      // First order creation -> 201, ignores spoofed amount/currency
      const createRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({
          referenceId: enq.referenceId.toLowerCase(),
          email: 'buyer@helios.test',
          amount: 1,
          currency: 'INR',
        });
      expect(createRes.status).toBe(201);
      expect(createRes.body.mode).toBe('mock');
      expect(createRes.body.keyId).toBe(MOCK_RAZORPAY_KEY_ID);
      expect(createRes.body.payment).toMatchObject({
        referenceId: enq.referenceId,
        amount: 219.9,
        amountPaise: 21990,
        currency: 'USD',
        mode: 'mock',
        status: 'created',
      });
      expect(createRes.body.payment.razorpayOrderId).toMatch(/^order_mock_/);

      // Idempotent reuse -> 200 with same razorpayOrderId
      const reuseRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: enq.referenceId, email: 'buyer@helios.test' });
      expect(reuseRes.status).toBe(200);
      expect(reuseRes.body.payment.razorpayOrderId).toBe(
        createRes.body.payment.razorpayOrderId
      );

      // Quoted amount overrides totalAmount and creates a fresh order
      await Enquiry.updateOne(
        { referenceId: enq.referenceId },
        { $set: { quotedAmount: 195.5, status: 'quoted' } }
      );
      const quotedRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: enq.referenceId, email: 'buyer@helios.test' });
      expect(quotedRes.status).toBe(201);
      expect(quotedRes.body.payment.amount).toBe(195.5);
      expect(quotedRes.body.payment.amountPaise).toBe(19550);
      expect(quotedRes.body.payment.razorpayOrderId).not.toBe(
        createRes.body.payment.razorpayOrderId
      );

      const enqDoc = await Enquiry.findOne({ referenceId: enq.referenceId }).lean();
      expect(enqDoc?.paymentStatus).toBe('pending');
      expect(String(enqDoc?.latestPaymentId)).toBe(quotedRes.body.payment._id);
    });

    it('rejects zero-amount, closed, already-paid, and already-authorized enquiries', async () => {
      const zeroEnq = await createSampleEnquiry({
        email: 'zero@helios.test',
        requestType: 'Technical Support',
      });
      const zeroRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: zeroEnq.referenceId, email: 'zero@helios.test' });
      expect(zeroRes.status).toBe(400);
      expect(zeroRes.body.error.code).toBe('INVALID_PAYMENT_AMOUNT');

      const enq = await createSampleEnquiry({ email: 'guards@helios.test' });

      // Closed enquiry -> 409 ENQUIRY_CLOSED
      await Enquiry.updateOne(
        { referenceId: enq.referenceId },
        { $set: { status: 'closed' } }
      );
      const closedRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: enq.referenceId, email: 'guards@helios.test' });
      expect(closedRes.status).toBe(409);
      expect(closedRes.body.error.code).toBe('ENQUIRY_CLOSED');

      // Paid enquiry -> 409 ENQUIRY_ALREADY_PAID
      await Enquiry.updateOne(
        { referenceId: enq.referenceId },
        { $set: { status: 'won', paymentStatus: 'paid' } }
      );
      const paidRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: enq.referenceId, email: 'guards@helios.test' });
      expect(paidRes.status).toBe(409);
      expect(paidRes.body.error.code).toBe('ENQUIRY_ALREADY_PAID');

      // Authorized payment exists -> 409 PAYMENT_ALREADY_AUTHORIZED
      await Enquiry.updateOne(
        { referenceId: enq.referenceId },
        { $set: { status: 'quoted', paymentStatus: 'pending' } }
      );
      const orderRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: enq.referenceId, email: 'guards@helios.test' });
      expect(orderRes.status).toBe(201);
      await Payment.updateOne(
        { _id: orderRes.body.payment._id },
        { $set: { status: 'authorized' } }
      );
      const authGuardRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: enq.referenceId, email: 'guards@helios.test' });
      expect(authGuardRes.status).toBe(409);
      expect(authGuardRes.body.error.code).toBe('PAYMENT_ALREADY_AUTHORIZED');
    });
  });

  describe('POST /api/v1/payments/webhook', () => {
    it('rejects missing, invalid, wrong-secret, malformed signatures and non-JSON/non-Buffer payloads without mutating DB', async () => {
      const enq = await createSampleEnquiry({ email: 'sig@helios.test' });
      const orderRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: enq.referenceId, email: 'sig@helios.test' });
      const { razorpayOrderId, amountPaise, currency } = orderRes.body.payment;

      const rawBody = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_test_bad_sig',
              order_id: razorpayOrderId,
              amount: amountPaise,
              currency,
              method: 'card',
            },
          },
        },
      });

      // Missing signature -> 400
      const missingRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .send(rawBody);
      expect(missingRes.status).toBe(400);
      expect(missingRes.body.error.code).toBe('WEBHOOK_SIGNATURE_MISSING');

      // Wrong secret -> 401
      const wrongSecretRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(rawBody, 'wrong-secret'))
        .send(rawBody);
      expect(wrongSecretRes.status).toBe(401);
      expect(wrongSecretRes.body.error.code).toBe('INVALID_WEBHOOK_SIGNATURE');

      // Malformed / non-hex / short signature -> 401 (never throws 500 RangeError)
      for (const badSig of ['not-hex-zzz', 'deadbeef']) {
        const malformedRes = await request(app)
          .post('/api/v1/payments/webhook')
          .set('Content-Type', 'application/json')
          .set('X-Razorpay-Signature', badSig)
          .send(rawBody);
        expect(malformedRes.status).toBe(401);
        expect(malformedRes.body.error.code).toBe('INVALID_WEBHOOK_SIGNATURE');
      }

      // Non-Buffer (text/plain) -> 400 INVALID_WEBHOOK_PAYLOAD (not 500)
      const textPayload = 'not json content type';
      const nonBufferRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'text/plain')
        .set('X-Razorpay-Signature', signPayload(textPayload))
        .send(textPayload);
      expect(nonBufferRes.status).toBe(400);
      expect(nonBufferRes.body.error.code).toBe('INVALID_WEBHOOK_PAYLOAD');

      // Invalid JSON with valid signature -> 400 INVALID_WEBHOOK_PAYLOAD
      const brokenJson = '{invalid-json';
      const invalidJsonRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(brokenJson))
        .send(brokenJson);
      expect(invalidJsonRes.status).toBe(400);
      expect(invalidJsonRes.body.error.code).toBe('INVALID_WEBHOOK_PAYLOAD');

      // DB must be completely untouched
      const paymentDoc = await Payment.findOne({ razorpayOrderId }).lean();
      const enquiryDoc = await Enquiry.findOne({ referenceId: enq.referenceId }).lean();
      expect(paymentDoc?.status).toBe('created');
      expect(enquiryDoc?.paymentStatus).toBe('pending');
      expect(await WebhookEvent.countDocuments({})).toBe(0);
    });

    it('verifies valid HMAC signatures across authorized, captured, monotonic failure, replay deduplication, and partial/full refunds', async () => {
      const enq = await createSampleEnquiry({
        email: 'lifecycle@helios.test',
        productLegacyId: 1,
        quantity: 2,
      });
      const orderRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: enq.referenceId, email: 'lifecycle@helios.test' });
      const { razorpayOrderId, amountPaise, currency } = orderRes.body.payment;

      // 1. payment.authorized
      const authBody = JSON.stringify({
        event: 'payment.authorized',
        payload: {
          payment: {
            entity: {
              id: 'pay_mock_life_1',
              order_id: razorpayOrderId,
              amount: amountPaise,
              currency,
              method: 'upi',
            },
          },
        },
      });
      const authRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(authBody))
        .set('X-Razorpay-Event-Id', 'evt_auth_1')
        .send(authBody);
      expect(authRes.status).toBe(200);
      expect(authRes.body).toMatchObject({
        received: true,
        event: 'payment.authorized',
        paymentStatus: 'authorized',
        enquiryPaymentStatus: 'pending',
      });

      // 2. Mismatched amount / currency on payment.captured -> 400 without capturing
      const shortAmountBody = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_mock_life_1',
              order_id: razorpayOrderId,
              amount: amountPaise - 100,
              currency,
            },
          },
        },
      });
      const shortAmountRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(shortAmountBody))
        .set('X-Razorpay-Event-Id', 'evt_bad_amt')
        .send(shortAmountBody);
      expect(shortAmountRes.status).toBe(400);
      expect(shortAmountRes.body.error.code).toBe('INVALID_WEBHOOK_AMOUNT');

      const badCurrencyBody = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_mock_life_1',
              order_id: razorpayOrderId,
              amount: amountPaise,
              currency: 'INR',
            },
          },
        },
      });
      const badCurrencyRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(badCurrencyBody))
        .set('X-Razorpay-Event-Id', 'evt_bad_cur')
        .send(badCurrencyBody);
      expect(badCurrencyRes.status).toBe(400);
      expect(badCurrencyRes.body.error.code).toBe('INVALID_WEBHOOK_AMOUNT');

      // 3. payment.captured -> captured + enquiry paid & won
      const capturedBody = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_mock_life_1',
              order_id: razorpayOrderId,
              amount: amountPaise,
              currency,
              method: 'card',
            },
          },
        },
      });
      const capRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(capturedBody))
        .set('X-Razorpay-Event-Id', 'evt_cap_1')
        .send(capturedBody);
      expect(capRes.status).toBe(200);
      expect(capRes.body).toMatchObject({
        received: true,
        event: 'payment.captured',
        paymentStatus: 'captured',
        enquiryPaymentStatus: 'paid',
      });

      const paidEnquiry = await Enquiry.findOne({ referenceId: enq.referenceId }).lean();
      expect(paidEnquiry?.status).toBe('won');
      expect(paidEnquiry?.paymentStatus).toBe('paid');
      expect(paidEnquiry?.paidAt).toBeTruthy();

      // 4. Replay deduplication (same X-Razorpay-Event-Id) -> 200 duplicate: true
      const replayRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(capturedBody))
        .set('X-Razorpay-Event-Id', 'evt_cap_1')
        .send(capturedBody);
      expect(replayRes.status).toBe(200);
      expect(replayRes.body).toEqual({
        received: true,
        duplicate: true,
        event: 'payment.captured',
      });

      // 5. Monotonic guard: late payment.failed cannot downgrade captured/paid
      const lateFailedBody = JSON.stringify({
        event: 'payment.failed',
        payload: {
          payment: {
            entity: {
              id: 'pay_mock_life_1',
              order_id: razorpayOrderId,
              error_code: 'GATEWAY_ERROR',
              error_description: 'Out of order failure',
            },
          },
        },
      });
      const lateFailRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(lateFailedBody))
        .set('X-Razorpay-Event-Id', 'evt_late_fail_1')
        .send(lateFailedBody);
      expect(lateFailRes.status).toBe(200);
      expect(lateFailRes.body.paymentStatus).toBe('captured');
      expect(lateFailRes.body.enquiryPaymentStatus).toBe('paid');

      // 6. Partial refund via refund.created (without order_id -> fallback by razorpayPaymentId)
      const partialAmount = Math.floor(amountPaise / 2);
      const partialRefundBody = JSON.stringify({
        event: 'refund.created',
        payload: {
          refund: {
            entity: {
              id: 'rfnd_partial_1',
              payment_id: 'pay_mock_life_1',
              amount: partialAmount,
              currency,
            },
          },
        },
      });
      const partialRefundRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(partialRefundBody))
        .set('X-Razorpay-Event-Id', 'evt_rfnd_1')
        .send(partialRefundBody);
      expect(partialRefundRes.status).toBe(200);
      expect(partialRefundRes.body.paymentStatus).toBe('captured');
      expect(partialRefundRes.body.enquiryPaymentStatus).toBe('paid');

      // 7. Remaining refund via refund.processed (fallback by payment_id) -> transitions to refunded
      const remainingAmount = amountPaise - partialAmount;
      const fullRefundBody = JSON.stringify({
        event: 'refund.processed',
        payload: {
          refund: {
            entity: {
              id: 'rfnd_final_2',
              payment_id: 'pay_mock_life_1',
              amount: remainingAmount,
              currency,
            },
          },
        },
      });
      const fullRefundRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(fullRefundBody))
        .set('X-Razorpay-Event-Id', 'evt_rfnd_2')
        .send(fullRefundBody);
      expect(fullRefundRes.status).toBe(200);
      expect(fullRefundRes.body.paymentStatus).toBe('refunded');
      expect(fullRefundRes.body.enquiryPaymentStatus).toBe('refunded');

      const finalPay = await Payment.findOne({ razorpayOrderId }).lean();
      expect(finalPay?.refundId).toBe('rfnd_final_2');
      expect(finalPay?.refundedAmountPaise).toBe(amountPaise);
      expect(finalPay?.webhookEvents.length).toBeGreaterThanOrEqual(5);
    });

    it('processes order.paid, payment.failed, payload-hash deduplication, and unmatched order ignored:true', async () => {
      // A) payment.failed on fresh order, then order.paid succeeds
      const enq = await createSampleEnquiry({ email: 'orderpaid@helios.test' });
      const orderRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: enq.referenceId, email: 'orderpaid@helios.test' });
      const { razorpayOrderId, amountPaise, currency } = orderRes.body.payment;

      const failBody = JSON.stringify({
        event: 'payment.failed',
        payload: {
          payment: {
            entity: {
              id: 'pay_fail_1',
              order_id: razorpayOrderId,
              method: 'netbanking',
              error_code: 'BAD_REQUEST_ERROR',
              error_description: 'Bank declined',
            },
          },
        },
      });
      const failRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(failBody))
        .send(failBody);
      expect(failRes.status).toBe(200);
      expect(failRes.body.paymentStatus).toBe('failed');
      expect(failRes.body.enquiryPaymentStatus).toBe('failed');

      // Replay identical body WITHOUT X-Razorpay-Event-Id -> sha256(rawBody) deduplicates
      const failReplay = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(failBody))
        .send(failBody);
      expect(failReplay.status).toBe(200);
      expect(failReplay.body).toEqual({
        received: true,
        duplicate: true,
        event: 'payment.failed',
      });

      // order.paid transitions failed order/enquiry to captured/paid
      const orderPaidBody = JSON.stringify({
        event: 'order.paid',
        payload: {
          order: {
            entity: {
              id: razorpayOrderId,
              amount_paid: amountPaise,
              currency,
            },
          },
          payment: {
            entity: {
              id: 'pay_order_paid_1',
              method: 'upi',
            },
          },
        },
      });
      const orderPaidRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(orderPaidBody))
        .set('X-Razorpay-Event-Id', 'evt_order_paid_1')
        .send(orderPaidBody);
      expect(orderPaidRes.status).toBe(200);
      expect(orderPaidRes.body.paymentStatus).toBe('captured');
      expect(orderPaidRes.body.enquiryPaymentStatus).toBe('paid');

      // B) Unmatched order -> 200 { received: true, ignored: true }
      const unmatchedBody = JSON.stringify({
        event: 'payment.captured',
        payload: {
          payment: {
            entity: {
              id: 'pay_unknown',
              order_id: 'order_does_not_exist',
              amount: 1000,
              currency: 'USD',
            },
          },
        },
      });
      const unmatchedRes = await request(app)
        .post('/api/v1/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('X-Razorpay-Signature', signPayload(unmatchedBody))
        .set('X-Razorpay-Event-Id', 'evt_unmatched_1')
        .send(unmatchedBody);
      expect(unmatchedRes.status).toBe(200);
      expect(unmatchedRes.body).toEqual({
        received: true,
        ignored: true,
        event: 'payment.captured',
      });
      const ignoredEvt = await WebhookEvent.findOne({
        eventKey: 'evt_unmatched_1',
      }).lean();
      expect(ignoredEvt?.status).toBe('ignored');
    });
  });

  describe('POST /api/v1/payments/simulate-webhook', () => {
    it('simulates payment.failed and payment.captured in mock mode and rejects with 403 MOCK_MODE_ONLY when live-configured', async () => {
      const enq = await createSampleEnquiry({ email: 'sim@helios.test' });
      const orderRes = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: enq.referenceId, email: 'sim@helios.test' });
      const { razorpayOrderId } = orderRes.body.payment;

      const simFail = await request(app)
        .post('/api/v1/payments/simulate-webhook')
        .send({ razorpayOrderId, event: 'payment.failed', method: 'wallet' });
      expect(simFail.status).toBe(200);
      expect(simFail.body.paymentStatus).toBe('failed');

      const simCap = await request(app)
        .post('/api/v1/payments/simulate-webhook')
        .send({ razorpayOrderId, event: 'payment.captured', method: 'card' });
      expect(simCap.status).toBe(200);
      expect(simCap.body.paymentStatus).toBe('captured');
      expect(simCap.body.enquiryPaymentStatus).toBe('paid');

      // Live credentials configured -> 403 MOCK_MODE_ONLY (zero external calls)
      process.env.RAZORPAY_KEY_ID = 'rzp_live_key';
      process.env.RAZORPAY_KEY_SECRET = 'rzp_live_secret';
      process.env.RAZORPAY_WEBHOOK_SECRET = 'rzp_live_webhook';

      const blockedRes = await request(app)
        .post('/api/v1/payments/simulate-webhook')
        .send({ razorpayOrderId, event: 'payment.captured' });
      expect(blockedRes.status).toBe(403);
      expect(blockedRes.body.error.code).toBe('MOCK_MODE_ONLY');
    });
  });

  describe('Public tracking, Admin Payments, Dashboard KPIs & Diagnostics', () => {
    it('exposes paymentStatus/paidAt on enquiry track & status, admin payments + audit log, dashboard paid KPIs, and diagnostics razorpay status', async () => {
      const enq1 = await createSampleEnquiry({
        email: 'dash1@helios.test',
        productLegacyId: 1, // 109.95
        quantity: 2, // 219.90
      });
      const enq2 = await createSampleEnquiry({
        email: 'dash2@helios.test',
        productLegacyId: 9, // 64
        quantity: 1,
      });

      // Before payment order: enquiry track normalizes paymentStatus to 'unpaid'
      const trackBefore = await request(app)
        .get(`/api/v1/enquiries/track/${enq2.referenceId}`)
        .query({ email: 'dash2@helios.test' });
      expect(trackBefore.status).toBe(200);
      expect(trackBefore.body.enquiry.paymentStatus).toBe('unpaid');
      expect(trackBefore.body.enquiry.paidAt).toBeNull();

      const order1 = await request(app)
        .post('/api/v1/payments/orders')
        .send({ referenceId: enq1.referenceId, email: 'dash1@helios.test' });
      expect(order1.status).toBe(201);

      const simRes = await request(app)
        .post('/api/v1/payments/simulate-webhook')
        .send({
          razorpayOrderId: order1.body.payment.razorpayOrderId,
          event: 'payment.captured',
        });
      expect(simRes.status).toBe(200);

      // Public status & track reflect paid
      const statusRes = await request(app)
        .get(`/api/v1/payments/status/${enq1.referenceId}`)
        .query({ email: 'dash1@helios.test' });
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.enquiry.paymentStatus).toBe('paid');
      expect(statusRes.body.enquiry.paidAt).toBeTruthy();
      expect(statusRes.body.payment.status).toBe('captured');

      const trackAfter = await request(app)
        .get(`/api/v1/enquiries/track/${enq1.referenceId}`)
        .query({ email: 'dash1@helios.test' });
      expect(trackAfter.status).toBe(200);
      expect(trackAfter.body.enquiry.paymentStatus).toBe('paid');
      expect(trackAfter.body.enquiry.paidAt).toBeTruthy();

      // Anonymous admin payments rejected with 401
      const anonPayments = await request(app).get('/api/v1/admin/payments');
      expect(anonPayments.status).toBe(401);

      // Editor can view /admin/payments & /admin/payments/:id
      const editorAgent = await getStaffAgent('editor');
      const editorList = await editorAgent
        .get('/api/v1/admin/payments')
        .query({ status: 'captured', mode: 'mock', search: enq1.referenceId });
      expect(editorList.status).toBe(200);
      expect(editorList.body.payments).toHaveLength(1);
      const paymentId = editorList.body.payments[0]._id as string;

      const editorDetail = await editorAgent.get(
        `/api/v1/admin/payments/${paymentId}`
      );
      expect(editorDetail.status).toBe(200);
      expect(editorDetail.body.payment.referenceId).toBe(enq1.referenceId);
      expect(editorDetail.body.payment.webhookEvents).toHaveLength(1);
      expect(editorDetail.body.payment.webhookEvents[0].event).toBe(
        'payment.captured'
      );

      // Admin dashboard & diagnostics
      const adminAgent = await getStaffAgent('admin');
      const dashRes = await adminAgent.get('/api/v1/admin/dashboard');
      expect(dashRes.status).toBe(200);
      expect(dashRes.body.kpis.paidPaymentsCount).toBe(1);
      expect(dashRes.body.kpis.paidRevenue).toBe(219.9);

      const diagRes = await adminAgent.get('/api/v1/admin/diagnostics');
      expect(diagRes.status).toBe(200);
      expect(diagRes.body.database.collections.payments).toBe(1);
      expect(diagRes.body.razorpay).toEqual({
        mode: 'mock',
        configured: false,
        hasKeyId: false,
        hasKeySecret: false,
        hasWebhookSecret: false,
        webhookEndpoint: '/api/v1/payments/webhook',
      });
    });
  });
});
