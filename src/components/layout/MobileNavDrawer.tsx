import { Link } from 'react-router-dom';
import { ChevronRight, Search } from 'lucide-react';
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
    <div className="border-b border-[#DCE2EA] bg-white px-5 py-4 shadow-lg lg:hidden">
      <form onSubmit={onSearchSubmit} className="relative mb-4">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search products, drives, gear..."
          className="h-10 w-full rounded-md border border-[#DCE2EA] bg-[#F4F6F9] pl-9 pr-3 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#0077C8] focus:bg-white focus:outline-none"
        />
      </form>

      <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[#EAEEF3]">
        {PRIMARY_NAV_ITEMS.map((item) => (
          <Link
            key={item.id}
            to={item.to}
            onClick={onClose}
            className="flex min-h-[46px] items-center justify-between text-sm font-semibold text-[#111827] transition-colors hover:text-[#0077C8]"
          >
            <span className="flex items-center gap-2">
              {item.label}
              {item.id === 'compare' && compareCount > 0 && (
                <span className="rounded-full bg-[#EBF5FC] px-2 py-0.5 font-mono text-xs text-[#0077C8]">
                  {compareCount}/3
                </span>
              )}
            </span>
            <ChevronRight className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </div>
  );
}
