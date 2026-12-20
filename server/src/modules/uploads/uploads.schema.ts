import { z } from 'zod';

export const uploadImageMetaSchema = z.object({
  scope: z.enum(['products', 'categories']).optional(),
  productSlug: z.string().trim().max(120).optional(),
});

export function sanitizeUploadSlug(raw?: string): string {
  if (!raw) return '';
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
