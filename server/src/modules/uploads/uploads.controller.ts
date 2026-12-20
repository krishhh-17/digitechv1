import type { NextFunction, Request, Response } from 'express';
import {
  destroyCloudinaryAsset,
  uploadBufferToCloudinary,
} from '../../config/cloudinary';
import { AppError } from '../../middleware/errorHandler';
import { sanitizeUploadSlug, uploadImageMetaSchema } from './uploads.schema';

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

    if (typeof rawPublicId !== 'string') {
      throw new AppError(
        400,
        'INVALID_PUBLIC_ID',
        'A valid Cloudinary publicId starting with "digitech/" is required'
      );
    }

    const publicId = rawPublicId.trim();
    if (
      !publicId.startsWith('digitech/') ||
      publicId.length <= 'digitech/'.length ||
      publicId.includes('..') ||
      publicId.includes('\\')
    ) {
      throw new AppError(
        400,
        'INVALID_PUBLIC_ID',
        'Invalid Cloudinary publicId; must start with "digitech/"'
      );
    }

    await destroyCloudinaryAsset(publicId);

    res.status(200).json({
      deleted: true,
      publicId,
    });
  } catch (err) {
    next(err);
  }
}
