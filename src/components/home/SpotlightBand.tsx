import { Link } from 'react-router-dom';
import type { Product } from '../../types/store';
import {
  formatCategoryLabel,
  formatCurrency,
  getOptimizedImageUrl,
} from '../../utils/storeUtils';
import { ButtonLink } from '../ui/Button';

interface SpotlightBandProps {
  products: Product[];
}

export function SpotlightBand({ products }: SpotlightBandProps) {
  const electronics = products
    .filter((p) => p.category === 'electronics')
    .sort((a, b) => b.price - a.price);
  const feature = electronics[0] ?? products[0] ?? null;

  if (!feature) return null;

  return (
    <section className="bg-[#0F172A] text-white">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-6">
          <Link
            to={`/products/${feature.id}`}
            className="flex aspect-[4/3] w-full items-center justify-center rounded-lg bg-white p-10 transition-transform duration-200 hover:scale-[1.01]"
          >
            <img
              src={getOptimizedImageUrl(feature.image, 800)}
              alt={feature.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain"
            />
          </Link>
        </div>

        <div className="lg:col-span-6">
          <p className="text-sm font-medium text-sky-300">
            {formatCategoryLabel(feature.category)}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
            {feature.title}
          </h2>
          <p className="mt-5 line-clamp-4 max-w-xl text-[15px] leading-relaxed text-slate-300">
            {feature.description}
          </p>

          <dl className="mt-8 flex flex-wrap gap-10 border-t border-white/15 pt-6 text-sm">
            <div>
              <dt className="text-slate-400">Catalogue price</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-white">
                {formatCurrency(feature.price)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Customer rating</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-white">
                {feature.rating.rate.toFixed(1)} / 5 ({feature.rating.count})
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to={`/products/${feature.id}`} variant="primary" size="lg">
              View product
            </ButtonLink>
            <ButtonLink
              to="/products?category=electronics"
              variant="outline-light"
              size="lg"
            >
              More electronics
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
