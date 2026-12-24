import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { NavItem } from '../../data/navigation';
import { getCategorySummaries } from '../../services/productService';
import type { CategorySummary } from '../../types/store';

interface MegaMenuProps {
  item: NavItem;
  onClose: () => void;
}

export function MegaMenu({ item, onClose }: MegaMenuProps) {
  const [liveCategories, setLiveCategories] = useState<CategorySummary[] | null>(
    null
  );

  useEffect(() => {
    if (item.id !== 'shop') return;
    let active = true;
    getCategorySummaries()
      .then((list) => {
        if (active) setLiveCategories(list);
      })
      .catch(() => {
        // Keep static menu fallback on transient errors
      });
    return () => {
      active = false;
    };
  }, [item.id]);

  if (!item.megaMenu) return null;

  const { featuredTitle, featuredCopy, featuredCta, featuredTo, columns } =
    item.megaMenu;

  const resolvedColumns = columns.map((col) => {
    if (
      item.id === 'shop' &&
      col.title === 'Categories' &&
      liveCategories &&
      liveCategories.length > 0
    ) {
      return {
        ...col,
        links: [
          { label: 'All products', to: '/products' },
          ...liveCategories.map((cat) => ({
            label: cat.name,
            to: `/products?category=${encodeURIComponent(cat.slug)}`,
          })),
        ],
      };
    }
    return col;
  });

  return (
    <div
      className="absolute left-0 right-0 top-full z-50 border-b border-[#E2E8F0] bg-white shadow-lg"
      role="region"
      aria-label={`${item.label} menu`}
    >
      <div className="mx-auto grid max-w-[1320px] grid-cols-12 gap-10 px-5 py-8 sm:px-8">
        <div className="col-span-8 grid grid-cols-2 gap-10">
          {resolvedColumns.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                {col.title}
              </h3>
              <ul className="mt-3 space-y-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      onClick={onClose}
                      className="block py-1 text-[15px] text-[#475569] transition-colors hover:text-[#0070B8]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="col-span-4 flex flex-col justify-between border-l border-[#E2E8F0] pl-10">
          <div>
            <h4 className="font-display text-lg font-bold text-[#0F172A]">
              {featuredTitle}
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              {featuredCopy}
            </p>
          </div>
          <Link
            to={featuredTo}
            onClick={onClose}
            className="mt-5 inline-block text-sm font-medium text-[#0070B8] underline underline-offset-4 hover:text-[#005A94]"
          >
            {featuredCta}
          </Link>
        </div>
      </div>
    </div>
  );
}
