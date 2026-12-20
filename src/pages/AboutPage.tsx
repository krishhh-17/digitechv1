import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getAllProducts, getCategories } from '../services/productService';
import { useStore } from '../context/StoreContext';
import { formatCategoryLabel, formatCurrency } from '../utils/storeUtils';

export function AboutPage() {
  const { cartCount, wishlistItems, compareItems, enquiries } = useStore();
  const [productCount, setProductCount] = useState<number | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<{ min: number; max: number } | null>(
    null
  );

  useEffect(() => {
    let active = true;
    Promise.all([getAllProducts(), getCategories()])
      .then(([products, cats]) => {
        if (!active) return;
        setProductCount(products.length);
        setCategories(cats);
        if (products.length > 0) {
          const prices = products.map((p) => p.price);
          setPriceRange({ min: Math.min(...prices), max: Math.max(...prices) });
        }
      })
      .catch(() => {
        // Leave counts unavailable gracefully
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-[1360px] px-5 pt-10 sm:px-8">
      <div className="max-w-3xl border-b border-[#232834] pb-10">
        <p className="text-xs font-medium text-[#8C96A8]">
          Project scope · Service & installation guidance
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F3F5F8] sm:text-4xl">
          About DigiTech Industrial MiniShop
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#B2BAC8]">
          DigiTech Industrial MiniShop is a responsive, frontend-only e-commerce
          demonstration inspired by industrial and technical supply procurement.
          Every product, price, image, category, and rating shown across this
          application comes directly from the public Fake Store API.
        </p>
      </div>

      {/* Read-Only Product & Session Overview */}
      <section className="py-12">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F3F5F8]">
              Read-Only Catalogue Overview
            </h2>
            <p className="mt-1 text-xs text-[#8C96A8]">
              Live summary derived from Fake Store API and this browser’s local
              storage. No inventory editing or backend administration is included.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-[#232834] bg-[#12151C] p-5">
            <p className="text-xs text-[#8C96A8]">API Products Loaded</p>
            <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#F3F5F8]">
              {productCount !== null ? productCount : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-[#232834] bg-[#12151C] p-5">
            <p className="text-xs text-[#8C96A8]">Dynamic Categories</p>
            <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#F3F5F8]">
              {categories.length > 0 ? categories.length : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-[#232834] bg-[#12151C] p-5">
            <p className="text-xs text-[#8C96A8]">Catalogue Price Band</p>
            <p className="mt-2 font-mono text-lg font-medium tabular-nums text-[#E5A93B]">
              {priceRange
                ? `${formatCurrency(priceRange.min)} – ${formatCurrency(priceRange.max)}`
                : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-[#232834] bg-[#12151C] p-5">
            <p className="text-xs text-[#8C96A8]">Saved Demo Enquiries</p>
            <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-[#F3F5F8]">
              {enquiries.length}
            </p>
          </div>
        </div>

        {categories.length > 0 && (
          <p className="mt-4 text-xs text-[#8C96A8]">
            Active API categories:{' '}
            {categories.map((c) => formatCategoryLabel(c)).join(' · ')} · Local
            session: {cartCount} in cart, {compareItems.length} in compare,{' '}
            {wishlistItems.length} saved.
          </p>
        )}
      </section>

      {/* Service & Installation Information */}
      <section className="border-t border-[#232834] py-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#F3F5F8]">
              Service & Installation Support
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#B2BAC8]">
              In a full company-approved deployment, DigiTech Solutions can
              extend this storefront with verified installation scheduling,
              on-site commissioning, and technical support routing.
            </p>
            <Link
              to="/enquiry"
              className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-[#E5A93B] px-5 text-sm font-semibold text-[#0A0C10] hover:bg-[#F0BA52]"
            >
              <span>Try Demo Service Enquiry</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-lg border border-[#232834] bg-[#12151C] p-6">
              <p className="font-mono text-xs text-[#8C96A8]">01.</p>
              <h3 className="mt-2 font-display text-base font-semibold text-[#F3F5F8]">
                Installation Requests
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8C96A8]">
                Customers select “Installation Consultation” on the enquiry page
                to describe site access, quantities, and preferred dates.
              </p>
            </div>
            <div className="rounded-lg border border-[#232834] bg-[#12151C] p-6">
              <p className="font-mono text-xs text-[#8C96A8]">02.</p>
              <h3 className="mt-2 font-display text-base font-semibold text-[#F3F5F8]">
                Technical Assistance
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8C96A8]">
                Product information panels stay faithful to actual supplier
                fields; future phases can connect official PDF datasheets and
                compatibility rules.
              </p>
            </div>
            <div className="rounded-lg border border-[#232834] bg-[#12151C] p-6">
              <p className="font-mono text-xs text-[#8C96A8]">03.</p>
              <h3 className="mt-2 font-display text-base font-semibold text-[#F3F5F8]">
                Service Layer Isolation
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8C96A8]">
                All four Fake Store API endpoints live inside a single service
                module so a company backend can later replace the data source
                without rebuilding the UI.
              </p>
            </div>
            <div className="rounded-lg border border-[#232834] bg-[#12151C] p-6">
              <p className="font-mono text-xs text-[#8C96A8]">04.</p>
              <h3 className="mt-2 font-display text-base font-semibold text-[#F3F5F8]">
                Transparent Boundaries
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8C96A8]">
                No real payments, user accounts, live inventory updates, or
                server-side quote submissions occur in this demonstration phase.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
