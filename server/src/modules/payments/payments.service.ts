import crypto from 'node:crypto';
import {
  createRazorpayOrder,
  getRazorpayConfig,
  getRazorpayMode,
  getWebhookSecret,
} from '../../config/razorpay';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import { Enquiry } from '../../models/Enquiry';
import { Payment, type PaymentDocument } from '../../models/Payment';
import { WebhookEvent } from '../../models/WebhookEvent';
import { recordCrmPaymentEvent } from '../crm/crm.service';
import type {
  CreatePaymentOrderBody,
  SimulateWebhookBody,
} from './payments.schema';

interface RazorpayEntityShape {
  id?: unknown;
  order_id?: unknown;
  payment_id?: unknown;
  amount?: unknown;
  amount_paid?: unknown;
  currency?: unknown;
  method?: unknown;
  status?: unknown;
  error_code?: unknown;
  error_description?: unknown;
}

interface RazorpayWebhookPayload {
  event?: unknown;
  payload?: {
    payment?: { entity?: RazorpayEntityShape };
    order?: { entity?: RazorpayEntityShape };
    refund?: { entity?: RazorpayEntityShape };
  };
}

function asOptionalString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function asOptionalNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  return undefined;
}

export function toPaymentSummaryDto(doc: PaymentDocument) {
  return {
    _id: String(doc._id),
    referenceId: doc.referenceId,
    razorpayOrderId: doc.razorpayOrderId,
    razorpayPaymentId: doc.razorpayPaymentId ?? null,
    amount: doc.amount,
    amountPaise: doc.amountPaise,
    currency: doc.currency,
    mode: doc.mode,
    status: doc.status,
    method: doc.method ?? null,
    failureCode: doc.failureCode ?? null,
    failureDescription: doc.failureDescription ?? null,
    refundId: doc.refundId ?? null,
    refundedAmountPaise: doc.refundedAmountPaise ?? 0,
    paidAt: doc.paidAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function getPublicPaymentConfig() {
  const cfg = getRazorpayConfig();
  return {
    mode: cfg.mode,
    keyId: cfg.keyId,
    currency: cfg.currency,
    webhookEndpoint: cfg.webhookEndpoint,
  };
}

export async function createPaymentOrder(body: CreatePaymentOrderBody) {
  const normalizedRef = body.referenceId.trim().toUpperCase();
  const normalizedEmail = body.email.trim().toLowerCase();

  const enquiry = await Enquiry.findOne({
    referenceId: normalizedRef,
    email: normalizedEmail,
  });

  if (!enquiry) {
    throw new AppError(
      404,
      'ENQUIRY_NOT_FOUND',
      'No enquiry matched that reference ID and email'
    );
  }

  if (enquiry.status === 'closed') {
    throw new AppError(
      409,
      'ENQUIRY_CLOSED',
      'Closed enquiries cannot accept online payments'
    );
  }

  if ((enquiry.paymentStatus ?? 'unpaid') === 'paid') {
    throw new AppError(
      409,
      'ENQUIRY_ALREADY_PAID',
      'This enquiry has already been paid'
    );
  }

  const authorizedPaymentExists = await Payment.exists({
    enquiryId: enquiry._id,
    status: 'authorized',
  });
  if (authorizedPaymentExists) {
    throw new AppError(
      409,
      'PAYMENT_ALREADY_AUTHORIZED',
      'A payment for this enquiry is already authorized and awaiting capture'
    );
  }

  const payableAmount = enquiry.quotedAmount ?? enquiry.totalAmount;
  const amountPaise = Math.round(payableAmount * 100);
  if (
    !Number.isFinite(payableAmount) ||
    payableAmount <= 0 ||
    amountPaise < 100
  ) {
    throw new AppError(
      400,
      'INVALID_PAYMENT_AMOUNT',
      'Payable amount must be greater than zero and at least 1.00'
    );
  }

  const normalizedAmount = amountPaise / 100;
  const cfg = getRazorpayConfig();
  const currency = cfg.currency;
  const mode = cfg.mode;

  const existingOrder = await Payment.findOne({
    enquiryId: enquiry._id,
    amountPaise,
    currency,
    mode,
    status: 'created',
  }).sort({ createdAt: -1 });

  if (existingOrder) {
    const currentEnquiryPaymentStatus = enquiry.paymentStatus ?? 'unpaid';
    const needsEnquirySync =
      currentEnquiryPaymentStatus === 'unpaid' ||
      currentEnquiryPaymentStatus === 'failed' ||
      String(enquiry.latestPaymentId ?? '') !== String(existingOrder._id);

    if (needsEnquirySync) {
      await Enquiry.updateOne(
        { _id: enquiry._id },
        {
          $set: {
            paymentStatus:
              currentEnquiryPaymentStatus === 'unpaid' ||
              currentEnquiryPaymentStatus === 'failed'
                ? 'pending'
                : currentEnquiryPaymentStatus,
            latestPaymentId: existingOrder._id,
          },
        }
      );
    }

    return {
      created: false,
      mode,
      keyId: cfg.keyId,
      payment: toPaymentSummaryDto(existingOrder),
    };
  }

  const razorpayOrder = await createRazorpayOrder({
    amountPaise,
    currency,
    receipt: enquiry.referenceId,
    notes: {
      referenceId: enquiry.referenceId,
      enquiryId: String(enquiry._id),
    },
  });

  // Mark any superseded 'created' orders for this enquiry with a different amount as failed
  await Payment.updateMany(
    {
      enquiryId: enquiry._id,
      status: 'created',
      amountPaise: { $ne: amountPaise },
    },
    {
      $set: {
        status: 'failed',
        failureCode: 'AMOUNT_SUPERSEDED',
        failureDescription: 'Superseded by a newer payment order with updated amount',
      },
    }
  );

  const createdPayment = await Payment.create({
    enquiryId: enquiry._id,
    referenceId: enquiry.referenceId,
    customerEmail: enquiry.email,
    customerName: enquiry.fullName,
    amount: normalizedAmount,
    amountPaise,
    currency,
    mode: razorpayOrder.mode,
    status: 'created',
    razorpayOrderId: razorpayOrder.razorpayOrderId,
    refundedAmountPaise: 0,
    refunds: [],
    webhookEvents: [],
  });

  const currentStatus = enquiry.paymentStatus ?? 'unpaid';
  const nextStatus =
    currentStatus === 'unpaid' || currentStatus === 'failed'
      ? 'pending'
      : currentStatus;

  await Enquiry.updateOne(
    { _id: enquiry._id },
    {
      $set: {
        paymentStatus: nextStatus,
        latestPaymentId: createdPayment._id,
      },
    }
  );

  return {
    created: true,
    mode: razorpayOrder.mode,
    keyId: cfg.keyId,
    payment: toPaymentSummaryDto(createdPayment),
  };
}

export async function getPaymentStatus(referenceId: string, email: string) {
  const enquiry = await Enquiry.findOne({
    referenceId: referenceId.trim().toUpperCase(),
    email: email.trim().toLowerCase(),
  })
    .select(
      'referenceId status paymentStatus totalAmount quotedAmount paidAt latestPaymentId'
    )
    .lean();

  if (!enquiry) {
    throw new AppError(
      404,
      'ENQUIRY_NOT_FOUND',
      'No enquiry matched that reference ID and email'
    );
  }

  let paymentDoc: PaymentDocument | null = null;
  if (enquiry.latestPaymentId) {
    paymentDoc = await Payment.findById(enquiry.latestPaymentId).lean();
  }
  if (!paymentDoc) {
    paymentDoc = await Payment.findOne({ enquiryId: enquiry._id })
      .sort({ createdAt: -1 })
      .lean();
  }

  return {
    enquiry: {
      referenceId: enquiry.referenceId,
      status: enquiry.status,
      paymentStatus: enquiry.paymentStatus ?? 'unpaid',
      totalAmount: enquiry.totalAmount,
      quotedAmount: enquiry.quotedAmount ?? null,
      paidAt: enquiry.paidAt ?? null,
    },
    payment: paymentDoc ? toPaymentSummaryDto(paymentDoc) : null,
  };
}

function verifyWebhookSignature(rawBody: Buffer, signature?: string): void {
  const trimmedSignature = signature?.trim();
  if (!trimmedSignature) {
    throw new AppError(
      400,
      'WEBHOOK_SIGNATURE_MISSING',
      'Missing X-Razorpay-Signature header'
    );
  }

  const secret = getWebhookSecret();
  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  const normalizedReceived = trimmedSignature.toLowerCase();
  if (
    !/^[0-9a-f]+$/.test(normalizedReceived) ||
    normalizedReceived.length !== expectedHex.length
  ) {
    throw new AppError(
      401,
      'INVALID_WEBHOOK_SIGNATURE',
      'Invalid webhook signature'
    );
  }

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const receivedBuf = Buffer.from(normalizedReceived, 'hex');
  if (
    expectedBuf.length !== receivedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, receivedBuf)
  ) {
    throw new AppError(
      401,
      'INVALID_WEBHOOK_SIGNATURE',
      'Invalid webhook signature'
    );
  }
}

export interface ProcessWebhookInput {
  rawBody: Buffer;
  signature?: string;
  eventIdHeader?: string;
}

const SUPPORTED_WEBHOOK_EVENTS = new Set([
  'payment.authorized',
  'payment.captured',
  'payment.failed',
  'order.paid',
  'refund.created',
  'refund.processed',
]);

export async function verifyAndProcessWebhook(input: ProcessWebhookInput) {
  verifyWebhookSignature(input.rawBody, input.signature);

  let payload: RazorpayWebhookPayload;
  try {
    payload = JSON.parse(
      input.rawBody.toString('utf8')
    ) as RazorpayWebhookPayload;
  } catch {
    throw new AppError(
      400,
      'INVALID_WEBHOOK_PAYLOAD',
      'Webhook payload must be valid JSON'
    );
  }

  if (
    !payload ||
    typeof payload !== 'object' ||
    typeof payload.event !== 'string' ||
    !payload.event.trim()
  ) {
    throw new AppError(
      400,
      'INVALID_WEBHOOK_PAYLOAD',
      'Webhook payload must include a valid event name'
    );
  }

  const event = payload.event.trim();
  const payloadHash = crypto
    .createHash('sha256')
    .update(input.rawBody)
    .digest('hex');
  const eventId = input.eventIdHeader?.trim() || undefined;
  const eventKey = eventId || payloadHash;

  let claimedEventDoc;
  try {
    claimedEventDoc = await WebhookEvent.create({
      eventKey,
      event,
      status: 'processing',
      receivedAt: new Date(),
    });
  } catch (err) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return { received: true, duplicate: true, event };
    }
    throw err;
  }

  try {
    if (!SUPPORTED_WEBHOOK_EVENTS.has(event)) {
      await WebhookEvent.updateOne(
        { _id: claimedEventDoc._id },
        { $set: { status: 'ignored' } }
      );
      return { received: true, ignored: true, event };
    }

    const paymentEntity = payload.payload?.payment?.entity;
    const orderEntity = payload.payload?.order?.entity;
    const refundEntity = payload.payload?.refund?.entity;

    let razorpayOrderId: string | undefined;
    let razorpayPaymentId: string | undefined;
    let entityAmount: number | undefined;
    let entityCurrency: string | undefined;
    let method: string | undefined;
    let errorCode: string | undefined;
    let errorDescription: string | undefined;
    let refundId: string | undefined;

    if (
      event === 'payment.authorized' ||
      event === 'payment.captured' ||
      event === 'payment.failed'
    ) {
      razorpayOrderId = asOptionalString(paymentEntity?.order_id);
      razorpayPaymentId = asOptionalString(paymentEntity?.id);
      entityAmount = asOptionalNumber(paymentEntity?.amount);
      entityCurrency = asOptionalString(paymentEntity?.currency)?.toUpperCase();
      method = asOptionalString(paymentEntity?.method);
      errorCode = asOptionalString(paymentEntity?.error_code);
      errorDescription = asOptionalString(paymentEntity?.error_description);
    } else if (event === 'order.paid') {
      razorpayOrderId =
        asOptionalString(orderEntity?.id) ??
        asOptionalString(paymentEntity?.order_id);
      razorpayPaymentId = asOptionalString(paymentEntity?.id);
      entityAmount =
        asOptionalNumber(orderEntity?.amount_paid) ??
        asOptionalNumber(orderEntity?.amount) ??
        asOptionalNumber(paymentEntity?.amount);
      entityCurrency = (
        asOptionalString(orderEntity?.currency) ??
        asOptionalString(paymentEntity?.currency)
      )?.toUpperCase();
      method = asOptionalString(paymentEntity?.method);
    } else if (event === 'refund.created' || event === 'refund.processed') {
      refundId = asOptionalString(refundEntity?.id);
      razorpayOrderId =
        asOptionalString(refundEntity?.order_id) ??
        asOptionalString(paymentEntity?.order_id);
      razorpayPaymentId =
        asOptionalString(refundEntity?.payment_id) ??
        asOptionalString(paymentEntity?.id);
      entityAmount = asOptionalNumber(refundEntity?.amount);
      entityCurrency = asOptionalString(refundEntity?.currency)?.toUpperCase();
    }

    let payment = razorpayOrderId
      ? await Payment.findOne({ razorpayOrderId })
      : null;
    if (!payment && razorpayPaymentId) {
      payment = await Payment.findOne({ razorpayPaymentId });
    }

    if (!payment) {
      await WebhookEvent.updateOne(
        { _id: claimedEventDoc._id },
        {
          $set: {
            status: 'ignored',
            ...(razorpayOrderId ? { razorpayOrderId } : {}),
            ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
          },
        }
      );
      return { received: true, ignored: true, event };
    }

    if (event === 'payment.captured' || event === 'order.paid') {
      if (entityCurrency && entityCurrency !== payment.currency) {
        throw new AppError(
          400,
          'INVALID_WEBHOOK_AMOUNT',
          `Webhook currency "${entityCurrency}" does not match order currency "${payment.currency}"`
        );
      }
      if (entityAmount !== undefined && entityAmount < payment.amountPaise) {
        throw new AppError(
          400,
          'INVALID_WEBHOOK_AMOUNT',
          `Webhook amount (${entityAmount}) is less than order amount (${payment.amountPaise})`
        );
      }
    }

    const now = new Date();
    const enquiry = await Enquiry.findById(payment.enquiryId);

    if (event === 'payment.authorized') {
      if (payment.status !== 'captured' && payment.status !== 'refunded') {
        payment.status = 'authorized';
      }
      if (razorpayPaymentId) {
        payment.razorpayPaymentId = razorpayPaymentId;
      }
      if (method) {
        payment.method = method;
      }
      if (enquiry) {
        if (
          enquiry.paymentStatus !== 'paid' &&
          enquiry.paymentStatus !== 'refunded'
        ) {
          enquiry.paymentStatus = 'pending';
        }
        enquiry.latestPaymentId = payment._id;
      }
    } else if (event === 'payment.captured' || event === 'order.paid') {
      if (payment.status !== 'refunded') {
        payment.status = 'captured';
        if (!payment.paidAt) {
          payment.paidAt = now;
        }
      }
      if (razorpayPaymentId) {
        payment.razorpayPaymentId = razorpayPaymentId;
      }
      if (method) {
        payment.method = method;
      }
      payment.failureCode = undefined;
      payment.failureDescription = undefined;

      if (enquiry) {
        if (enquiry.paymentStatus !== 'refunded') {
          enquiry.paymentStatus = 'paid';
          if (!enquiry.paidAt) {
            enquiry.paidAt = now;
          }
        }
        enquiry.latestPaymentId = payment._id;
        if (
          enquiry.status === 'new' ||
          enquiry.status === 'reviewing' ||
          enquiry.status === 'quoted'
        ) {
          enquiry.status = 'won';
        }
      }
    } else if (event === 'payment.failed') {
      if (payment.status !== 'captured' && payment.status !== 'refunded') {
        payment.status = 'failed';
      }
      if (razorpayPaymentId) {
        payment.razorpayPaymentId = razorpayPaymentId;
      }
      if (method) {
        payment.method = method;
      }
      if (errorCode) {
        payment.failureCode = errorCode;
      }
      if (errorDescription) {
        payment.failureDescription = errorDescription;
      }
      if (enquiry) {
        if (
          enquiry.paymentStatus !== 'paid' &&
          enquiry.paymentStatus !== 'refunded'
        ) {
          enquiry.paymentStatus = 'failed';
        }
        enquiry.latestPaymentId = payment._id;
      }
    } else if (event === 'refund.created' || event === 'refund.processed') {
      const incomingRefundPaise = entityAmount ?? payment.amountPaise;

      if (refundId) {
        payment.refunds = payment.refunds ?? [];
        const existingRefund = payment.refunds.find(
          (entry) => entry.refundId === refundId
        );
        if (existingRefund) {
          existingRefund.amountPaise = Math.max(
            existingRefund.amountPaise,
            incomingRefundPaise
          );
          existingRefund.status = event;
          existingRefund.updatedAt = now;
        } else {
          payment.refunds.push({
            refundId,
            amountPaise: incomingRefundPaise,
            status: event,
            updatedAt: now,
          });
        }
        payment.refundId = refundId;
        payment.refundedAmountPaise = payment.refunds.reduce(
          (sum, entry) => sum + entry.amountPaise,
          0
        );
      } else {
        const previousRefundPaise = payment.refundedAmountPaise ?? 0;
        if (event === 'refund.processed' && previousRefundPaise > 0) {
          payment.refundedAmountPaise = Math.max(
            previousRefundPaise,
            incomingRefundPaise
          );
        } else {
          payment.refundedAmountPaise = previousRefundPaise + incomingRefundPaise;
        }
      }

      if (payment.refundedAmountPaise >= payment.amountPaise) {
        payment.status = 'refunded';
        if (enquiry) {
          enquiry.paymentStatus = 'refunded';
          enquiry.latestPaymentId = payment._id;
        }
      } else if (enquiry) {
        enquiry.latestPaymentId = payment._id;
      }
    }

    const alreadyAudited = payment.webhookEvents.some((entry) =>
      eventId ? entry.eventId === eventId : entry.payloadHash === payloadHash
    );
    if (!alreadyAudited) {
      payment.webhookEvents.push({
        ...(eventId ? { eventId } : {}),
        event,
        ...(razorpayPaymentId ? { paymentId: razorpayPaymentId } : {}),
        status: payment.status,
        receivedAt: now,
        payloadHash,
      });
    }
    payment.lastWebhookEvent = event;
    payment.lastWebhookAt = now;

    await payment.save();
    if (enquiry) {
      await enquiry.save();
      if (event === 'payment.captured' || event === 'order.paid') {
        await recordCrmPaymentEvent(
          enquiry.email,
          enquiry._id,
          `Payment captured: ${enquiry.referenceId}`,
          `Received ${payment.currency} ${payment.amount.toFixed(2)} (${payment.mode} mode) via ${event}.`
        ).catch((crmErr) => {
          console.warn('[CRM] Failed to record payment event:', crmErr);
        });
      }
    }

    await WebhookEvent.updateOne(
      { _id: claimedEventDoc._id },
      {
        $set: {
          status: 'processed',
          razorpayOrderId: razorpayOrderId ?? payment.razorpayOrderId,
          ...(razorpayPaymentId || payment.razorpayPaymentId
            ? {
                razorpayPaymentId:
                  razorpayPaymentId ?? payment.razorpayPaymentId,
              }
            : {}),
        },
      }
    );

    return {
      received: true,
      event,
      paymentStatus: payment.status,
      enquiryPaymentStatus: enquiry?.paymentStatus ?? null,
    };
  } catch (err) {
    await WebhookEvent.deleteOne({ _id: claimedEventDoc._id }).catch(
      () => undefined
    );
    throw err;
  }
}

export async function simulateMockWebhook(body: SimulateWebhookBody) {
  const mode = getRazorpayMode();
  const activeNodeEnv = process.env.NODE_ENV ?? env.NODE_ENV;
  if (mode === 'live' || activeNodeEnv === 'production') {
    throw new AppError(
      403,
      'MOCK_MODE_ONLY',
      'Webhook simulation is only available in non-production mock mode'
    );
  }

  const payment = await Payment.findOne({
    razorpayOrderId: body.razorpayOrderId.trim(),
  }).lean();

  if (!payment) {
    throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment order not found');
  }

  const mockPaymentId =
    payment.razorpayPaymentId ||
    `pay_mock_${crypto.randomBytes(8).toString('hex')}`;
  const method = body.method?.trim() || 'card';

  const webhookPayload = {
    entity: 'event',
    account_id: 'acc_mock_digitech',
    event: body.event,
    contains: ['payment'],
    payload: {
      payment: {
        entity: {
          id: mockPaymentId,
          entity: 'payment',
          amount: payment.amountPaise,
          currency: payment.currency,
          status: body.event === 'payment.captured' ? 'captured' : 'failed',
          order_id: payment.razorpayOrderId,
          method,
          ...(body.event === 'payment.failed'
            ? {
                error_code: 'BAD_REQUEST_ERROR',
                error_description: 'Simulated mock payment failure',
              }
            : {}),
        },
      },
    },
    created_at: Math.floor(Date.now() / 1000),
  };

  const rawBody = Buffer.from(JSON.stringify(webhookPayload), 'utf8');
  const secret = getWebhookSecret();
  const signature = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');
  const eventId = `evt_mock_${crypto.randomBytes(8).toString('hex')}`;

  return verifyAndProcessWebhook({
    rawBody,
    signature,
    eventIdHeader: eventId,
  });
}
