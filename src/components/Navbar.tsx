import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Shop', end: false },
  { to: '/compare', label: 'Compare', end: false },
  { to: '/enquiry', label: 'Enquiry', end: false },
  { to: '/about', label: 'About', end: false },
];

export function Navbar() {
  const { cartCount, compareItems, openCart } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[#232834] bg-[#0A0C10]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single text-element wordmark */}
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-[#F3F5F8] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          DigiTech
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative py-1 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  isActive
                    ? 'text-[#F3F5F8] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-[#E5A93B]'
                    : 'text-[#8C96A8] hover:text-[#F3F5F8]'
                }`
              }
            >
              {item.label}
              {item.to === '/compare' && compareItems.length > 0 && (
                <span className="ml-1.5 font-mono text-xs tabular-nums text-[#E5A93B]">
                  ({compareItems.length})
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open shopping cart with ${cartCount} item${cartCount === 1 ? '' : 's'}`}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#E5A93B] px-4 text-sm font-semibold text-[#0A0C10] transition-colors duration-150 hover:bg-[#F0BA52] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A93B]"
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Cart</span>
            <span className="font-mono text-xs font-medium tabular-nums">
              ({cartCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#232834] text-[#F3F5F8] transition-colors hover:bg-[#181C25] md:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-b border-[#232834] bg-[#0F1218] px-5 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center justify-between rounded-md px-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#181C25] text-[#E5A93B]'
                      : 'text-[#B2BAC8] hover:bg-[#181C25] hover:text-[#F3F5F8]'
                  }`
                }
              >
                <span>{item.label}</span>
                {item.to === '/compare' && compareItems.length > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#E5A93B]">
                    {compareItems.length} / 3
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
