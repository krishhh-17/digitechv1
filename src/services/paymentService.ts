import { apiRequest } from './apiClient';
import type {
  CreatePaymentOrderResponse,
  PaymentConfigResponse,
  PaymentCurrency,
  PaymentMode,
  PaymentStatusResponse,
  SimulateWebhookResponse,
} from '../types/store';

const RAZORPAY_CHECKOUT_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

export interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  handler: (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

export interface RazorpayCheckoutInstance {
  open: () => void;
  on?: (
    event: 'payment.failed',
    handler: (response: {
      error?: {
        code?: string;
        description?: string;
        reason?: string;
      };
    }) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckoutInstance;
  }
}

let razorpayScriptPromise: Promise<void> | null = null;

export function formatPaymentCurrency(
  amount: number,
  currency: PaymentCurrency | string = 'USD'
): string {
  const safeCurrency = currency && /^[A-Z]{3}$/.test(currency) ? currency : 'USD';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: safeCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${safeCurrency} ${amount.toFixed(2)}`;
  }
}

export async function getPaymentConfig(): Promise<PaymentConfigResponse> {
  return apiRequest<PaymentConfigResponse>('/payments/config');
}

export async function createPaymentOrder(
  referenceId: string,
  email: string
): Promise<CreatePaymentOrderResponse> {
  return apiRequest<CreatePaymentOrderResponse>('/payments/orders', {
    method: 'POST',
    body: JSON.stringify({
      referenceId: referenceId.trim(),
      email: email.trim(),
    }),
  });
}

export async function getPaymentStatus(
  referenceId: string,
  email: string
): Promise<PaymentStatusResponse> {
  return apiRequest<PaymentStatusResponse>(
    `/payments/status/${encodeURIComponent(referenceId.trim())}?email=${encodeURIComponent(email.trim())}`
  );
}

export async function simulateMockWebhook(
  razorpayOrderId: string,
  event: 'payment.captured' | 'payment.failed',
  method = 'card'
): Promise<SimulateWebhookResponse> {
  return apiRequest<SimulateWebhookResponse>('/payments/simulate-webhook', {
    method: 'POST',
    body: JSON.stringify({
      razorpayOrderId,
      event,
      method,
    }),
  });
}

export function loadRazorpayCheckoutScript(
  mode: PaymentMode = 'live'
): Promise<void> {
  if (mode !== 'live') {
    return Promise.reject(
      new Error('Razorpay checkout script can only be loaded in live mode.')
    );
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(
      new Error('Razorpay checkout requires a browser environment.')
    );
  }

  if (window.Razorpay) {
    return Promise.resolve();
  }

  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_CHECKOUT_SCRIPT_URL}"]`
    );

    if (existing) {
      if (window.Razorpay) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          razorpayScriptPromise = null;
          reject(new Error('Could not load Razorpay checkout script.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_CHECKOUT_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) {
        resolve();
      } else {
        razorpayScriptPromise = null;
        reject(new Error('Razorpay checkout loaded without window.Razorpay.'));
      }
    };
    script.onerror = () => {
      razorpayScriptPromise = null;
      script.remove();
      reject(new Error('Could not load Razorpay checkout script.'));
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}
