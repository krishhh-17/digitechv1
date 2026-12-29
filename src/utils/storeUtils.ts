import type {
  CartItem,
  FilterState,
  PricePreset,
  Product,
  SortOption,
  SupportedCurrency,
} from '../types/store';

export const PRICE_PRESETS: PricePreset[] = [
  { id: 'all', label: 'Any price', min: null, max: null },
  { id: 'under-25', label: 'Under $25', min: 0, max: 25 },
  { id: '25-100', label: '$25 – $100', min: 25, max: 100 },
  { id: '100-500', label: '$100 – $500', min: 100, max: 500 },
  { id: 'over-500', label: '$500+', min: 500, max: null },
];

export const RATING_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: 'Any rating' },
  { value: 3, label: '3.0+ stars' },
  { value: 3.5, label: '3.5+ stars' },
  { value: 4, label: '4.0+ stars' },
  { value: 4.5, label: '4.5+ stars' },
];

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'default', label: 'Default / Recommended' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating-desc', label: 'Rating: High to Low' },
  { value: 'name-asc', label: 'Name: A to Z' },
];

const CATEGORY_LABELS: Record<string, string> = {
  'mens-clothing': "Men's Clothing",
  "men's clothing": "Men's Clothing",
  'womens-clothing': "Women's Clothing",
  "women's clothing": "Women's Clothing",
  electronics: 'Electronics',
  jewelery: 'Jewelery',
};

export interface CurrencyOption {
  code: SupportedCurrency;
  label: string;
  locale: string;
  defaultRateFromUsd: number;
}

export const SUPPORTED_CURRENCIES: CurrencyOption[] = [
  { code: 'USD', label: 'US Dollar ($)', locale: 'en-US', defaultRateFromUsd: 1 },
  { code: 'INR', label: 'Indian Rupee (₹)', locale: 'en-IN', defaultRateFromUsd: 84 },
  { code: 'EUR', label: 'Euro (€)', locale: 'de-DE', defaultRateFromUsd: 0.92 },
  { code: 'GBP', label: 'British Pound (£)', locale: 'en-GB', defaultRateFromUsd: 0.79 },
  { code: 'AED', label: 'UAE Dirham (AED)', locale: 'en-AE', defaultRateFromUsd: 3.67 },
  { code: 'CAD', label: 'Canadian Dollar (CA$)', locale: 'en-CA', defaultRateFromUsd: 1.38 },
  { code: 'AUD', label: 'Australian Dollar (A$)', locale: 'en-AU', defaultRateFromUsd: 1.53 },
];

const CURRENCY_LOCALE_MAP: Record<SupportedCurrency, string> = {
  USD: 'en-US',
  INR: 'en-IN',
  EUR: 'de-DE',
  GBP: 'en-GB',
  AED: 'en-AE',
  CAD: 'en-CA',
  AUD: 'en-AU',
};

let activeCurrency: SupportedCurrency = 'USD';
let activeExchangeRate = 1;

export function setActiveCurrency(
  currency: SupportedCurrency,
  exchangeRate = 1
): void {
  activeCurrency = currency in CURRENCY_LOCALE_MAP ? currency : 'USD';
  activeExchangeRate =
    Number.isFinite(exchangeRate) && exchangeRate > 0 ? exchangeRate : 1;
}

export function getActiveCurrency(): {
  currency: SupportedCurrency;
  exchangeRate: number;
} {
  return { currency: activeCurrency, exchangeRate: activeExchangeRate };
}

export function formatCurrency(
  value: number,
  overrideCurrency?: SupportedCurrency,
  overrideRate?: number
): string {
  const currency = overrideCurrency ?? activeCurrency;
  const rate =
    overrideRate !== undefined && Number.isFinite(overrideRate) && overrideRate > 0
      ? overrideRate
      : activeExchangeRate;
  const converted = value * rate;

  return new Intl.NumberFormat(CURRENCY_LOCALE_MAP[currency] ?? 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(converted);
}

export function formatCategoryLabel(category: string): string {
  if (!category) return 'All Categories';
  const normalized = category.trim().toLowerCase();
  if (CATEGORY_LABELS[normalized]) {
    return CATEGORY_LABELS[normalized];
  }
  return normalized
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function formatSkuCode(id: number): string {
  return `DT-${String(id).padStart(4, '0')}`;
}

const CLOUDINARY_TRANSFORM_TOKEN_RE =
  /^(f|q|w|h|c|g|e|ar|dpr|fl|t|b|r|o|bo|co|cs)_[^,/]+$/i;

function isCloudinaryTransformSegment(segment: string): boolean {
  if (!segment || /^v\d+$/.test(segment)) return false;
  const parts = segment.split(',').filter(Boolean);
  return (
    parts.length > 0 &&
    parts.every((part) => CLOUDINARY_TRANSFORM_TOKEN_RE.test(part))
  );
}

/**
 * Idempotently applies Cloudinary f_auto,q_auto (and optional w_<width>)
 * delivery transforms to Cloudinary URLs, leaving non-Cloudinary URLs unchanged.
 */
export function getOptimizedImageUrl(
  url: string,
  width?: 400 | 800 | 1200
): string {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) {
    return url;
  }

  const marker = '/image/upload/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;

  const prefix = url.slice(0, idx + marker.length);
  const rest = url.slice(idx + marker.length);
  const segments = rest.split('/');

  let leadingTransformCount = 0;
  const existingTokens: string[] = [];

  while (
    leadingTransformCount < segments.length - 1 &&
    isCloudinaryTransformSegment(segments[leadingTransformCount])
  ) {
    existingTokens.push(
      ...segments[leadingTransformCount].split(',').filter(Boolean)
    );
    leadingTransformCount += 1;
  }

  const filteredTokens = existingTokens.filter(
    (token) =>
      !token.startsWith('f_') &&
      !token.startsWith('q_') &&
      (!width || !token.startsWith('w_'))
  );

  const transformTokens = ['f_auto', 'q_auto'];
  if (width) {
    transformTokens.push(`w_${width}`);
  }
  for (const token of filteredTokens) {
    if (!transformTokens.includes(token)) {
      transformTokens.push(token);
    }
  }

  const remainder = segments.slice(leadingTransformCount).join('/');
  return `${prefix}${transformTokens.join(',')}/${remainder}`;
}

export function calculateCartSubtotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
}

export function calculateCartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function filterAndSortProducts(
  products: Product[],
  filters: FilterState,
  wishlistIds: number[]
): Product[] {
  const query = filters.search.trim().toLowerCase();
  const minPrice = filters.minPrice !== '' ? Number(filters.minPrice) : null;
  const maxPrice = filters.maxPrice !== '' ? Number(filters.maxPrice) : null;

  const filtered = products.filter((product) => {
    if (query) {
      const matchesTitle = product.title.toLowerCase().includes(query);
      const matchesSku = product.sku?.toLowerCase().includes(query) ?? false;
      if (!matchesTitle && !matchesSku) {
        return false;
      }
    }

    if (minPrice !== null && !Number.isNaN(minPrice) && product.price < minPrice) {
      return false;
    }

    if (maxPrice !== null && !Number.isNaN(maxPrice) && product.price > maxPrice) {
      return false;
    }

    if (filters.minRating > 0 && product.rating.rate < filters.minRating) {
      return false;
    }

    if (filters.savedOnly && !wishlistIds.includes(product.id)) {
      return false;
    }

    return true;
  });

  const sorted = [...filtered];
  switch (filters.sortBy) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'rating-desc':
      sorted.sort((a, b) => b.rating.rate - a.rating.rate || b.rating.count - a.rating.count);
      break;
    case 'name-asc':
      sorted.sort((a, b) => a.title.localeCompare(b.title));
      break;
    default:
      break;
  }

  return sorted;
}

export function generateReferenceId(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randPart = Math.floor(1000 + Math.random() * 9000);
  return `DTQ-${datePart}-${randPart}`;
}

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
