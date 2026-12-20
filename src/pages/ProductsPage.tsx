import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  getAllProducts,
  getCategories,
  getProductsByCategory,
} from '../services/productService';
import type { FilterState, Product, SortOption } from '../types/store';
import { useStore } from '../context/StoreContext';
import {
  PRICE_PRESETS,
  RATING_OPTIONS,
  SORT_OPTIONS,
  filterAndSortProducts,
  formatCategoryLabel,
} from '../utils/storeUtils';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';

const INITIAL_FILTERS: FilterState = {
  search: '',
  category: '',
  minPrice: '',
  maxPrice: '',
  minRating: 0,
  sortBy: 'default',
  savedOnly: false,
};

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { wishlistIds } = useStore();

  const initialCategory = searchParams.get('category') ?? '';
  const initialSavedOnly = searchParams.get('saved') === 'true';

  const [filters, setFilters] = useState<FilterState>({
    ...INITIAL_FILTERS,
    category: initialCategory,
    savedOnly: initialSavedOnly,
  });

  const [categories, setCategories] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtersOpenMobile, setFiltersOpenMobile] = useState(false);

  // Sync URL query param when arriving from HomePage category card
  useEffect(() => {
    const paramCategory = searchParams.get('category') ?? '';
    const paramSaved = searchParams.get('saved') === 'true';
    setFilters((prev) => {
      if (prev.category === paramCategory && prev.savedOnly === paramSaved) {
        return prev;
      }
      return { ...prev, category: paramCategory, savedOnly: paramSaved };
    });
  }, [searchParams]);

  // API-03: Load dynamic categories once on mount
  useEffect(() => {
    let active = true;
    getCategories()
      .then((list) => {
        if (active) setCategories(list);
      })
      .catch(() => {
        // Categories error handled non-fatally; All Products still works
      });
    return () => {
      active = false;
    };
  }, []);

  // API-01 / API-04: Fetch full catalogue or category-wise products when category changes
  const fetchCatalogue = async (category: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = category
        ? await getProductsByCategory(category)
        : await getAllProducts();
      setProducts(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load products from Fake Store API.'
      );
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchCatalogue(filters.category);
  }, [filters.category]);

  const handleCategoryChange = (category: string) => {
    setFilters((prev) => ({ ...prev, category }));
    const next = new URLSearchParams(searchParams);
    if (category) {
      next.set('category', category);
    } else {
      next.delete('category');
    }
    setSearchParams(next, { replace: true });
  };

  const handlePresetClick = (min: number | null, max: number | null) => {
    setFilters((prev) => ({
      ...prev,
      minPrice: min !== null ? String(min) : '',
      maxPrice: max !== null ? String(max) : '',
    }));
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSearchParams({}, { replace: true });
  };

  const filteredProducts = useMemo(
    () => filterAndSortProducts(products, filters, wishlistIds),
    [products, filters, wishlistIds]
  );

  const activePresetId = useMemo(() => {
    const match = PRICE_PRESETS.find((preset) => {
      const pMin = preset.min !== null ? String(preset.min) : '';
      const pMax = preset.max !== null ? String(preset.max) : '';
      return filters.minPrice === pMin && filters.maxPrice === pMax;
    });
    return match?.id ?? '';
  }, [filters.minPrice, filters.maxPrice]);

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; clear: () => void }[] = [];
    if (filters.category) {
      chips.push({
        key: 'category',
        label: `Category: ${formatCategoryLabel(filters.category)}`,
        clear: () => handleCategoryChange(''),
      });
    }
    if (filters.search.trim()) {
      chips.push({
        key: 'search',
        label: `Search: "${filters.search.trim()}"`,
        clear: () => setFilters((prev) => ({ ...prev, search: '' })),
      });
    }
    if (filters.minPrice !== '' || filters.maxPrice !== '') {
      const minText = filters.minPrice !== '' ? `$${filters.minPrice}` : '$0';
      const maxText = filters.maxPrice !== '' ? `$${filters.maxPrice}` : 'any';
      chips.push({
        key: 'price',
        label: `Price: ${minText} – ${maxText}`,
        clear: () =>
          setFilters((prev) => ({ ...prev, minPrice: '', maxPrice: '' })),
      });
    }
    if (filters.minRating > 0) {
      chips.push({
        key: 'rating',
        label: `Rating: ${filters.minRating.toFixed(1)}+ stars`,
        clear: () => setFilters((prev) => ({ ...prev, minRating: 0 })),
      });
    }
    if (filters.savedOnly) {
      chips.push({
        key: 'saved',
        label: 'Saved wishlist only',
        clear: () => {
          setFilters((prev) => ({ ...prev, savedOnly: false }));
          const next = new URLSearchParams(searchParams);
          next.delete('saved');
          setSearchParams(next, { replace: true });
        },
      });
    }
    return chips;
  }, [filters, searchParams]);

  return (
    <div className="mx-auto max-w-[1360px] px-5 pt-10 sm:px-8">
      {/* Page header */}
      <div className="flex flex-col gap-4 border-b border-[#232834] pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[#8C96A8]">
            Demo catalogue · Powered by Fake Store API
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F3F5F8] sm:text-4xl">
            Product Catalogue
          </h1>
        </div>

        {/* Top search & sort row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C96A8]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filters.search}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              placeholder="Search by product title…"
              aria-label="Search products by title"
              className="h-11 w-full rounded-md border border-[#232834] bg-[#12151C] pl-10 pr-4 text-sm text-[#F3F5F8] placeholder-[#8C96A8] transition-colors focus:border-[#E5A93B] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="sr-only">
              Sort products
            </label>
            <select
              id="sort-select"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sortBy: e.target.value as SortOption,
                }))
              }
              className="h-11 flex-1 rounded-md border border-[#232834] bg-[#12151C] px-3.5 text-sm text-[#F3F5F8] transition-colors focus:border-[#E5A93B] focus:outline-none sm:w-52 cursor-pointer"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setFiltersOpenMobile((prev) => !prev)}
              className="inline-flex h-11 items-center gap-2 rounded-md border border-[#232834] bg-[#12151C] px-3.5 text-sm font-medium text-[#F3F5F8] lg:hidden cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* Category segmented bar */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleCategoryChange('')}
          className={`h-9 rounded-md px-4 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
            filters.category === ''
              ? 'bg-[#E5A93B] text-[#0A0C10]'
              : 'border border-[#232834] bg-[#12151C] text-[#B2BAC8] hover:border-[#3A4254] hover:text-[#F3F5F8]'
          }`}
        >
          All Categories
        </button>
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => handleCategoryChange(category)}
            className={`h-9 rounded-md px-4 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              filters.category === category
                ? 'bg-[#E5A93B] text-[#0A0C10]'
                : 'border border-[#232834] bg-[#12151C] text-[#B2BAC8] hover:border-[#3A4254] hover:text-[#F3F5F8]'
            }`}
          >
            {formatCategoryLabel(category)}
          </button>
        ))}

        <button
          type="button"
          onClick={() =>
            setFilters((prev) => ({ ...prev, savedOnly: !prev.savedOnly }))
          }
          aria-pressed={filters.savedOnly}
          className={`ml-auto inline-flex h-9 items-center gap-1.5 rounded-md border px-3.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
            filters.savedOnly
              ? 'border-[#E5A93B] bg-[#E5A93B]/15 text-[#E5A93B]'
              : 'border-[#232834] bg-[#12151C] text-[#B2BAC8] hover:border-[#3A4254] hover:text-[#F3F5F8]'
          }`}
        >
          <Bookmark
            className={`h-3.5 w-3.5 ${filters.savedOnly ? 'fill-[#E5A93B]' : ''}`}
            aria-hidden="true"
          />
          <span>Saved ({wishlistIds.length})</span>
        </button>
      </div>

      {/* Main layout: sidebar filters + product grid */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Filter sidebar */}
        <aside
          aria-label="Catalogue filters"
          className={`${
            filtersOpenMobile ? 'block' : 'hidden'
          } space-y-7 lg:col-span-3 lg:block`}
        >
          <div className="rounded-lg border border-[#232834] bg-[#12151C] p-5">
            <div className="flex items-center justify-between border-b border-[#232834] pb-3">
              <h2 className="font-display text-sm font-semibold text-[#F3F5F8]">
                Price Range
              </h2>
              {(filters.minPrice !== '' || filters.maxPrice !== '') && (
                <button
                  type="button"
                  onClick={() => handlePresetClick(null, null)}
                  className="text-xs text-[#8C96A8] hover:text-[#F3F5F8] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="min-price"
                  className="block text-xs text-[#8C96A8]"
                >
                  Min ($)
                </label>
                <input
                  id="min-price"
                  type="number"
                  min={0}
                  step="any"
                  value={filters.minPrice}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      minPrice: e.target.value,
                    }))
                  }
                  placeholder="0"
                  className="mt-1.5 h-10 w-full rounded-md border border-[#232834] bg-[#0C0F14] px-3 font-mono text-sm tabular-nums text-[#F3F5F8] placeholder-[#6B7383] focus:border-[#E5A93B] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="max-price"
                  className="block text-xs text-[#8C96A8]"
                >
                  Max ($)
                </label>
                <input
                  id="max-price"
                  type="number"
                  min={0}
                  step="any"
                  value={filters.maxPrice}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      maxPrice: e.target.value,
                    }))
                  }
                  placeholder="Any"
                  className="mt-1.5 h-10 w-full rounded-md border border-[#232834] bg-[#0C0F14] px-3 font-mono text-sm tabular-nums text-[#F3F5F8] placeholder-[#6B7383] focus:border-[#E5A93B] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-1.5">
              {PRICE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset.min, preset.max)}
                  className={`flex h-9 items-center justify-between rounded-md px-3 text-xs font-medium transition-colors cursor-pointer ${
                    activePresetId === preset.id
                      ? 'bg-[#1D222E] text-[#E5A93B]'
                      : 'text-[#B2BAC8] hover:bg-[#161A24] hover:text-[#F3F5F8]'
                  }`}
                >
                  <span>{preset.label}</span>
                  {activePresetId === preset.id && (
                    <span className="font-mono text-[11px]">Active</span>
                  )}
                </button>
              ))}
            </div>

            <div className="mt-7 border-t border-[#232834] pt-5">
              <h2 className="font-display text-sm font-semibold text-[#F3F5F8]">
                Minimum Rating
              </h2>
              <div className="mt-3 flex flex-col gap-1.5">
                {RATING_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        minRating: option.value,
                      }))
                    }
                    className={`flex h-9 items-center justify-between rounded-md px-3 text-xs font-medium transition-colors cursor-pointer ${
                      filters.minRating === option.value
                        ? 'bg-[#1D222E] text-[#E5A93B]'
                        : 'text-[#B2BAC8] hover:bg-[#161A24] hover:text-[#F3F5F8]'
                    }`}
                  >
                    <span>{option.label}</span>
                    {filters.minRating === option.value && (
                      <span className="font-mono text-[11px]">Active</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-7 border-t border-[#232834] pt-5">
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#32394A] px-4 text-xs font-medium text-[#F3F5F8] transition-colors hover:bg-[#181C25] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear All Filters</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Results column */}
        <div className="lg:col-span-9">
          {/* Result count & active filter indicators */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#B2BAC8]">
              {loading ? (
                'Loading catalogue…'
              ) : (
                <>
                  Showing{' '}
                  <span className="font-mono font-medium tabular-nums text-[#F3F5F8]">
                    {filteredProducts.length}
                  </span>{' '}
                  matching {filteredProducts.length === 1 ? 'product' : 'products'}
                </>
              )}
            </p>

            {activeFilterChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {activeFilterChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.clear}
                    className="inline-flex h-7 items-center gap-1.5 rounded border border-[#32394A] bg-[#141821] px-2.5 text-xs text-[#B2BAC8] transition-colors hover:border-[#E5A93B] hover:text-[#F3F5F8] cursor-pointer"
                  >
                    <span>{chip.label}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-medium text-[#E5A93B] hover:text-[#F0BA52] cursor-pointer"
                >
                  Reset all
                </button>
              </div>
            )}
          </div>

          {/* Grid states */}
          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-[#232834] bg-[#12151C] px-6 py-20 text-center">
              <AlertCircle className="h-8 w-8 text-[#E5A93B]" aria-hidden="true" />
              <h2 className="mt-4 font-display text-lg font-semibold text-[#F3F5F8]">
                Failed to load products
              </h2>
              <p className="mt-2 max-w-md text-sm text-[#8C96A8]">{error}</p>
              <button
                type="button"
                onClick={() => void fetchCatalogue(filters.category)}
                className="mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-[#E5A93B] px-5 text-sm font-semibold text-[#0A0C10] hover:bg-[#F0BA52] cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Retry Request</span>
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-[#232834] bg-[#12151C] px-6 py-20 text-center">
              <h2 className="font-display text-lg font-semibold text-[#F3F5F8]">
                No products match your filters
              </h2>
              <p className="mt-2 max-w-md text-sm text-[#8C96A8]">
                Try broadening your search phrase, clearing the price range, or
                lowering the minimum rating threshold.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-[#E5A93B] px-5 text-sm font-semibold text-[#0A0C10] hover:bg-[#F0BA52] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={index < 3}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
