import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Cpu,
  Gem,
  Shirt,
  ShoppingBag,
  type LucideIcon,
} from 'lucide-react';
import type { Product } from '../../types/store';
import { formatCategoryLabel } from '../../utils/storeUtils';
import { SectionHeading } from '../ui/SectionHeading';

const CATEGORY_META: Record<
  string,
  { icon: LucideIcon; description: string; accent: string }
> = {
  electronics: {
    icon: Cpu,
    description: 'Drives, monitors, and precision hardware upgrades.',
    accent: 'from-[#0077C8] to-[#00A3E0]',
  },
  jewelery: {
    icon: Gem,
    description: 'Precision-crafted executive pieces and accessories.',
    accent: 'from-[#0B1220] to-[#1E3A5F]',
  },
  "men's clothing": {
    icon: Shirt,
    description: 'Durable everyday essentials and field-ready apparel.',
    accent: 'from-[#1D4ED8] to-[#0077C8]',
  },
  "women's clothing": {
    icon: ShoppingBag,
    description: 'Curated modern apparel across seasonal collections.',
    accent: 'from-[#0F766E] to-[#00A3E0]',
  },
};

interface CategoryShowcaseProps {
  categories: string[];
  products: Product[];
}

export function CategoryShowcase({
  categories,
  products,
}: CategoryShowcaseProps) {
  return (
    <section
      aria-labelledby="categories-heading"
      className="mx-auto max-w-[1360px] px-5 pt-16 sm:px-8"
    >
      <SectionHeading
        id="categories-heading"
        eyebrow="Product Lineup"
        title="Shop by Category"
        description="Categories dynamically synchronized from the Fake Store API catalogue."
        actionLabel={`Browse all ${products.length || ''} products`}
        actionTo="/products"
      />

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {categories.length > 0
          ? categories.map((category) => {
              const meta = CATEGORY_META[category] ?? {
                icon: Cpu,
                description: 'Explore products available in this category.',
                accent: 'from-[#0077C8] to-[#00A3E0]',
              };
              const Icon = meta.icon;
              const count = products.filter((p) => p.category === category).length;

              return (
                <Link
                  key={category}
                  to={`/products?category=${encodeURIComponent(category)}`}
                  className="group flex flex-col justify-between rounded-xl border border-[#DCE2EA] bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0077C8] hover:shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${meta.accent} text-white shadow-sm`}
                    >
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <ArrowUpRight
                      className="h-5 w-5 text-[#6B7280] transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0077C8]"
                      aria-hidden="true"
                    />
                  </div>

                  <div className="mt-6">
                    <h3 className="font-display text-lg font-bold text-[#111827] group-hover:text-[#0077C8]">
                      {formatCategoryLabel(category)}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                      {meta.description}
                    </p>
                    <p className="mt-4 font-mono text-xs font-semibold text-[#0077C8]">
                      {count} {count === 1 ? 'product' : 'products'} available
                    </p>
                  </div>
                </Link>
              );
            })
          : Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-52 animate-pulse rounded-xl border border-[#DCE2EA] bg-[#F4F6F9]"
              />
            ))}
      </div>
    </section>
  );
}
