import type { Types } from 'mongoose';
import type { ProductImage, ProductRating } from '../../models/Product';

export interface ProductDto {
  id: number;
  _id: string;
  sku: string;
  slug: string;
  title: string;
  price: number;
  description: string;
  category: string;
  image: string;
  images: ProductImage[];
  rating: ProductRating;
  stockQty: number;
  isFeatured: boolean;
  isActive: boolean;
  specs: Record<string, string>;
}

export interface ProductSourceLike {
  _id: Types.ObjectId | string;
  legacyId: number;
  sku: string;
  slug: string;
  title: string;
  price: number;
  description: string;
  category?:
    | Types.ObjectId
    | string
    | { _id?: Types.ObjectId | string; slug?: string; name?: string; isActive?: boolean }
    | null;
  images?: ProductImage[];
  rating?: ProductRating;
  stockQty?: number;
  isFeatured?: boolean;
  isActive?: boolean;
  specs?: Map<string, string> | Record<string, string>;
}

const CLOUDINARY_TRANSFORM_TOKEN_REGEX =
  /^(f|q|w|h|c|g|dpr|ar|b|e|l|o|r|t|x|y|z|fl|bo|co|cs|dn)_[a-zA-Z0-9.:%-]+$/;

function isCloudinaryTransformSegment(segment: string): boolean {
  if (!segment || /^v\d+$/.test(segment)) {
    return false;
  }
  const tokens = segment.split(',').filter(Boolean);
  return (
    tokens.length > 0 &&
    tokens.every((token) => CLOUDINARY_TRANSFORM_TOKEN_REGEX.test(token))
  );
}

export function applyCloudinaryAutoTransform(url: string): string {
  if (!url) return '';

  const marker = '/image/upload/';
  const markerIndex = url.indexOf(marker);
  if (!url.includes('res.cloudinary.com') || markerIndex === -1) {
    return url;
  }

  const prefix = url.slice(0, markerIndex);
  const rest = url.slice(markerIndex + marker.length);
  if (!rest) return url;

  const segments = rest.split('/');
  const firstSegment = segments[0] ?? '';

  if (isCloudinaryTransformSegment(firstSegment)) {
    const tokens = firstSegment.split(',').filter(Boolean);
    if (!tokens.includes('f_auto')) {
      tokens.push('f_auto');
    }
    if (!tokens.includes('q_auto')) {
      tokens.push('q_auto');
    }
    const updatedSegment = tokens.join(',');
    if (updatedSegment === firstSegment) {
      return url;
    }
    segments[0] = updatedSegment;
    return `${prefix}${marker}${segments.join('/')}`;
  }

  return `${prefix}${marker}f_auto,q_auto/${rest}`;
}

function normalizeSpecs(
  specs: Map<string, string> | Record<string, string> | undefined
): Record<string, string> {
  if (!specs) return {};
  if (specs instanceof Map) {
    return Object.fromEntries(specs.entries());
  }
  return { ...specs };
}

function resolveCategorySlug(
  category: ProductSourceLike['category'],
  fallbackSlug?: string
): string {
  if (fallbackSlug) return fallbackSlug;
  if (category && typeof category === 'object' && 'slug' in category && category.slug) {
    return String(category.slug);
  }
  return '';
}

export function toProductDto(
  doc: ProductSourceLike,
  categorySlugOverride?: string
): ProductDto {
  const images: ProductImage[] = (doc.images ?? []).map((img) => ({
    url: img.url,
    publicId: img.publicId ?? '',
    alt: img.alt ?? '',
    isPrimary: Boolean(img.isPrimary),
  }));

  const primaryImage = images.find((img) => img.isPrimary) ?? images[0];
  const rawImageUrl = primaryImage?.url ?? '';

  return {
    id: doc.legacyId,
    _id: String(doc._id),
    sku: doc.sku,
    slug: doc.slug,
    title: doc.title,
    price: doc.price,
    description: doc.description,
    category: resolveCategorySlug(doc.category, categorySlugOverride),
    image: applyCloudinaryAutoTransform(rawImageUrl),
    images,
    rating: {
      rate: doc.rating?.rate ?? 0,
      count: doc.rating?.count ?? 0,
    },
    stockQty: doc.stockQty ?? 0,
    isFeatured: Boolean(doc.isFeatured),
    isActive: doc.isActive === undefined ? true : Boolean(doc.isActive),
    specs: normalizeSpecs(doc.specs),
  };
}
