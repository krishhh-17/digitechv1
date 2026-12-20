import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { Product } from '../../types/store';
import { ProductCard } from '../product/ProductCard';
import { ProductGridSkeleton } from '../ui/Skeletons';
import { SectionHeading } from '../ui/SectionHeading';
import { Button } from '../ui/Button';

type TabKey = 'top-rated' | 'electronics' | 'value';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'top-rated', label: 'Highest rated' },
  { key: 'electronics', label: 'Electronics' },
  { key: 'value', label: 'Lowest price' },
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
      return products.filter((p) => p.category === 'electronics').slice(0, 6);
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
      className="border-t border-[#E2E8F0] bg-[#F5F7FA] py-20"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <SectionHeading
          id="featured-heading"
          title="Catalogue picks"
          description="Sort active listings by customer rating, electronics category, or unit price."
          actionLabel="Open full catalogue"
          actionTo="/products"
        />

        <div
          role="tablist"
          aria-label="Catalogue filter tabs"
          className="mt-7 flex flex-wrap gap-6 border-b border-[#CBD5E1]"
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
                className={`-mb-px border-b-2 pb-3 text-[15px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0070B8] text-[#0F172A]'
                    : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="mt-10">
          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : error ? (
            <div className="py-16 text-center">
              <AlertCircle
                className="mx-auto h-7 w-7 text-[#0070B8]"
                aria-hidden="true"
              />
              <h3 className="mt-3 font-display text-lg font-bold text-[#0F172A]">
                Could not load catalogue items
              </h3>
              <p className="mt-1.5 text-sm text-[#475569]">{error}</p>
              <Button onClick={onRetry} className="mt-5">
                Retry catalogue load
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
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
