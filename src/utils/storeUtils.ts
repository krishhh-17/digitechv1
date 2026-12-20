import type {
  CartItem,
  FilterState,
  PricePreset,
  Product,
  SortOption,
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

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatCategoryLabel(category: string): string {
  if (!category) return 'All Categories';
  return category
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function formatSkuCode(id: number): string {
  return `DT-${String(id).padStart(4, '0')}`;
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
    if (query && !product.title.toLowerCase().includes(query)) {
      return false;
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
