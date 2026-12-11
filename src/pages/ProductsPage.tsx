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
  const { products, categories, loading, error, reload } = useProducts();

  const [filters, setFilters] = useState<FilterState>({
    search: searchParams.get('search') ?? '',
    category: searchParams.get('category') ?? '',
    minPrice: searchParams.get('minPrice') ?? '',
    maxPrice: searchParams.get('maxPrice') ?? '',
    minRating: Number(searchParams.get('minRating') ?? 0),
    sortBy: (searchParams.get('sort') as SortOption) || 'default',
    savedOnly: searchParams.get('saved') === 'true',
  });

  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  // Sync URL query parameters when arriving from Navbar search, MegaMenu, or UpgradeFinder
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      search: searchParams.get('search') ?? '',
      category: searchParams.get('category') ?? '',
      minPrice: searchParams.get('minPrice') ?? '',
      maxPrice: searchParams.get('maxPrice') ?? '',
      minRating: Number(searchParams.get('minRating') ?? prev.minRating ?? 0),
      sortBy: (searchParams.get('sort') as SortOption) || 'default',
      savedOnly: searchParams.get('saved') === 'true',
    }));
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
      ? products.filter((p) => p.category === filters.category)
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
    <div className="bg-[#F4F6F9] pb-16">
      {/* Page Header Band */}
      <div className="border-b border-[#DCE2EA] bg-white">
        <div className="mx-auto max-w-[1360px] px-5 py-10 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#0077C8]">
            Hardware & Supply Catalogue
          </p>
          <div className="mt-2 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
                {filters.category
                  ? formatCategoryLabel(filters.category)
                  : 'All Products'}
              </h1>
              <p className="mt-1.5 text-sm text-[#4B5563]">
                Filter by category, budget, and customer rating. Powered live by Fake Store API.
              </p>
            </div>
            <p className="font-mono text-sm font-semibold text-[#0077C8]">
              {loading
                ? 'Loading catalogue...'
                : `${filteredProducts.length} of ${products.length} items`}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto mt-8 grid max-w-[1360px] grid-cols-1 gap-8 px-5 sm:px-8 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-3">
          <div className="mb-3 flex items-center justify-between lg:hidden">
            <Button
              variant="secondary"
              onClick={() => setShowFiltersMobile((prev) => !prev)}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}</span>
            </Button>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#0077C8]"
              >
                Reset all
              </button>
            )}
          </div>

          <div
            className={`space-y-6 rounded-xl border border-[#DCE2EA] bg-white p-5 shadow-sm lg:block ${
              showFiltersMobile ? 'block' : 'hidden'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#EAEEF3] pb-3">
              <h2 className="font-display text-sm font-bold text-[#111827]">
                Filter Results
              </h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0077C8] hover:text-[#005FA3] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {/* Category */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                Category
              </h3>
              <div className="mt-2.5 flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => updateFilter('category', '')}
                  className={`flex items-center justify-between rounded-md px-3 py-2 text-left text-sm font-medium transition-colors cursor-pointer ${
                    filters.category === ''
                      ? 'bg-[#EBF5FC] text-[#0077C8] font-semibold'
                      : 'text-[#374151] hover:bg-[#F4F6F9]'
                  }`}
                >
                  <span>All Categories</span>
                  <span className="font-mono text-xs text-[#6B7280]">
                    {products.length}
                  </span>
                </button>
                {categories.map((cat) => {
                  const count = products.filter((p) => p.category === cat).length;
                  const active = filters.category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => updateFilter('category', cat)}
                      className={`flex items-center justify-between rounded-md px-3 py-2 text-left text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EBF5FC] text-[#0077C8] font-semibold'
                          : 'text-[#374151] hover:bg-[#F4F6F9]'
                      }`}
                    >
                      <span>{formatCategoryLabel(cat)}</span>
                      <span className="font-mono text-xs text-[#6B7280]">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price Presets */}
            <div className="border-t border-[#EAEEF3] pt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                Price Range
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {PRICE_PRESETS.map((preset) => {
                  const active =
                    filters.minPrice === (preset.min !== null ? String(preset.min) : '') &&
                    filters.maxPrice === (preset.max !== null ? String(preset.max) : '');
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
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'border-[#0077C8] bg-[#0077C8] text-white'
                          : 'border-[#DCE2EA] bg-white text-[#4B5563] hover:border-[#0077C8] hover:text-[#0077C8]'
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
                  value={filters.minPrice}
                  onChange={(e) => updateFilter('minPrice', e.target.value)}
                  className="h-9 rounded-md border border-[#C3CCD8] bg-white px-2.5 font-mono text-xs text-[#111827] focus:border-[#0077C8] focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Max $"
                  value={filters.maxPrice}
                  onChange={(e) => updateFilter('maxPrice', e.target.value)}
                  className="h-9 rounded-md border border-[#C3CCD8] bg-white px-2.5 font-mono text-xs text-[#111827] focus:border-[#0077C8] focus:outline-none"
                />
              </div>
            </div>

            {/* Rating */}
            <div className="border-t border-[#EAEEF3] pt-5">
              <label
                htmlFor="filter-rating"
                className="text-xs font-bold uppercase tracking-wider text-[#6B7280]"
              >
                Minimum Rating
              </label>
              <select
                id="filter-rating"
                value={filters.minRating}
                onChange={(e) => updateFilter('minRating', Number(e.target.value))}
                className="mt-2 h-10 w-full rounded-md border border-[#C3CCD8] bg-white px-3 text-sm text-[#111827] focus:border-[#0077C8] focus:outline-none"
              >
                {RATING_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Saved only toggle */}
            <div className="border-t border-[#EAEEF3] pt-5">
              <button
                type="button"
                onClick={() => updateFilter('savedOnly', !filters.savedOnly)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  filters.savedOnly
                    ? 'border-[#0077C8] bg-[#EBF5FC] text-[#0077C8]'
                    : 'border-[#DCE2EA] bg-white text-[#374151] hover:border-[#0077C8]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Bookmark className="h-4 w-4" />
                  <span>Saved Items Only</span>
                </span>
                <span className="font-mono text-xs">{wishlistIds.length}</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Product Grid Area */}
        <div className="lg:col-span-9">
          {/* Toolbar: Search + Sort */}
          <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[#DCE2EA] bg-white p-4 shadow-sm sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                placeholder="Search products by title..."
                className="h-10 w-full rounded-md border border-[#DCE2EA] bg-[#F4F6F9] pl-9 pr-8 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#0077C8] focus:bg-white focus:outline-none"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => updateFilter('search', '')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="sort-select" className="text-xs font-semibold text-[#4B5563]">
                Sort:
              </label>
              <select
                id="sort-select"
                value={filters.sortBy}
                onChange={(e) =>
                  updateFilter('sortBy', e.target.value as SortOption)
                }
                className="h-10 rounded-md border border-[#C3CCD8] bg-white px-3 text-sm font-medium text-[#111827] focus:border-[#0077C8] focus:outline-none"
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
            <div className="flex flex-col items-center justify-center rounded-xl border border-[#DCE2EA] bg-white px-6 py-16 text-center">
              <AlertCircle className="h-8 w-8 text-[#0077C8]" />
              <h2 className="mt-4 font-display text-lg font-bold text-[#111827]">
                Unable to load catalogue
              </h2>
              <p className="mt-2 max-w-md text-sm text-[#4B5563]">{error}</p>
              <Button onClick={() => void reload()} className="mt-6">
                <RefreshCw className="h-4 w-4" />
                <span>Retry</span>
              </Button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-[#DCE2EA] bg-white px-6 py-16 text-center">
              <Search className="h-8 w-8 text-[#6B7280]" />
              <h2 className="mt-4 font-display text-lg font-bold text-[#111827]">
                No matching products
              </h2>
              <p className="mt-2 max-w-md text-sm text-[#4B5563]">
                Try broadening your search, removing a price cap, or resetting filters.
              </p>
              <Button onClick={resetFilters} className="mt-6">
                Reset All Filters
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
