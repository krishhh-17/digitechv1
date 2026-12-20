import { Link } from 'react-router-dom';
import type { Product } from '../../types/store';
import { formatCategoryLabel, formatCurrency } from '../../utils/storeUtils';
import { SectionHeading } from '../ui/SectionHeading';
import { StudioImage } from '../ui/StudioImage';

interface ComparePreviewProps {
  products: Product[];
}

export function ComparePreview({ products }: ComparePreviewProps) {
  const pair = products
    .filter((p) => p.category === 'electronics')
    .slice(1, 3);
  const items = pair.length === 2 ? pair : products.slice(0, 2);

  if (items.length < 2) return null;

  return (
    <section
      aria-labelledby="compare-preview-heading"
      className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8"
    >
      <SectionHeading
        id="compare-preview-heading"
        title="Compare items side by side"
        description="Select up to three products from the catalogue to review titles, categories, prices, and ratings together."
        actionLabel="Open comparison"
        actionTo="/compare"
      />

      <div className="mt-10 overflow-x-auto border-t border-[#E2E8F0]">
        <table className="w-full min-w-[540px] border-collapse text-left text-[15px]">
          <thead>
            <tr className="border-b border-[#E2E8F0]">
              <th className="w-40 py-5 pr-4 text-sm font-medium text-[#64748B]">
                Field
              </th>
              {items.map((item) => (
                <th key={item.id} className="py-5 pr-6 align-top">
                  <Link to={`/products/${item.id}`} className="group block">
                    <StudioImage
                      src={item.image}
                      alt={item.title}
                      width={400}
                      className="aspect-[16/10] w-full max-w-[220px] rounded-md p-4"
                    />
                    <span className="mt-3 block max-w-xs font-display text-base font-bold text-[#0F172A] group-hover:text-[#0070B8]">
                      {item.title}
                    </span>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            <tr>
              <td className="py-4 pr-4 text-sm text-[#64748B]">Category</td>
              {items.map((item) => (
                <td key={item.id} className="py-4 pr-6 text-[#0F172A]">
                  {formatCategoryLabel(item.category)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-4 pr-4 text-sm text-[#64748B]">Price</td>
              {items.map((item) => (
                <td
                  key={item.id}
                  className="py-4 pr-6 font-semibold tabular-nums text-[#0F172A]"
                >
                  {formatCurrency(item.price)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-4 pr-4 text-sm text-[#64748B]">Rating</td>
              {items.map((item) => (
                <td
                  key={item.id}
                  className="py-4 pr-6 tabular-nums text-[#0F172A]"
                >
                  {item.rating.rate.toFixed(1)} ({item.rating.count} reviews)
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
