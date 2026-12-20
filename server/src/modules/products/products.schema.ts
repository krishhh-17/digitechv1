import { z } from 'zod';

const optionalNumber = (minVal?: number, maxVal?: number) =>
  z.preprocess(
    (val) => (val === '' || val === undefined || val === null ? undefined : val),
    z.coerce
      .number()
      .refine((n) => Number.isFinite(n), 'Must be a valid number')
      .refine(
        (n) => (minVal === undefined ? true : n >= minVal),
        `Must be at least ${minVal}`
      )
      .refine(
        (n) => (maxVal === undefined ? true : n <= maxVal),
        `Must be at most ${maxVal}`
      )
      .optional()
  );

export const listProductsQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  minPrice: optionalNumber(0),
  maxPrice: optionalNumber(0),
  minRating: optionalNumber(0, 5),
  sort: z
    .preprocess(
      (val) => (val === '' || val === undefined || val === null ? 'default' : val),
      z.enum([
        'default',
        'price-asc',
        'price-desc',
        'rating-desc',
        'name-asc',
        'newest',
      ])
    )
    .default('default'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  featured: z.preprocess(
    (val) => (val === '' || val === undefined || val === null ? undefined : val),
    z.enum(['true', 'false']).optional()
  ),
});

export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;

export const productIdOrSlugParamsSchema = z.object({
  idOrSlug: z.string().trim().min(1, 'Product identifier is required'),
});
