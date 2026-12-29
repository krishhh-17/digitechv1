import { z } from 'zod';

export const customerRegisterSchema = z.object({
  name: z.string().trim().min(1, 'Full name is required').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(128),
  phone: z.string().trim().max(40).optional().default(''),
  companyName: z.string().trim().max(120).optional().default(''),
});

export const customerLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(128),
});

export const customerUpdateProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    phone: z.string().trim().max(40).optional(),
    companyName: z.string().trim().max(120).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'At least one field must be provided',
  });

export type CustomerRegisterBody = z.infer<typeof customerRegisterSchema>;
export type CustomerLoginBody = z.infer<typeof customerLoginSchema>;
export type CustomerUpdateProfileBody = z.infer<typeof customerUpdateProfileSchema>;
