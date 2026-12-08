import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { HERO_SLIDES } from '../../data/heroSlides';
import type { Product } from '../../types/store';
import { formatCategoryLabel, formatCurrency } from '../../utils/storeUtils';
import { Badge } from '../ui/Badge';
import { ButtonLink } from '../ui/Button';
import { StudioImage } from '../ui/StudioImage';

interface HeroShowcaseProps {
  products: Product[];
}

export function HeroShowcase({ products }: HeroShowcaseProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, []);

  const slide = HERO_SLIDES[activeIndex];
  const spotlight =
    (slide.preferredCategory
      ? products.find((p) => p.category === slide.preferredCategory)
      : [...products].sort((a, b) => b.rating.rate - a.rating.rate)[0]) ??
    products[0] ??
    null;

  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const goNext = () =>
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);

  return (
    <section className="relative overflow-hidden bg-[#0B1220] text-white">
      {/* Tech grid & radial cyan ambient glow */}
      <div className="tech-grid-bg pointer-events-none absolute inset-0 opacity-70" />
      <div className="pointer-events-none absolute -right-24 top-0 h-[420px] w-[420px] rounded-full bg-[#00A3E0]/20 blur-[110px]" />
      <div className="pointer-events-none absolute -left-24 bottom-0 h-[320px] w-[320px] rounded-full bg-[#0077C8]/20 blur-[100px]" />

      <div className="relative mx-auto max-w-[1360px] px-5 pb-20 pt-14 sm:px-8 lg:pb-24 lg:pt-18">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Copy Column */}
          <div className="lg:col-span-7">
            <Badge tone="cyan">{slide.eyebrow}</Badge>
            <h1 className="mt-5 max-w-2xl font-display text-[clamp(2.2rem,4.5vw,3.75rem)] font-extrabold leading-[1.08] tracking-tight text-white">
              {slide.title}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
              {slide.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <ButtonLink to={slide.primaryCta.to} variant="primary" size="lg">
                <span>{slide.primaryCta.label}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
              {slide.secondaryCta.to.startsWith('#') ? (
                <a
                  href={slide.secondaryCta.to}
                  className="inline-flex h-12 items-center justify-center rounded-md border border-white/30 bg-white/5 px-6 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/15"
                >
                  {slide.secondaryCta.label}
                </a>
              ) : (
                <ButtonLink
                  to={slide.secondaryCta.to}
                  variant="outline-light"
                  size="lg"
                >
                  {slide.secondaryCta.label}
                </ButtonLink>
              )}
            </div>

            {/* Key stats strip */}
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/15 pt-6">
              {slide.stats.map((stat) => (
                <div key={stat.label}>
                  <p className="font-mono text-base font-semibold text-[#00A3E0] sm:text-lg">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 text-xs text-white/60">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Spotlight Hardware Card */}
          <div className="lg:col-span-5">
            {spotlight ? (
              <Link
                to={`/products/${spotlight.id}`}
                className="group block rounded-2xl border border-white/15 bg-white p-5 text-[#111827] shadow-2xl transition-transform duration-200 hover:-translate-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <Badge tone="blue">
                    {formatCategoryLabel(spotlight.category)}
                  </Badge>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0077C8]">
                    <span>Spotlight</span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>

                <StudioImage
                  src={spotlight.image}
                  alt={spotlight.title}
                  priority
                  className="my-4 aspect-[4/3] w-full rounded-xl p-6"
                  imgClassName="h-full w-full group-hover:scale-105"
                />

                <div className="flex items-end justify-between gap-4 border-t border-[#EAEEF3] pt-4">
                  <div className="min-w-0">
                    <p className="line-clamp-1 font-display text-base font-bold text-[#111827] group-hover:text-[#0077C8]">
                      {spotlight.title}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 font-mono text-xs text-[#6B7280]">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-medium text-[#111827]">
                        {spotlight.rating.rate.toFixed(1)}
                      </span>
                      <span>({spotlight.rating.count} reviews)</span>
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xl font-bold tabular-nums text-[#0077C8]">
                    {formatCurrency(spotlight.price)}
                  </span>
                </div>
              </Link>
            ) : (
              <div className="aspect-[4/3] w-full animate-pulse rounded-2xl bg-white/10" />
            )}
          </div>
        </div>

        {/* Slide Controls */}
        <div className="mt-10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Show slide ${idx + 1}: ${s.eyebrow}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex
                    ? 'w-10 bg-[#00A3E0]'
                    : 'w-4 bg-white/25 hover:bg-white/50'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:border-[#00A3E0] hover:text-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/80 transition-colors hover:border-[#00A3E0] hover:text-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
