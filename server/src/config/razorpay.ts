import crypto from 'node:crypto';
import { AppError } from '../middleware/errorHandler';
import { env, isPlaceholderOrEmpty, type EnvConfig } from './env';

export type RazorpayMode = 'mock' | 'live';
export type RazorpayCurrency = 'USD' | 'INR';

export const MOCK_RAZORPAY_KEY_ID = 'rzp_test_mock_key';
export const MOCK_RAZORPAY_WEBHOOK_SECRET = 'digitech-mock-webhook-secret';
export const RAZORPAY_WEBHOOK_ENDPOINT = '/api/v1/payments/webhook';
const RAZORPAY_ORDERS_API_URL = 'https://api.razorpay.com/v1/orders';

export type RazorpayConfigInput = Partial<
  Pick<
    EnvConfig,
    | 'NODE_ENV'
    | 'RAZORPAY_KEY_ID'
    | 'RAZORPAY_KEY_SECRET'
    | 'RAZORPAY_WEBHOOK_SECRET'
    | 'RAZORPAY_CURRENCY'
  >
>;

function resolveActiveConfig(config?: RazorpayConfigInput) {
  if (config !== undefined) {
    return {
      NODE_ENV: config.NODE_ENV ?? env.NODE_ENV,
      RAZORPAY_KEY_ID: config.RAZORPAY_KEY_ID?.trim() || undefined,
      RAZORPAY_KEY_SECRET: config.RAZORPAY_KEY_SECRET?.trim() || undefined,
      RAZORPAY_WEBHOOK_SECRET:
        config.RAZORPAY_WEBHOOK_SECRET?.trim() || undefined,
      RAZORPAY_CURRENCY: config.RAZORPAY_CURRENCY ?? env.RAZORPAY_CURRENCY,
    };
  }

  const rawCurrency = process.env.RAZORPAY_CURRENCY?.trim().toUpperCase();
  const currency: RazorpayCurrency =
    rawCurrency === 'INR'
      ? 'INR'
      : rawCurrency === 'USD'
        ? 'USD'
        : env.RAZORPAY_CURRENCY;

  const rawNodeEnv = process.env.NODE_ENV?.trim();
  const nodeEnv: EnvConfig['NODE_ENV'] =
    rawNodeEnv === 'production' ||
    rawNodeEnv === 'test' ||
    rawNodeEnv === 'development'
      ? rawNodeEnv
      : env.NODE_ENV;

  return {
    NODE_ENV: nodeEnv,
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID?.trim() || undefined,
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET?.trim() || undefined,
    RAZORPAY_WEBHOOK_SECRET:
      process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || undefined,
    RAZORPAY_CURRENCY: currency,
  };
}

export function isRazorpayLiveConfigured(
  config?: RazorpayConfigInput
): boolean {
  const active = resolveActiveConfig(config);
  return (
    !isPlaceholderOrEmpty(active.RAZORPAY_KEY_ID) &&
    !isPlaceholderOrEmpty(active.RAZORPAY_KEY_SECRET) &&
    !isPlaceholderOrEmpty(active.RAZORPAY_WEBHOOK_SECRET)
  );
}

export function getRazorpayMode(config?: RazorpayConfigInput): RazorpayMode {
  return isRazorpayLiveConfigured(config) ? 'live' : 'mock';
}

export function getWebhookSecret(config?: RazorpayConfigInput): string {
  const active = resolveActiveConfig(config);
  if (!isPlaceholderOrEmpty(active.RAZORPAY_WEBHOOK_SECRET)) {
    return active.RAZORPAY_WEBHOOK_SECRET!.trim();
  }

  if (active.NODE_ENV === 'production') {
    throw new AppError(
      503,
      'RAZORPAY_WEBHOOK_NOT_CONFIGURED',
      'Razorpay webhook secret is not configured'
    );
  }

  return MOCK_RAZORPAY_WEBHOOK_SECRET;
}

export interface PublicRazorpayConfig {
  mode: RazorpayMode;
  configured: boolean;
  keyId: string;
  currency: RazorpayCurrency;
  webhookEndpoint: string;
  hasKeyId: boolean;
  hasKeySecret: boolean;
  hasWebhookSecret: boolean;
}

export function getRazorpayConfig(
  config?: RazorpayConfigInput
): PublicRazorpayConfig {
  const active = resolveActiveConfig(config);
  const hasKeyId = !isPlaceholderOrEmpty(active.RAZORPAY_KEY_ID);
  const hasKeySecret = !isPlaceholderOrEmpty(active.RAZORPAY_KEY_SECRET);
  const hasWebhookSecret = !isPlaceholderOrEmpty(
    active.RAZORPAY_WEBHOOK_SECRET
  );
  const configured = hasKeyId && hasKeySecret && hasWebhookSecret;
  const mode: RazorpayMode = configured ? 'live' : 'mock';

  return {
    mode,
    configured,
    keyId: mode === 'live' ? active.RAZORPAY_KEY_ID! : MOCK_RAZORPAY_KEY_ID,
    currency: active.RAZORPAY_CURRENCY,
    webhookEndpoint: RAZORPAY_WEBHOOK_ENDPOINT,
    hasKeyId,
    hasKeySecret,
    hasWebhookSecret,
  };
}

export interface CreateRazorpayOrderParams {
  amountPaise: number;
  currency: RazorpayCurrency;
  receipt: string;
  notes?: Record<string, string>;
}

export interface CreateRazorpayOrderResult {
  razorpayOrderId: string;
  mode: RazorpayMode;
}

export async function createRazorpayOrder(
  params: CreateRazorpayOrderParams,
  config?: RazorpayConfigInput
): Promise<CreateRazorpayOrderResult> {
  const active = resolveActiveConfig(config);
  const mode = getRazorpayMode(active);

  if (mode === 'mock') {
    return {
      razorpayOrderId: `order_mock_${crypto.randomBytes(8).toString('hex')}`,
      mode: 'mock',
    };
  }

  const keyId = active.RAZORPAY_KEY_ID!;
  const keySecret = active.RAZORPAY_KEY_SECRET!;
  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;

  let response: globalThis.Response;
  try {
    response = await fetch(RAZORPAY_ORDERS_API_URL, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: params.amountPaise,
        currency: params.currency,
        receipt: params.receipt,
        notes: params.notes ?? {},
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    throw new AppError(
      502,
      'RAZORPAY_API_ERROR',
      err instanceof Error
        ? `Failed to reach Razorpay API: ${err.message}`
        : 'Failed to reach Razorpay API'
    );
  }

  if (!response.ok) {
    let detail = `Razorpay API returned HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as {
        error?: { description?: string; code?: string };
      };
      if (errBody?.error?.description) {
        detail = errBody.error.description;
      }
    } catch {
      // Ignore non-JSON error body
    }
    throw new AppError(502, 'RAZORPAY_API_ERROR', detail);
  }

  let data: { id?: unknown };
  try {
    data = (await response.json()) as { id?: unknown };
  } catch {
    throw new AppError(
      502,
      'RAZORPAY_API_ERROR',
      'Invalid JSON response from Razorpay API'
    );
  }

  if (typeof data.id !== 'string' || !data.id.trim()) {
    throw new AppError(
      502,
      'RAZORPAY_API_ERROR',
      'Razorpay API did not return a valid order ID'
    );
  }

  return {
    razorpayOrderId: data.id.trim(),
    mode: 'live',
  };
}
