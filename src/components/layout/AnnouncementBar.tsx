import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, Globe } from 'lucide-react';

export function AnnouncementBar() {
  return (
    <div className="bg-[#0B1220] text-white">
      <div className="mx-auto flex h-9 max-w-[1360px] items-center justify-between gap-4 px-5 text-xs sm:px-8">
        <div className="flex items-center gap-5 overflow-hidden">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-white/90">
            <Truck className="h-3.5 w-3.5 text-[#00A3E0]" aria-hidden="true" />
            <span>Free shipping on qualifying demo orders</span>
          </span>
          <span className="hidden items-center gap-1.5 whitespace-nowrap text-white/75 md:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 text-[#00A3E0]" aria-hidden="true" />
            <span>100% compatibility-first procurement demo</span>
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <Link
            to="/about"
            className="hidden text-white/80 transition-colors hover:text-white sm:inline"
          >
            Help & Support
          </Link>
          <span className="inline-flex items-center gap-1 text-white/70">
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>EN / USD</span>
          </span>
        </div>
      </div>
    </div>
  );
}
