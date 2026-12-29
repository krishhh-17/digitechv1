import { z } from 'zod';

const customerStatusEnum = z.enum(['lead', 'active', 'inactive']);
const customerSourceEnum = z.enum(['enquiry', 'manual', 'import']);
const dealStageEnum = z.enum([
  'lead',
  'qualified',
  'proposal',
  'negotiation',
  'won',
  'lost',
]);
const activityTypeEnum = z.enum([
  'note',
  'call',
  'email',
  'meeting',
  'status_change',
  'task',
]);

export const listCustomersQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['all', 'lead', 'active', 'inactive']).default('all'),
  ownerId: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createCustomerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  phone: z.string().trim().max(40).optional().default(''),
  companyName: z.string().trim().max(120).optional().default(''),
  source: customerSourceEnum.optional().default('manual'),
  status: customerStatusEnum.optional().default('lead'),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  ownerId: z.string().trim().nullable().optional(),
  notes: z.string().trim().max(2000).optional().default(''),
});

export const updateCustomerSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    email: z.string().trim().toLowerCase().email().optional(),
    phone: z.string().trim().max(40).optional(),
    companyName: z.string().trim().max(120).optional(),
    status: customerStatusEnum.optional(),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    ownerId: z.string().trim().nullable().optional(),
    notes: z.string().trim().max(2000).optional(),
    lastContactedAt: z.string().trim().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const listDealsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  stage: z
    .enum(['all', 'lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost'])
    .default('all'),
  customerId: z.string().trim().optional(),
  ownerId: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const createDealSchema = z.object({
  title: z.string().trim().min(1, 'Deal title is required').max(160),
  customerId: z.string().trim().min(1, 'Customer is required'),
  enquiryId: z.string().trim().nullable().optional(),
  stage: dealStageEnum.optional().default('lead'),
  value: z.coerce.number().min(0).max(100_000_000).default(0),
  currency: z.string().trim().min(3).max(6).optional().default('USD'),
  probability: z.coerce.number().int().min(0).max(100).optional(),
  expectedCloseDate: z.string().trim().nullable().optional(),
  ownerId: z.string().trim().nullable().optional(),
  notes: z.string().trim().max(2000).optional().default(''),
});

export const updateDealSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    stage: dealStageEnum.optional(),
    value: z.coerce.number().min(0).max(100_000_000).optional(),
    currency: z.string().trim().min(3).max(6).optional(),
    probability: z.coerce.number().int().min(0).max(100).optional(),
    expectedCloseDate: z.string().trim().nullable().optional(),
    ownerId: z.string().trim().nullable().optional(),
    lostReason: z.string().trim().max(500).optional(),
    notes: z.string().trim().max(2000).optional(),
    position: z.coerce.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const listActivitiesQuerySchema = z.object({
  customerId: z.string().trim().optional(),
  dealId: z.string().trim().optional(),
  type: z
    .enum(['all', 'note', 'call', 'email', 'meeting', 'status_change', 'task'])
    .default('all'),
  completed: z.enum(['all', 'true', 'false']).default('all'),
  overdue: z.enum(['all', 'true']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

export const createActivitySchema = z.object({
  customerId: z.string().trim().min(1, 'Customer is required'),
  dealId: z.string().trim().nullable().optional(),
  enquiryId: z.string().trim().nullable().optional(),
  type: activityTypeEnum.default('note'),
  subject: z.string().trim().min(1, 'Subject is required').max(160),
  body: z.string().trim().max(3000).optional().default(''),
  dueDate: z.string().trim().nullable().optional(),
  completed: z.boolean().optional().default(false),
});

export const updateActivitySchema = z
  .object({
    subject: z.string().trim().min(1).max(160).optional(),
    body: z.string().trim().max(3000).optional(),
    dueDate: z.string().trim().nullable().optional(),
    completed: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export const convertEnquirySchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  stage: dealStageEnum.optional(),
  expectedCloseDate: z.string().trim().nullable().optional(),
  ownerId: z.string().trim().nullable().optional(),
});

export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>;
export type CreateCustomerBody = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerBody = z.infer<typeof updateCustomerSchema>;
export type ListDealsQuery = z.infer<typeof listDealsQuerySchema>;
export type CreateDealBody = z.infer<typeof createDealSchema>;
export type UpdateDealBody = z.infer<typeof updateDealSchema>;
export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>;
export type CreateActivityBody = z.infer<typeof createActivitySchema>;
export type UpdateActivityBody = z.infer<typeof updateActivitySchema>;
export type ConvertEnquiryBody = z.infer<typeof convertEnquirySchema>;
