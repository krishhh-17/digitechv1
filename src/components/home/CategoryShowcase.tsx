import { Link } from 'react-router-dom';
import type { CategorySummary, Product } from '../../types/store';
import { SectionHeading } from '../ui/SectionHeading';
import { StudioImage } from '../ui/StudioImage';

interface CategoryShowcaseProps {
  categorySummaries: CategorySummary[];
  products: Product[];
}

export function CategoryShowcase({
  categorySummaries,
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
        description="Active product groups loaded live from MongoDB."
        actionLabel="View all products"
        actionTo="/products"
      />

      <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
        {categorySummaries.length > 0
          ? categorySummaries.map((cat) => {
              const items = products.filter((p) => p.category === cat.slug);
              const imageUrl = cat.thumbnail?.url || items[0]?.image || '';
              const count =
                typeof cat.productCount === 'number'
                  ? cat.productCount
                  : items.length;

              return (
                <Link
                  key={cat._id}
                  to={`/products?category=${encodeURIComponent(cat.slug)}`}
                  className="group block focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  {imageUrl ? (
                    <StudioImage
                      src={imageUrl}
                      alt={cat.name}
                      width={400}
                      className="aspect-square w-full rounded-lg p-8"
                      imgClassName="h-full w-full group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex aspect-square w-full items-center justify-center rounded-lg bg-[#F5F7FA] text-sm font-medium text-[#64748B]">
                      {cat.name}
                    </div>
                  )}

                  <div className="mt-4 flex items-baseline justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                    <h3 className="font-display text-base font-bold text-[#0F172A] group-hover:text-[#0070B8]">
                      {cat.name}
                    </h3>
                    <span className="text-sm tabular-nums text-[#64748B]">
                      {count}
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
