import type { NextFunction, Request, Response } from 'express';
import {
  destroyCloudinaryAsset,
  uploadBufferToCloudinary,
} from '../../config/cloudinary';
import { AppError } from '../../middleware/errorHandler';
import {
  deleteImagePublicIdSchema,
  sanitizeUploadSlug,
  uploadImageMetaSchema,
} from './uploads.schema';

export async function uploadImageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.file) {
      throw new AppError(400, 'FILE_REQUIRED', 'An image file is required');
    }

    const rawBody = (req.body ?? {}) as Record<string, unknown>;
    const rawQuery = (req.query ?? {}) as Record<string, unknown>;

    const parsed = uploadImageMetaSchema.parse({
      scope: rawBody.scope ?? rawQuery.scope,
      productSlug: rawBody.productSlug ?? rawQuery.productSlug,
    });

    const sanitizedSlug = sanitizeUploadSlug(parsed.productSlug);
    const folder =
      parsed.scope === 'categories' || sanitizedSlug === 'categories'
        ? 'digitech/categories'
        : `digitech/products/${sanitizedSlug || 'general'}`;

    const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
      folder,
      resourceType: 'image',
    });

    res.status(201).json(uploaded);
  } catch (err) {
    next(err);
  }
}

export async function deleteImageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawPublicId =
      (req.body as { publicId?: unknown } | undefined)?.publicId ??
      req.query?.publicId;

    const parsedPublicId = deleteImagePublicIdSchema.safeParse(rawPublicId);
    if (!parsedPublicId.success) {
      throw new AppError(
        400,
        'INVALID_PUBLIC_ID',
        parsedPublicId.error.issues[0]?.message ||
          'Invalid Cloudinary publicId; must start with "digitech/"'
      );
    }

    const publicId = parsedPublicId.data;

    await destroyCloudinaryAsset(publicId);

    res.status(200).json({
      deleted: true,
      publicId,
    });
  } catch (err) {
    next(err);
  }
}
