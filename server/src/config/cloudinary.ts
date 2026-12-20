import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { AppError } from '../middleware/errorHandler';
import { env, isCloudinaryConfigured } from './env';

function hasRealCloudinaryCredentials(): boolean {
  if (!isCloudinaryConfigured()) {
    return false;
  }

  const secret = env.CLOUDINARY_API_SECRET?.trim() ?? '';
  const cloudName = env.CLOUDINARY_CLOUD_NAME?.trim() ?? '';
  const apiKey = env.CLOUDINARY_API_KEY?.trim() ?? '';

  if (
    !cloudName ||
    !apiKey ||
    !secret ||
    secret === '<your_api_secret>' ||
    /^<[^>]+>$/.test(secret) ||
    /^<[^>]+>$/.test(cloudName) ||
    /^<[^>]+>$/.test(apiKey)
  ) {
    return false;
  }

  return true;
}

function ensureCloudinaryConfigured(): void {
  if (!hasRealCloudinaryCredentials()) {
    throw new AppError(
      503,
      'CLOUDINARY_NOT_CONFIGURED',
      'Cloudinary media storage is not configured'
    );
  }

  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

if (hasRealCloudinaryCredentials()) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface UploadBufferOptions {
  folder: string;
  resourceType?: 'image';
}

export interface CloudinaryUploadOutput {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
}

export function getCloudinaryOptimizedUrl(
  publicId: string,
  options?: { width?: number }
): string {
  ensureCloudinaryConfigured();

  return cloudinary.url(publicId, {
    fetch_format: 'auto',
    quality: 'auto',
    secure: true,
    ...(options?.width ? { width: options.width, crop: 'limit' } : {}),
  });
}

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  options: UploadBufferOptions
): Promise<CloudinaryUploadOutput> {
  ensureCloudinaryConfigured();

  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder,
        resource_type: options.resourceType ?? 'image',
      },
      (error, uploadResult) => {
        if (error || !uploadResult) {
          reject(
            error instanceof Error
              ? error
              : new Error('Cloudinary upload failed')
          );
          return;
        }
        resolve(uploadResult);
      }
    );

    stream.end(buffer);
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
  };
}

export async function destroyCloudinaryAsset(
  publicId: string
): Promise<{ result: string }> {
  ensureCloudinaryConfigured();

  const res = (await cloudinary.uploader.destroy(publicId, {
    resource_type: 'image',
  })) as { result?: string } | undefined;

  return { result: res?.result ?? 'ok' };
}
