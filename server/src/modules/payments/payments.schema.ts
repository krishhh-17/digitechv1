import { z } from 'zod';

export const createPaymentOrderSchema = z.object({
  referenceId: z
    .string()
    .trim()
    .min(4, 'Valid reference ID is required')
    .max(40),
  email: z.string().trim().email('Valid email address is required').max(160),
});

export type CreatePaymentOrderBody = z.infer<typeof createPaymentOrderSchema>;

export const paymentStatusParamsSchema = z.object({
  referenceId: z
    .string()
    .trim()
    .min(4, 'Valid reference ID is required')
    .max(40),
});

export const paymentStatusQuerySchema = z.object({
  email: z.string().trim().email('Valid email address is required').max(160),
});

export const simulateWebhookSchema = z.object({
  razorpayOrderId: z
    .string()
    .trim()
    .min(4, 'Valid razorpayOrderId is required')
    .max(120),
  event: z.enum(['payment.captured', 'payment.failed']),
  method: z.string().trim().max(40).optional(),
});

export type SimulateWebhookBody = z.infer<typeof simulateWebhookSchema>;
