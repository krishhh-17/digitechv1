import { ButtonLink } from '../components/ui/Button';

const FOLDER_STRUCTURE = `src/
├── app/                # App.tsx shell & routes.tsx
├── components/
│   ├── ui/             # Button, Badge, SectionHeading, Skeletons, StudioImage, ToastBanner
│   ├── layout/         # Navbar, MegaMenu, MobileNavDrawer, Footer
│   ├── home/           # HeroShowcase, UpgradeFinder, CategoryShowcase, FeaturedProducts,
│   │                   # SpotlightBand, ComparePreview, EnquiryWorkflow, ResourcesSection
│   ├── product/        # ProductCard, ProductGrid
│   ├── cart/           # CartDrawer, CartItemRow
│   └── admin/          # AdminGuard, AdminLayout, ImageUploader, SpecsEditor
├── context/            # StoreContext (localStorage) & AdminAuthContext
├── data/               # navigation.ts, advisorData.ts
├── hooks/              # useProducts.ts, useDebounce.ts
├── pages/              # Storefront pages & admin/* protected views
├── services/           # apiClient, productService, enquiryService, authService, adminService
├── styles/             # index.css
├── types/              # store.ts
└── utils/              # storeUtils.ts`;

export function AboutPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
          About DigiTech
        </h1>
        <p className="mt-4 text-[17px] leading-relaxed text-[#475569]">
          DigiTech is a full-stack product catalogue and quotation request
          platform powered by React, Express, MongoDB, and Cloudinary. Visitors
          can browse active listings, compare specifications side by side, and
          submit verified quotation enquiries.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink to="/products" variant="primary" size="md">
            Browse catalogue
          </ButtonLink>
          <ButtonLink to="/enquiry" variant="secondary" size="md">
            Request a quote
          </ButtonLink>
        </div>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-10 border-t border-[#E2E8F0] pt-12 md:grid-cols-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Managed on the server
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Product records, categories, Cloudinary media assets, quotation
            totals, and role-protected admin workflows run against the DigiTech
            API and MongoDB.
          </p>
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Kept in this browser
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Shopping cart quantities, up to three comparison picks, saved items,
            and submitted reference IDs persist in localStorage between visits.
          </p>
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Quotation-first workflow
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Online card payment is intentionally omitted. Enquiries record
            immutable line-item snapshots for sales review and quote follow-up.
          </p>
        </div>
      </div>

      <section className="mt-16 border-t border-[#E2E8F0] pt-12">
        <h2 className="font-display text-xl font-bold text-[#0F172A]">
          Frontend structure
        </h2>
        <pre className="mt-4 overflow-x-auto rounded-lg bg-[#0F172A] p-6 text-xs leading-relaxed text-slate-200">
          {FOLDER_STRUCTURE}
        </pre>
      </section>
    </div>
  );
}
