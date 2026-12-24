import { z } from 'zod';

export const uploadImageMetaSchema = z.object({
  scope: z.enum(['products', 'categories']).optional(),
  productSlug: z.string().trim().max(120).optional(),
});

export const deleteImagePublicIdSchema = z
  .string({ required_error: 'A valid Cloudinary publicId starting with "digitech/" is required' })
  .trim()
  .refine(
    (val) =>
      val.startsWith('digitech/') &&
      val.length > 'digitech/'.length &&
      !val.includes('..') &&
      !val.includes('\\'),
    {
      message: 'Invalid Cloudinary publicId; must start with "digitech/"',
    }
  );

export function sanitizeUploadSlug(raw?: string): string {
  if (!raw) return '';
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
