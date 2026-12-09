import { useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import type { Product } from '../../types/store';
import { ProductCard } from '../product/ProductCard';
import { ProductGridSkeleton } from '../ui/Skeletons';
import { SectionHeading } from '../ui/SectionHeading';
import { Button } from '../ui/Button';

type TabKey = 'top-rated' | 'electronics' | 'value';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'top-rated', label: 'Top Rated' },
  { key: 'electronics', label: 'Electronics' },
  { key: 'value', label: 'Best Value' },
];

interface FeaturedProductsProps {
  products: Product[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function FeaturedProducts({
  products,
  loading,
  error,
  onRetry,
}: FeaturedProductsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('top-rated');

  const filtered = (() => {
    if (activeTab === 'electronics') {
      return products
        .filter((p) => p.category === 'electronics')
        .slice(0, 6);
    }
    if (activeTab === 'value') {
      return [...products].sort((a, b) => a.price - b.price).slice(0, 6);
    }
    return [...products]
      .sort((a, b) => b.rating.rate - a.rating.rate)
      .slice(0, 6);
  })();

  return (
    <section
      aria-labelledby="featured-heading"
      className="mt-16 bg-[#F4F6F9] py-16"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <SectionHeading
          id="featured-heading"
          eyebrow="Curated Hardware"
          title="Popular Picks"
          description="Explore top-reviewed selections, electronics, and best-value finds."
          actionLabel="View full catalogue"
          actionTo="/products"
        />

        {/* Crucial-style pill tabs */}
        <div
          role="tablist"
          aria-label="Featured product filters"
          className="mt-6 flex flex-wrap gap-2"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`h-9 rounded-full px-4 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0077C8] text-white shadow-sm'
                    : 'bg-white text-[#4B5563] border border-[#DCE2EA] hover:border-[#0077C8] hover:text-[#0077C8]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="mt-8">
          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-[#DCE2EA] bg-white px-6 py-16 text-center">
              <AlertCircle className="h-8 w-8 text-[#0077C8]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-bold text-[#111827]">
                Could not load featured products
              </h3>
              <p className="mt-2 max-w-md text-sm text-[#4B5563]">{error}</p>
              <Button onClick={onRetry} className="mt-6">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
