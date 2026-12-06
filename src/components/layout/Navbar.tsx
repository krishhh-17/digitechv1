import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  GitCompareArrows,
  Menu,
  Search,
  ShoppingCart,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { PRIMARY_NAV_ITEMS } from '../../data/navigation';
import { AnnouncementBar } from './AnnouncementBar';
import { MegaMenu } from './MegaMenu';
import { MobileNavDrawer } from './MobileNavDrawer';

export function Navbar() {
  const { cartCount, compareItems, openCart } = useStore();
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
      <AnnouncementBar />

      <header className="relative h-16 border-b border-[#DCE2EA] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-4 px-5 sm:px-8">
          {/* Brand Wordmark */}
          <Link
            to="/"
            className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[#0B1220] whitespace-nowrap shrink-0"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#0077C8] text-xs font-black text-white">
              D
            </span>
            <span>
              digitech<span className="text-[#0077C8]">.</span>
            </span>
          </Link>

          {/* Desktop Primary Nav with Mega Menu triggers */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 lg:flex"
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
                  <Link
                    to={item.to}
                    className={`inline-flex h-10 items-center gap-1 rounded-md px-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                      isOpen
                        ? 'bg-[#EBF5FC] text-[#0077C8]'
                        : 'text-[#1F2937] hover:bg-[#F4F6F9] hover:text-[#0077C8]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {hasMenu && (
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-150 ${
                          isOpen ? 'rotate-180 text-[#0077C8]' : 'text-[#6B7280]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    {item.id === 'compare' && compareItems.length > 0 && (
                      <span className="ml-0.5 rounded-full bg-[#EBF5FC] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#0077C8]">
                        {compareItems.length}
                      </span>
                    )}
                  </Link>
                </div>
              );
            })}
          </nav>

          {/* Search & Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <form
              onSubmit={handleSearchSubmit}
              className="relative hidden w-56 xl:block"
            >
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="h-9 w-full rounded-full border border-[#DCE2EA] bg-[#F4F6F9] pl-9 pr-3 text-sm text-[#111827] placeholder:text-[#6B7280] transition-colors focus:border-[#0077C8] focus:bg-white focus:outline-none"
              />
            </form>

            <Link
              to="/compare"
              aria-label={`Compare products (${compareItems.length} selected)`}
              className="relative hidden h-10 w-10 items-center justify-center rounded-md border border-[#DCE2EA] text-[#374151] transition-colors hover:border-[#0077C8] hover:text-[#0077C8] sm:inline-flex"
            >
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
              {compareItems.length > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#0B1220] px-1 font-mono text-[10px] font-bold text-white">
                  {compareItems.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Open shopping cart with ${cartCount} item${cartCount === 1 ? '' : 's'}`}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#0077C8] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#005FA3] whitespace-nowrap cursor-pointer"
            >
              <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 font-mono text-xs tabular-nums">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#DCE2EA] text-[#111827] hover:bg-[#F4F6F9] lg:hidden cursor-pointer"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Desktop Mega Menu */}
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
