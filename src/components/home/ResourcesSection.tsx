import { Link } from 'react-router-dom';

export function ResourcesSection() {
  return (
    <section
      aria-labelledby="scope-heading"
      className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2
            id="scope-heading"
            className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
          >
            Catalogue and enquiry scope
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-[#475569]">
            Products, categories, and quotation requests are backed by the
            DigiTech API and MongoDB. Shopping cart, comparison picks, and saved
            items remain stored in your browser.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
          <div className="border-t border-[#E2E8F0] pt-5">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              Platform architecture
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Review how the storefront, API client, and protected admin portal
              work together.
            </p>
            <Link
              to="/about"
              className="mt-4 inline-block text-sm font-medium text-[#0070B8] underline underline-offset-4 hover:text-[#005A94]"
            >
              Read about page
            </Link>
          </div>

          <div className="border-t border-[#E2E8F0] pt-5">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              Staff admin portal
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Authorized editors and administrators can manage products, upload
              images, and process customer enquiries.
            </p>
            <Link
              to="/admin"
              className="mt-4 inline-block text-sm font-medium text-[#0070B8] underline underline-offset-4 hover:text-[#005A94]"
            >
              Open admin panel
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
