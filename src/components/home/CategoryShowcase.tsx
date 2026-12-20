import { Link } from 'react-router-dom';
import type { Product } from '../../types/store';
import { formatCategoryLabel } from '../../utils/storeUtils';
import { SectionHeading } from '../ui/SectionHeading';
import { StudioImage } from '../ui/StudioImage';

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
      className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8"
    >
      <SectionHeading
        id="categories-heading"
        title="Shop by category"
        description="Active product groups loaded from the DigiTech catalogue."
        actionLabel="View all products"
        actionTo="/products"
      />

      <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
        {categories.length > 0
          ? categories.map((category) => {
              const items = products.filter((p) => p.category === category);
              const sample = items[0];

              return (
                <Link
                  key={category}
                  to={`/products?category=${encodeURIComponent(category)}`}
                  className="group block focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  {sample ? (
                    <StudioImage
                      src={sample.image}
                      alt={formatCategoryLabel(category)}
                      width={400}
                      className="aspect-square w-full rounded-lg p-8"
                      imgClassName="h-full w-full group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="aspect-square w-full rounded-lg bg-[#F5F7FA]" />
                  )}

                  <div className="mt-4 flex items-baseline justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                    <h3 className="font-display text-base font-bold text-[#0F172A] group-hover:text-[#0070B8]">
                      {formatCategoryLabel(category)}
                    </h3>
                    <span className="text-sm tabular-nums text-[#64748B]">
                      {items.length}
                    </span>
                  </div>
                </Link>
              );
            })
          : Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="space-y-3">
                <div className="aspect-square w-full animate-pulse rounded-lg bg-[#F5F7FA]" />
                <div className="h-5 w-2/3 animate-pulse rounded bg-[#F5F7FA]" />
              </div>
            ))}
      </div>
    </section>
  );
}
