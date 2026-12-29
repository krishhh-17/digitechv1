import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, Search, User, X } from 'lucide-react';
import { useCustomerAuth } from '../../context/CustomerAuthContext';
import { useStore } from '../../context/StoreContext';
import { PRIMARY_NAV_ITEMS } from '../../data/navigation';
import { MegaMenu } from './MegaMenu';
import { MobileNavDrawer } from './MobileNavDrawer';

export function Navbar() {
  const { cartCount, compareItems, openCart } = useStore();
  const { customer } = useCustomerAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
    setActiveMenuId(null);
  }, [location.pathname, location.search]);

  const activeMenuItem =
    PRIMARY_NAV_ITEMS.find((item) => item.id === activeMenuId) ?? null;

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/products');
    }
    setMobileOpen(false);
  };

  return (
    <div
      className="sticky top-0 z-40"
      onMouseLeave={() => setActiveMenuId(null)}
    >
      <header className="relative h-16 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between gap-6 px-5 sm:px-8">
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            DigiTech
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 lg:flex"
          >
            {PRIMARY_NAV_ITEMS.map((item) => {
              const hasMenu = Boolean(item.megaMenu);
              const isOpen = activeMenuId === item.id;
              return (
                <div
                  key={item.id}
                  className="relative"
                  onMouseEnter={() =>
                    hasMenu ? setActiveMenuId(item.id) : setActiveMenuId(null)
                  }
                >
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `inline-flex items-center gap-1 py-2 text-[15px] font-medium transition-colors whitespace-nowrap ${
                        isActive && item.to === location.pathname
                          ? 'text-[#0070B8]'
                          : isOpen
                            ? 'text-[#0070B8]'
                            : 'text-[#334155] hover:text-[#0F172A]'
                      }`
                    }
                  >
                    <span>{item.label}</span>
                    {hasMenu && (
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-150 ${
                          isOpen ? 'rotate-180 text-[#0070B8]' : 'text-[#64748B]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    {item.id === 'compare' && compareItems.length > 0 && (
                      <span className="ml-0.5 text-sm tabular-nums text-[#0070B8]">
                        ({compareItems.length})
                      </span>
                    )}
                  </NavLink>
                </div>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <form
              onSubmit={handleSearchSubmit}
              className="relative hidden w-52 xl:block"
            >
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="navbar-search"
                name="search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search catalogue"
                aria-label="Search catalogue"
                className="h-9 w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm text-[#111827] placeholder:text-[#64748B] transition-colors focus:border-[#0070B8] focus:outline-none"
              />
            </form>

            <Link
              to={customer ? '/account' : '/login'}
              className="hidden h-10 items-center gap-1.5 rounded-md border border-[#CBD5E1] px-3 text-sm font-medium text-[#334155] transition-colors hover:border-[#0070B8] hover:text-[#0070B8] whitespace-nowrap sm:inline-flex"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span>{customer ? customer.name.split(' ')[0] : 'Sign in'}</span>
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Open cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#0070B8] px-4 text-sm font-medium text-white transition-colors hover:bg-[#005A94] whitespace-nowrap cursor-pointer"
            >
              <span>Open cart</span>
              <span className="tabular-nums text-white/90">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F5F7FA] lg:hidden cursor-pointer"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {activeMenuItem && (
          <MegaMenu
            item={activeMenuItem}
            onClose={() => setActiveMenuId(null)}
          />
        )}
      </header>

      <MobileNavDrawer
        isOpen={mobileOpen}
        compareCount={compareItems.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onClose={() => setMobileOpen(false)}
      />
    </div>
  );
}
