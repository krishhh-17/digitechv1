import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Briefcase,
  CheckSquare,
  Contact,
  CreditCard,
  ExternalLink,
  FileText,
  FolderTree,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Users,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';

const ADMIN_NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package, end: false },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree, end: false },
  { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox, end: false },
  { to: '/admin/crm', label: 'CRM Pipeline', icon: Briefcase, end: true },
  { to: '/admin/crm/customers', label: 'Customers', icon: Contact, end: false },
  { to: '/admin/crm/tasks', label: 'CRM Tasks', icon: CheckSquare, end: false },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard, end: false },
  { to: '/admin/pages', label: 'Pages (CMS)', icon: FileText, end: false },
  { to: '/admin/users', label: 'Users', icon: Users, end: false },
  { to: '/admin/diagnostics', label: 'Diagnostics', icon: Activity, end: false },
];

export function AdminLayout() {
  const { user, logout } = useAdminAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Admin navigation" className="space-y-1">
      {ADMIN_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-[#EEF6FC] text-[#0070B8]'
                : 'text-[#334155] hover:bg-[#F5F7FA] hover:text-[#0F172A]'
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] text-[#111827]">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[#E2E8F0] bg-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-5">
          <Link
            to="/admin"
            className="font-display text-lg font-bold tracking-tight text-[#0F172A]"
          >
            DigiTech Admin
          </Link>
          <span className="rounded bg-[#EEF6FC] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#0070B8]">
            {user?.role ?? 'staff'}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5">
          {renderNavLinks()}
        </div>

        <div className="border-t border-[#E2E8F0] p-4">
          <div className="mb-3">
            <p className="truncate text-sm font-semibold text-[#0F172A]">
              {user?.name}
            </p>
            <p className="truncate text-xs text-[#64748B]">{user?.email}</p>
          </div>
          <div className="flex flex-col gap-2">
            <Link
              to="/"
              className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F5F7FA]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View storefront</span>
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#334155] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#CBD5E1] text-[#0F172A]"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <Link
              to="/admin"
              className="font-display text-base font-bold text-[#0F172A]"
            >
              DigiTech Admin
            </Link>
          </div>
          <span className="rounded bg-[#EEF6FC] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#0070B8]">
            {user?.role ?? 'staff'}
          </span>
        </header>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <button
              type="button"
              aria-label="Close admin menu"
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#0F172A]/40"
            />
            <aside className="relative z-10 flex h-full w-64 flex-col bg-white shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
                <span className="font-display text-base font-bold text-[#0F172A]">
                  Menu
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close admin menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#CBD5E1]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-5">
                {renderNavLinks(() => setMobileOpen(false))}
              </div>
              <div className="border-t border-[#E2E8F0] p-4 space-y-2">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-9 items-center justify-center gap-2 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View storefront</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
