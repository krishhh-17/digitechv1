import { Link } from 'react-router-dom';
import type { Product } from '../../types/store';
import { ButtonLink } from '../ui/Button';
import { StudioImage } from '../ui/StudioImage';

interface HeroShowcaseProps {
  products: Product[];
}

export function HeroShowcase({ products }: HeroShowcaseProps) {
  const spotlight =
    products.find((p) => p.isFeatured) ??
    products.find((p) => p.category === 'electronics') ??
    products[0] ??
    null;

  return (
    <section className="mx-auto max-w-[1320px] px-5 pb-16 pt-12 sm:px-8 lg:pb-24 lg:pt-20">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <h1 className="max-w-xl font-display text-[clamp(2.4rem,4.8vw,3.9rem)] font-bold leading-[1.06] tracking-tight text-[#0F172A]">
            Source and compare catalogue products in one place.
          </h1>
          <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-[#475569]">
            Browse the DigiTech catalogue, compare up to three items side by
            side, and submit quotation or technical support enquiries with
            server-verified pricing.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <ButtonLink to="/products" variant="primary" size="lg">
              Browse catalogue
            </ButtonLink>
            <ButtonLink to="/enquiry" variant="secondary" size="lg">
              Request a quote
            </ButtonLink>
          </div>
        </div>

        <div className="lg:col-span-6">
          {spotlight ? (
            <Link
              to={`/products/${spotlight.id}`}
              className="group block focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <StudioImage
                src={spotlight.image}
                alt={spotlight.title}
                width={800}
                priority
                className="aspect-[4/3] w-full rounded-lg p-10 sm:p-14"
                imgClassName="h-full w-full group-hover:scale-[1.03]"
              />
            </Link>
          ) : (
            <div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-[#F5F7FA]" />
          )}
        </div>
      </div>
    </section>
  );
}
