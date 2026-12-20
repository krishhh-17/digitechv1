import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-[#232834] bg-[#0A0C10]">
      <div className="mx-auto max-w-[1360px] px-5 py-14 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              to="/"
              className="font-display text-lg font-bold tracking-tight text-[#F3F5F8]"
            >
              DigiTech
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#8C96A8]">
              DigiTech Industrial MiniShop is a frontend-only demonstration
              storefront inspired by industrial supply procurement. Product data
              is sourced exclusively from the public Fake Store API and does not
              represent live inventory, verified technical specs, or payment
              processing.
            </p>
          </div>

          <div className="md:col-span-3 md:col-start-7">
            <h3 className="font-display text-sm font-semibold text-[#F3F5F8]">
              Storefront
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#8C96A8]">
              <li>
                <Link to="/products" className="transition-colors hover:text-[#F3F5F8]">
                  Full Catalogue
                </Link>
              </li>
              <li>
                <Link to="/compare" className="transition-colors hover:text-[#F3F5F8]">
                  Compare Products
                </Link>
              </li>
              <li>
                <Link to="/enquiry" className="transition-colors hover:text-[#F3F5F8]">
                  Quotation Enquiry
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition-colors hover:text-[#F3F5F8]">
                  About & Service
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-display text-sm font-semibold text-[#F3F5F8]">
              Data & Scope
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#8C96A8]">
              <li>
                <a
                  href="https://fakestoreapi.com/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-[#F3F5F8]"
                >
                  Fake Store API Docs
                </a>
              </li>
              <li>Browser localStorage persistence</li>
              <li>No backend, login, or live payments</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[#232834] pt-6 text-xs text-[#8C96A8] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} DigiTech Industrial MiniShop · Frontend
            Demonstration
          </p>
          <p>All product names, prices, and ratings originate from Fake Store API.</p>
        </div>
      </div>
    </footer>
  );
}
