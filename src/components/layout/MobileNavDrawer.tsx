import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { PRIMARY_NAV_ITEMS } from '../../data/navigation';

interface MobileNavDrawerProps {
  isOpen: boolean;
  compareCount: number;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function MobileNavDrawer({
  isOpen,
  compareCount,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onClose,
}: MobileNavDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="border-b border-[#E2E8F0] bg-white px-5 py-4 lg:hidden">
      <form onSubmit={onSearchSubmit} className="relative mb-3">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
          aria-hidden="true"
        />
        <input
          id="mobile-search"
          name="search"
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search catalogue"
          aria-label="Search catalogue"
          className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 text-[15px] text-[#111827] placeholder:text-[#64748B] focus:border-[#0070B8] focus:outline-none"
        />
      </form>

      <nav
        aria-label="Mobile navigation"
        className="flex flex-col divide-y divide-[#E2E8F0]"
      >
        {PRIMARY_NAV_ITEMS.map((item) => (
          <Link
            key={item.id}
            to={item.to}
            onClick={onClose}
            className="flex min-h-[46px] items-center justify-between text-[15px] font-medium text-[#0F172A] transition-colors hover:text-[#0070B8]"
          >
            <span>{item.label}</span>
            {item.id === 'compare' && compareCount > 0 && (
              <span className="text-sm tabular-nums text-[#0070B8]">
                {compareCount} / 3
              </span>
            )}
          </Link>
        ))}
      </nav>
    </div>
  );
}
