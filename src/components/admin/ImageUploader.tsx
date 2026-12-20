import { useRef, useState, type DragEvent } from 'react';
import { Star, Trash2, UploadCloud } from 'lucide-react';
import { deleteAdminImage, uploadAdminImage } from '../../services/adminService';
import type { ProductImage } from '../../types/store';
import { getOptimizedImageUrl } from '../../utils/storeUtils';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

interface ImageUploaderProps {
  images: ProductImage[];
  onChange: (next: ProductImage[]) => void;
  productSlug?: string;
  maxImages?: number;
}

export function ImageUploader({
  images,
  onChange,
  productSlug,
  maxImages = 5,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionPublicIds, setSessionPublicIds] = useState<Set<string>>(
    () => new Set()
  );

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);

    const remainingSlots = maxImages - images.length;
    if (remainingSlots <= 0) {
      setError(`You can attach up to ${maxImages} images per product.`);
      return;
    }

    const selected = Array.from(fileList).slice(0, remainingSlots);
    for (const file of selected) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setError('Only JPEG, PNG, and WebP images are supported.');
        return;
      }
      if (file.size > MAX_BYTES) {
        setError(`"${file.name}" exceeds the 5 MB file limit.`);
        return;
      }
    }

    setUploading(true);
    try {
      const uploaded: ProductImage[] = [];
      const newIds = new Set(sessionPublicIds);

      for (const file of selected) {
        const res = await uploadAdminImage(file, productSlug);
        if (res.publicId) {
          newIds.add(res.publicId);
        }
        uploaded.push({
          url: res.url,
          publicId: res.publicId,
          alt: file.name.replace(/\.[^.]+$/, ''),
          isPrimary: images.length === 0 && uploaded.length === 0,
        });
      }

      setSessionPublicIds(newIds);
      onChange([...images, ...uploaded]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not upload image to Cloudinary.'
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    void handleFiles(e.dataTransfer.files);
  };

  const setPrimary = (index: number) => {
    onChange(
      images.map((img, i) => ({
        ...img,
        isPrimary: i === index,
      }))
    );
  };

  const handleRemove = async (index: number) => {
    const target = images[index];
    const remaining = images.filter((_, i) => i !== index);
    if (remaining.length > 0 && !remaining.some((img) => img.isPrimary)) {
      remaining[0] = { ...remaining[0], isPrimary: true };
    }
    onChange(remaining);

    if (target?.publicId && sessionPublicIds.has(target.publicId)) {
      try {
        await deleteAdminImage(target.publicId);
        setSessionPublicIds((prev) => {
          const next = new Set(prev);
          next.delete(target.publicId!);
          return next;
        });
      } catch {
        // Asset deletion failure shouldn't block form editing
      }
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors ${
          dragActive
            ? 'border-[#0070B8] bg-[#EEF6FC]'
            : 'border-[#CBD5E1] bg-[#F5F7FA]/60'
        }`}
      >
        <UploadCloud
          className="h-7 w-7 text-[#0070B8]"
          aria-hidden="true"
        />
        <p className="mt-2 text-sm font-medium text-[#0F172A]">
          {uploading
            ? 'Uploading image…'
            : 'Drop product images here or choose files'}
        </p>
        <p className="mt-1 text-xs text-[#64748B]">
          JPEG, PNG, or WebP · Max 5 MB per file · Up to {maxImages} images (
          {images.length}/{maxImages})
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={uploading || images.length >= maxImages}
          onChange={(e) => void handleFiles(e.target.files)}
          className="sr-only"
          id="admin-image-upload-input"
        />
        <button
          type="button"
          disabled={uploading || images.length >= maxImages}
          onClick={() => inputRef.current?.click()}
          className="mt-4 inline-flex h-9 items-center rounded-md border border-[#CBD5E1] bg-white px-4 text-xs font-medium text-[#0F172A] transition-colors hover:border-[#0070B8] hover:text-[#0070B8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          {uploading ? 'Uploading…' : 'Upload images'}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {images.map((img, index) => (
            <div
              key={`${img.publicId ?? img.url}-${index}`}
              className={`group relative flex flex-col overflow-hidden rounded-lg border bg-white ${
                img.isPrimary
                  ? 'border-[#0070B8] ring-2 ring-[#0070B8]/20'
                  : 'border-[#E2E8F0]'
              }`}
            >
              <div className="aspect-square bg-[#F5F7FA] p-2">
                <img
                  src={getOptimizedImageUrl(img.url, 400)}
                  alt={img.alt || `Product image ${index + 1}`}
                  className="h-full w-full object-contain mix-blend-multiply"
                />
              </div>
              <div className="flex items-center justify-between border-t border-[#E2E8F0] px-2 py-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPrimary(index)}
                  className={`inline-flex items-center gap-1 font-medium cursor-pointer ${
                    img.isPrimary
                      ? 'text-[#0070B8]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <Star
                    className={`h-3 w-3 ${img.isPrimary ? 'fill-[#0070B8]' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{img.isPrimary ? 'Primary' : 'Set primary'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleRemove(index)}
                  aria-label={`Remove image ${index + 1}`}
                  className="text-[#64748B] hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
