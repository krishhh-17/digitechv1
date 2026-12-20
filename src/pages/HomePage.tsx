import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, ArrowUpRight, RefreshCw } from 'lucide-react';
import { getAllProducts, getCategories } from '../services/productService';
import type { Product } from '../types/store';
import { formatCategoryLabel, formatCurrency } from '../utils/storeUtils';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';
import { StudioImage } from '../components/StudioImage';

export function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStorefront = async () => {
    setLoading(true);
    setError(null);
    try {
      const [allProducts, categoryList] = await Promise.all([
        getAllProducts(),
        getCategories(),
      ]);
      setProducts(allProducts);
      setCategories(categoryList);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the Fake Store API right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStorefront();
  }, []);

  // Pick a crisp hero spotlight item (prefer electronics when available)
  const heroSpotlight =
    products.find((p) => p.category === 'electronics') ?? products[0] ?? null;

  // Show top 6 balanced featured items (prioritize highest rated)
  const featuredProducts = [...products]
    .sort((a, b) => b.rating.rate - a.rating.rate)
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
      {/* Band 1: Storefront Hero */}
      <section className="grid grid-cols-1 items-stretch gap-10 pb-16 pt-12 lg:grid-cols-12 lg:pb-24 lg:pt-16">
        <div className="flex flex-col justify-center lg:col-span-7">
          <p className="text-xs font-medium text-[#8C96A8]">
            DigiTech Solutions · Industrial-style demo storefront
          </p>
          <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.35rem,4.4vw,3.9rem)] font-bold leading-[1.06] tracking-tight text-[#F3F5F8]">
            Technical supply discovery built for fast procurement.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-[#B2BAC8]">
            Browse a structured product catalogue, filter by category, price,
            and rating, compare up to three items side by side, and assemble a
            quotation enquiry—all in a responsive frontend powered by the Fake
            Store API.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/products"
              className="inline-flex h-12 items-center gap-2 rounded-md bg-[#E5A93B] px-6 text-sm font-semibold text-[#0A0C10] transition-colors duration-150 hover:bg-[#F0BA52] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <span>Shop Products</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/enquiry"
              className="inline-flex h-12 items-center gap-2 rounded-md border border-[#32394A] px-6 text-sm font-medium text-[#F3F5F8] transition-colors duration-150 hover:border-[#4A556E] hover:bg-[#141821] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <span>Prepare Enquiry</span>
            </Link>
          </div>
        </div>

        {/* Right hero visual anchor: Real API spotlight framed cleanly */}
        <div className="lg:col-span-5">
          {heroSpotlight ? (
            <Link
              to={`/products/${heroSpotlight.id}`}
              className="group flex h-full flex-col justify-between rounded-lg border border-[#232834] bg-[#12151C] p-5 transition-colors duration-200 hover:border-[#3A4254]"
            >
              <div className="flex items-center justify-between text-xs text-[#8C96A8]">
                <span>Featured item · {formatCategoryLabel(heroSpotlight.category)}</span>
                <ArrowUpRight
                  className="h-4 w-4 text-[#8C96A8] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#E5A93B]"
                  aria-hidden="true"
                />
              </div>

              <StudioImage
                src={heroSpotlight.image}
                alt={heroSpotlight.title}
                priority
                className="my-5 aspect-[4/3] w-full flex-1 rounded-md p-8"
                imgClassName="h-full w-full group-hover:scale-[1.03]"
              />

              <div className="flex items-end justify-between gap-4 border-t border-[#232834] pt-4">
                <div className="min-w-0">
                  <p className="line-clamp-1 font-display text-base font-semibold text-[#F3F5F8] group-hover:text-[#E5A93B]">
                    {heroSpotlight.title}
                  </p>
                  <p className="mt-1 font-mono text-xs tabular-nums text-[#8C96A8]">
                    Rating {heroSpotlight.rating.rate.toFixed(1)} ·{' '}
                    {heroSpotlight.rating.count} reviews
                  </p>
                </div>
                <span className="font-mono text-lg font-medium tabular-nums text-[#E5A93B] shrink-0">
                  {formatCurrency(heroSpotlight.price)}
                </span>
              </div>
            </Link>
          ) : (
            <div className="flex h-full min-h-[340px] flex-col justify-between rounded-lg border border-[#232834] bg-[#12151C] p-6">
              <div className="h-3 w-32 animate-pulse rounded bg-[#1B202C]" />
              <div className="my-6 aspect-[4/3] w-full animate-pulse rounded-md bg-[#1B202C]" />
              <div className="h-5 w-3/4 animate-pulse rounded bg-[#1B202C]" />
            </div>
          )}
        </div>
      </section>

      {/* Band 2: Dynamic Categories & Read-only Catalogue Strip */}
      <section
        aria-labelledby="categories-heading"
        className="border-t border-[#232834] py-14"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="categories-heading"
              className="font-display text-2xl font-semibold tracking-tight text-[#F3F5F8]"
            >
              Browse by Category
            </h2>
            <p className="mt-1.5 text-sm text-[#8C96A8]">
              Categories loaded directly from Fake Store API.
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E5A93B] transition-colors hover:text-[#F0BA52] whitespace-nowrap shrink-0"
          >
            <span>View all {products.length || ''} products</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.length > 0
            ? categories.map((category, index) => {
                const count = products.filter(
                  (item) => item.category === category
                ).length;
                return (
                  <Link
                    key={category}
                    to={`/products?category=${encodeURIComponent(category)}`}
                    className="group flex flex-col justify-between rounded-lg border border-[#232834] bg-[#12151C] p-6 transition-colors duration-150 hover:border-[#E5A93B]/60 hover:bg-[#161A24]"
                  >
                    <div className="flex items-center justify-between text-xs text-[#8C96A8]">
                      <span className="font-mono tabular-nums">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 text-[#8C96A8] transition-colors group-hover:text-[#E5A93B]"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-8">
                      <h3 className="font-display text-lg font-semibold text-[#F3F5F8]">
                        {formatCategoryLabel(category)}
                      </h3>
                      <p className="mt-1 font-mono text-xs tabular-nums text-[#8C96A8]">
                        {count} {count === 1 ? 'item' : 'items'}
                      </p>
                    </div>
                  </Link>
                );
              })
            : Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-36 animate-pulse rounded-lg border border-[#232834] bg-[#12151C]"
                />
              ))}
        </div>
      </section>

      {/* Band 3: Featured Products Grid */}
      <section
        aria-labelledby="featured-heading"
        className="border-t border-[#232834] py-16"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="featured-heading"
              className="font-display text-2xl font-semibold tracking-tight text-[#F3F5F8]"
            >
              Highest-Rated Selections
            </h2>
            <p className="mt-1.5 text-sm text-[#8C96A8]">
              Demo products ordered by customer rating from the API.
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B2BAC8] transition-colors hover:text-[#F3F5F8] whitespace-nowrap shrink-0"
          >
            <span>Open full catalogue</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-[#232834] bg-[#12151C] px-6 py-16 text-center">
              <AlertCircle className="h-8 w-8 text-[#E5A93B]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-[#F3F5F8]">
                Could not load featured products
              </h3>
              <p className="mt-2 max-w-md text-sm text-[#8C96A8]">{error}</p>
              <button
                type="button"
                onClick={() => void loadStorefront()}
                className="mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-[#E5A93B] px-5 text-sm font-semibold text-[#0A0C10] hover:bg-[#F0BA52] cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Band 4: B2B Workflow & Demo Scope Disclosure */}
      <section className="border-t border-[#232834] pt-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#F3F5F8]">
              Built for industrial-style evaluation
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#B2BAC8]">
              This demonstration pairs DigiTech Solutions’ procurement workflows
              with the public Fake Store API. Cart, comparison, wishlist, and
              quotation summaries persist solely inside your browser’s local
              storage.
            </p>
            <Link
              to="/about"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#E5A93B] hover:text-[#F0BA52]"
            >
              <span>Read scope & installation guide</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div className="border-t border-[#232834] pt-5">
              <p className="font-mono text-xs text-[#8C96A8]">01.</p>
              <h3 className="mt-2 font-display text-base font-semibold text-[#F3F5F8]">
                Compare up to 3 items
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8C96A8]">
                Review actual API fields side by side before adding items to
                your supply cart.
              </p>
            </div>
            <div className="border-t border-[#232834] pt-5">
              <p className="font-mono text-xs text-[#8C96A8]">02.</p>
              <h3 className="mt-2 font-display text-base font-semibold text-[#F3F5F8]">
                Quotation basket
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8C96A8]">
                Set bulk quantities and generate a demo enquiry summary with a
                local reference ID.
              </p>
            </div>
            <div className="border-t border-[#232834] pt-5">
              <p className="font-mono text-xs text-[#8C96A8]">03.</p>
              <h3 className="mt-2 font-display text-base font-semibold text-[#F3F5F8]">
                Service guidance
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8C96A8]">
                Clear documentation on how installation and technical support
                enquiries will work.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
