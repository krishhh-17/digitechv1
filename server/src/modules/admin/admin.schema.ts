import { Types } from 'mongoose';
import { z } from 'zod';
import { AppError } from '../../middleware/errorHandler';
import { ENQUIRY_REQUEST_TYPES } from '../enquiries/enquiries.schema';

export function assertValidObjectId(id: string, label = 'resource'): string {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'INVALID_ID', `Invalid ${label} ID`);
  }
  return id;
}

const objectIdStringSchema = z
  .string()
  .trim()
  .refine((val) => Types.ObjectId.isValid(val), {
    message: 'Invalid ObjectId',
  });

const productImageSchema = z.object({
  url: z.string().trim().url('Image URL must be valid'),
  publicId: z.string().trim().optional().default(''),
  alt: z.string().trim().max(240).optional().default(''),
  isPrimary: z.boolean().optional().default(false),
});

export const adminListProductsQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  isActive: z.enum(['all', 'true', 'false']).optional().default('all'),
  page: z.coerce.number().finite().int().min(1).optional().default(1),
  limit: z.coerce.number().finite().int().min(1).max(100).optional().default(20),
});

export const adminCreateProductSchema = z.object({
  title: z.string().trim().min(1, 'Product title is required').max(240),
  sku: z.string().trim().max(64).optional(),
  slug: z.string().trim().max(240).optional(),
  description: z.string().trim().min(1, 'Description is required').max(5000),
  price: z.coerce
    .number()
    .finite('Price must be a finite number')
    .min(0, 'Price must be 0 or greater'),
  category: z.string().trim().min(1, 'Category is required'),
  images: z
    .array(productImageSchema)
    .max(5, 'A product can have at most 5 images')
    .optional()
    .default([]),
  stockQty: z.coerce
    .number()
    .finite('Stock quantity must be a finite number')
    .int('Stock quantity must be an integer')
    .min(0, 'Stock quantity must be 0 or greater')
    .optional()
    .default(0),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  specs: z.record(z.string(), z.string()).optional().default({}),
  rating: z
    .object({
      rate: z.coerce.number().finite().min(0).max(5).default(0),
      count: z.coerce.number().finite().int().min(0).default(0),
    })
    .optional(),
});

export const adminUpdateProductSchema = adminCreateProductSchema.partial();

const categoryThumbnailSchema = z
  .object({
    url: z.string().trim().url('Thumbnail URL must be valid'),
    publicId: z.string().trim().optional().default(''),
  })
  .nullable()
  .optional();

export const adminCreateCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(120),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(1000).optional().default(''),
  thumbnail: categoryThumbnailSchema,
  sortOrder: z.coerce.number().finite().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const adminUpdateCategorySchema = adminCreateCategorySchema.partial();

export const ENQUIRY_STATUSES = [
  'new',
  'reviewing',
  'quoted',
  'won',
  'closed',
] as const;

export const adminListEnquiriesQuerySchema = z.object({
  status: z.enum(['all', ...ENQUIRY_STATUSES]).optional().default('all'),
  requestType: z
    .enum(['all', ...ENQUIRY_REQUEST_TYPES])
    .optional()
    .default('all'),
  search: z.string().trim().optional(),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
  page: z.coerce.number().finite().int().min(1).optional().default(1),
  limit: z.coerce.number().finite().int().min(1).max(100).optional().default(20),
});

export const adminExportEnquiriesQuerySchema = adminListEnquiriesQuerySchema.omit({
  page: true,
  limit: true,
});

export const adminUpdateEnquirySchema = z.object({
  status: z.enum(ENQUIRY_STATUSES).optional(),
  quotedAmount: z.coerce
    .number()
    .finite('Quoted amount must be a finite number')
    .min(0, 'Quoted amount must be 0 or greater')
    .nullable()
    .optional(),
  assignedTo: objectIdStringSchema.nullable().optional(),
  internalNote: z.string().trim().max(2000).optional(),
});

export type AdminListProductsQuery = z.infer<typeof adminListProductsQuerySchema>;
export type AdminCreateProductBody = z.infer<typeof adminCreateProductSchema>;
export type AdminUpdateProductBody = z.infer<typeof adminUpdateProductSchema>;
export type AdminCreateCategoryBody = z.infer<typeof adminCreateCategorySchema>;
export type AdminUpdateCategoryBody = z.infer<typeof adminUpdateCategorySchema>;
export type AdminListEnquiriesQuery = z.infer<typeof adminListEnquiriesQuerySchema>;
export type AdminExportEnquiriesQuery = z.infer<
  typeof adminExportEnquiriesQuerySchema
>;
export type AdminUpdateEnquiryBody = z.infer<typeof adminUpdateEnquirySchema>;

export const USER_ROLES = ['admin', 'editor'] as const;

export const adminCreateUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Valid email address is required').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
  role: z.enum(USER_ROLES).optional().default('editor'),
  isActive: z.boolean().optional().default(true),
});

export const adminUpdateUserSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120).optional(),
  role: z.enum(USER_ROLES).optional(),
  isActive: z.boolean().optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .optional(),
});

export type AdminCreateUserBody = z.infer<typeof adminCreateUserSchema>;
export type AdminUpdateUserBody = z.infer<typeof adminUpdateUserSchema>;

export const PAYMENT_STATUSES = [
  'created',
  'authorized',
  'captured',
  'failed',
  'refunded',
] as const;

export const PAYMENT_MODES = ['mock', 'live'] as const;

export const adminListPaymentsQuerySchema = z.object({
  status: z.enum(['all', ...PAYMENT_STATUSES]).optional().default('all'),
  mode: z.enum(['all', ...PAYMENT_MODES]).optional().default('all'),
  search: z.string().trim().optional(),
  page: z.coerce.number().finite().int().min(1).optional().default(1),
  limit: z.coerce.number().finite().int().min(1).max(100).optional().default(20),
});

export type AdminListPaymentsQuery = z.infer<typeof adminListPaymentsQuerySchema>;
