import { z } from 'zod';

export const ENQUIRY_REQUEST_TYPES = [
  'Quotation Request',
  'Bulk Order Enquiry',
  'Technical Support',
  'Installation Consultation',
] as const;

export const createEnquirySchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(120),
    companyName: z.string().trim().max(120).optional().default(''),
    email: z.string().trim().email('Valid email address is required').max(160),
    phone: z.string().trim().max(40).optional().default(''),
    requestType: z.enum(ENQUIRY_REQUEST_TYPES),
    notes: z.string().trim().max(2000).optional().default(''),
    items: z
      .array(
        z.object({
          productId: z.union([
            z.string().trim().min(1, 'Product ID is required'),
            z.number().finite().int().positive('Product ID must be positive'),
          ]),
          quantity: z
            .number()
            .finite('Quantity must be a finite number')
            .int('Quantity must be an integer')
            .min(1, 'Quantity must be at least 1')
            .max(999, 'Quantity cannot exceed 999'),
        })
      )
      .max(100)
      .optional()
      .default([]),
  })
  .superRefine((data, ctx) => {
    if (
      (data.requestType === 'Quotation Request' ||
        data.requestType === 'Bulk Order Enquiry') &&
      data.items.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['items'],
        message:
          'At least one product item is required for quotation or bulk order requests',
      });
    }
  });

export type CreateEnquiryBody = z.infer<typeof createEnquirySchema>;

export const trackEnquiryParamsSchema = z.object({
  referenceId: z
    .string()
    .trim()
    .min(4, 'Valid reference ID is required')
    .max(40),
});

export const trackEnquiryQuerySchema = z.object({
  email: z.string().trim().email('Valid email address is required').max(160),
});
