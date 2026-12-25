import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useProducts } from '../hooks/useProducts';
import { useStore } from '../context/StoreContext';
import type { FilterState, SortOption } from '../types/store';
import {
  PRICE_PRESETS,
  RATING_OPTIONS,
  SORT_OPTIONS,
  filterAndSortProducts,
  formatCategoryLabel,
} from '../utils/storeUtils';
import { ProductGrid } from '../components/product/ProductGrid';
import { ProductGridSkeleton } from '../components/ui/Skeletons';
import { Button } from '../components/ui/Button';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { wishlistIds } = useStore();
  const { products, categorySummaries, loading, error, reload } = useProducts();

  const [filters, setFilters] = useState<FilterState>(() => {
    const parsedRating = Number(searchParams.get('minRating') ?? 0);
    return {
      search: searchParams.get('search') ?? '',
      category: searchParams.get('category') ?? '',
      minPrice: searchParams.get('minPrice') ?? '',
      maxPrice: searchParams.get('maxPrice') ?? '',
      minRating: Number.isFinite(parsedRating) ? parsedRating : 0,
      sortBy: (searchParams.get('sort') as SortOption) || 'default',
      savedOnly: searchParams.get('saved') === 'true',
    };
  });

  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  useEffect(() => {
    const parsedRating = Number(searchParams.get('minRating') ?? 0);
    setFilters({
      search: searchParams.get('search') ?? '',
      category: searchParams.get('category') ?? '',
      minPrice: searchParams.get('minPrice') ?? '',
      maxPrice: searchParams.get('maxPrice') ?? '',
      minRating: Number.isFinite(parsedRating) ? parsedRating : 0,
      sortBy: (searchParams.get('sort') as SortOption) || 'default',
      savedOnly: searchParams.get('saved') === 'true',
    });
  }, [searchParams]);

  const updateFilter = <K extends keyof FilterState>(
    key: K,
    value: FilterState[K]
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    if (key === 'category') {
      const next = new URLSearchParams(searchParams);
      if (value) next.set('category', String(value));
      else next.delete('category');
      setSearchParams(next, { replace: true });
    }
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      category: '',
      minPrice: '',
      maxPrice: '',
      minRating: 0,
      sortBy: 'default',
      savedOnly: false,
    });
    setSearchParams({}, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const categoryFiltered = filters.category
      ? products.filter(
          (p) => p.category.toLowerCase() === filters.category.toLowerCase()
        )
      : products;
    return filterAndSortProducts(categoryFiltered, filters, wishlistIds);
  }, [products, filters, wishlistIds]);

  const activeFilterCount =
    (filters.search ? 1 : 0) +
    (filters.category ? 1 : 0) +
    (filters.minPrice ? 1 : 0) +
    (filters.maxPrice ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.savedOnly ? 1 : 0);

  return (
    <div className="mx-auto max-w-[1320px] px-5 pb-20 pt-10 sm:px-8">
      <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
            {filters.category
              ? categorySummaries.find(
                  (c) => c.slug.toLowerCase() === filters.category.toLowerCase()
                )?.name ?? formatCategoryLabel(filters.category)
              : 'All products'}
          </h1>
        </div>
        <p className="text-sm font-medium tabular-nums text-[#475569]">
          {loading
            ? 'Loading catalogue...'
            : `${filteredProducts.length} of ${products.length} items`}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <Button
              variant="secondary"
              onClick={() => setShowFiltersMobile((prev) => !prev)}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
            </Button>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-sm font-medium text-[#0070B8]"
              >
                Reset filters
              </button>
            )}
          </div>

          <div
            className={`space-y-7 lg:block ${
              showFiltersMobile ? 'block' : 'hidden'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Filters
              </h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0070B8] hover:text-[#005A94] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="border-t border-[#E2E8F0] pt-5">
              <h3 className="text-sm font-semibold text-[#0F172A]">Category</h3>
              <div className="mt-3 flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => updateFilter('category', '')}
                  className={`flex items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                    filters.category === ''
                      ? 'bg-[#EEF6FC] font-medium text-[#0070B8]'
                      : 'text-[#334155] hover:bg-[#F5F7FA]'
                  }`}
                >
                  <span>All categories</span>
                  <span className="tabular-nums text-[#64748B]">
                    {products.length}
                  </span>
                </button>
                {categorySummaries.map((cat) => {
                  const count =
                    typeof cat.productCount === 'number'
                      ? cat.productCount
                      : products.filter(
                          (p) => p.category.toLowerCase() === cat.slug.toLowerCase()
                        ).length;
                  const active =
                    filters.category.toLowerCase() === cat.slug.toLowerCase();
                  return (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => updateFilter('category', cat.slug)}
                      className={`flex items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EEF6FC] font-medium text-[#0070B8]'
                          : 'text-[#334155] hover:bg-[#F5F7FA]'
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="tabular-nums text-[#64748B]">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-5">
              <h3 className="text-sm font-semibold text-[#0F172A]">Price range</h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {PRICE_PRESETS.map((preset) => {
                  const active =
                    filters.minPrice ===
                      (preset.min !== null ? String(preset.min) : '') &&
                    filters.maxPrice ===
                      (preset.max !== null ? String(preset.max) : '');
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          minPrice: preset.min !== null ? String(preset.min) : '',
                          maxPrice: preset.max !== null ? String(preset.max) : '',
                        }))
                      }
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#0070B8] bg-[#0070B8] text-white'
                          : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#0070B8] hover:text-[#0070B8]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  placeholder="Min $"
                  aria-label="Minimum price"
                  value={filters.minPrice}
                  onChange={(e) => updateFilter('minPrice', e.target.value)}
                  className="h-9 rounded-md border border-[#CBD5E1] bg-white px-2.5 text-sm tabular-nums text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Max $"
                  aria-label="Maximum price"
                  value={filters.maxPrice}
                  onChange={(e) => updateFilter('maxPrice', e.target.value)}
                  className="h-9 rounded-md border border-[#CBD5E1] bg-white px-2.5 text-sm tabular-nums text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                />
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-5">
              <label
                htmlFor="filter-rating"
                className="text-sm font-semibold text-[#0F172A]"
              >
                Minimum rating
              </label>
              <select
                id="filter-rating"
                value={filters.minRating}
                onChange={(e) => updateFilter('minRating', Number(e.target.value))}
                className="mt-2 h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              >
                {RATING_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="border-t border-[#E2E8F0] pt-5">
              <button
                type="button"
                onClick={() => updateFilter('savedOnly', !filters.savedOnly)}
                className={`flex w-full items-center justify-between rounded-md border px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  filters.savedOnly
                    ? 'border-[#0070B8] bg-[#EEF6FC] text-[#0070B8]'
                    : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#0070B8]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                  <span>Saved items only</span>
                </span>
                <span className="tabular-nums">{wishlistIds.length}</span>
              </button>
            </div>
          </div>
        </aside>

        <div className="lg:col-span-9">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                placeholder="Search products by title or SKU"
                aria-label="Search products by title or SKU"
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-8 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0070B8] focus:outline-none"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => updateFilter('search', '')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="sort-select"
                className="text-sm font-medium text-[#475569]"
              >
                Sort
              </label>
              <select
                id="sort-select"
                value={filters.sortBy}
                onChange={(e) =>
                  updateFilter('sortBy', e.target.value as SortOption)
                }
                className="h-10 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : error ? (
            <div className="py-16 text-center">
              <AlertCircle
                className="mx-auto h-7 w-7 text-[#0070B8]"
                aria-hidden="true"
              />
              <h2 className="mt-3 font-display text-lg font-bold text-[#0F172A]">
                Could not load catalogue
              </h2>
              <p className="mt-1.5 text-sm text-[#475569]">{error}</p>
              <Button onClick={() => void reload()} className="mt-5">
                Retry catalogue load
              </Button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-16 text-center">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                No matching items
              </h2>
              <p className="mt-1.5 text-sm text-[#475569]">
                Broaden your search or clear one of the active filters.
              </p>
              <Button onClick={resetFilters} className="mt-5">
                Reset filters
              </Button>
            </div>
          ) : (
            <ProductGrid products={filteredProducts} />
          )}
        </div>
      </div>
    </div>
  );
}
