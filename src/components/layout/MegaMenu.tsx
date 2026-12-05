import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { NavItem } from '../../data/navigation';
import { Badge } from '../ui/Badge';

interface MegaMenuProps {
  item: NavItem;
  onClose: () => void;
}

export function MegaMenu({ item, onClose }: MegaMenuProps) {
  if (!item.megaMenu) return null;

  const { featuredTitle, featuredCopy, featuredCta, featuredTo, columns } =
    item.megaMenu;

  return (
    <div
      className="animate-fade-slide-down absolute left-0 right-0 top-full z-50 border-b border-[#DCE2EA] bg-white shadow-xl"
      role="region"
      aria-label={`${item.label} menu`}
    >
      <div className="mx-auto grid max-w-[1360px] grid-cols-12 gap-8 px-5 py-8 sm:px-8">
        <div className="col-span-8 grid grid-cols-2 gap-8">
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-[#6B7280]">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      onClick={onClose}
                      className="group block rounded-lg p-2 -mx-2 transition-colors hover:bg-[#F4F6F9]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#111827] group-hover:text-[#0077C8]">
                          {link.label}
                        </span>
                        {link.badge && <Badge tone="blue">{link.badge}</Badge>}
                      </div>
                      {link.description && (
                        <p className="mt-0.5 text-xs text-[#6B7280]">
                          {link.description}
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="col-span-4 flex flex-col justify-between rounded-xl bg-gradient-to-br from-[#0B1220] to-[#162238] p-6 text-white">
          <div>
            <Badge tone="cyan">Featured</Badge>
            <h4 className="mt-3 font-display text-lg font-bold">
              {featuredTitle}
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-white/75">
              {featuredCopy}
            </p>
          </div>
          <Link
            to={featuredTo}
            onClick={onClose}
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#00A3E0] transition-colors hover:text-white"
          >
            <span>{featuredCta}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
