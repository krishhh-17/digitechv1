import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FOOTER_COLUMNS } from '../../data/navigation';
import { getCategorySummaries } from '../../services/productService';
import type { CategorySummary } from '../../types/store';

export function Footer() {
  const [liveCategories, setLiveCategories] = useState<CategorySummary[] | null>(
    null
  );

  useEffect(() => {
    let active = true;
    getCategorySummaries()
      .then((list) => {
        if (active) setLiveCategories(list);
      })
      .catch(() => {
        // Keep static footer fallback on transient errors
      });
    return () => {
      active = false;
    };
  }, []);

  const resolvedColumns = FOOTER_COLUMNS.map((column) => {
    if (
      column.title === 'Catalogue' &&
      liveCategories &&
      liveCategories.length > 0
    ) {
      return {
        ...column,
        links: [
          { label: 'All products', to: '/products' },
          ...liveCategories.map((cat) => ({
            label: cat.name,
            to: `/products?category=${encodeURIComponent(cat.slug)}`,
          })),
        ],
      };
    }
    return column;
  });

  return (
    <footer className="border-t border-[#E2E8F0] bg-[#0F172A] text-white">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-10 px-5 py-16 sm:px-8 md:grid-cols-12">
        <div className="md:col-span-5">
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-white"
          >
            DigiTech
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
            Browse the DigiTech product catalogue, compare up to three items
            side by side, and submit quotation requests backed by live
            server-side pricing. Cart and comparison selections stay in this
            browser until submitted.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
          {resolvedColumns.map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-semibold text-white">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-slate-300 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-2 px-5 py-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} DigiTech Catalogue & Quotation Portal.</p>
          <div className="flex items-center gap-4">
            <span>Direct quotation requests · No online card checkout</span>
            <Link
              to="/admin"
              className="text-slate-400 underline underline-offset-4 transition-colors hover:text-white"
            >
              Admin panel
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
