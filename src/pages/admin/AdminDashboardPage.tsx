import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { getDashboard } from '../../services/adminService';
import type { AdminDashboardData, EnquiryStatus } from '../../types/store';
import { formatCurrency } from '../../utils/storeUtils';
import { Button, ButtonLink } from '../../components/ui/Button';

const STATUS_LABELS: Record<EnquiryStatus, string> = {
  new: 'New',
  reviewing: 'Reviewing',
  quoted: 'Quoted',
  won: 'Won',
  closed: 'Closed',
};

const STATUS_BADGE: Record<EnquiryStatus, string> = {
  new: 'bg-[#EEF6FC] text-[#0070B8]',
  reviewing: 'bg-amber-50 text-amber-800',
  quoted: 'bg-indigo-50 text-indigo-800',
  won: 'bg-emerald-50 text-emerald-800',
  closed: 'bg-slate-100 text-slate-700',
};

export function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getDashboard();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load dashboard KPIs.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded bg-white" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-lg border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center">
        <AlertCircle
          className="mx-auto h-7 w-7 text-[#0070B8]"
          aria-hidden="true"
        />
        <h1 className="mt-3 font-display text-lg font-bold text-[#0F172A]">
          Could not load dashboard
        </h1>
        <p className="mt-1 text-sm text-[#475569]">{error}</p>
        <Button onClick={() => void load()} className="mt-5">
          Retry dashboard
        </Button>
      </div>
    );
  }

  const { kpis, enquiryBreakdown, recentEnquiries } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            Overview
          </h1>
        </div>
        <div className="flex gap-2">
          <ButtonLink to="/admin/products/new" size="sm">
            Add product
          </ButtonLink>
          <ButtonLink to="/admin/enquiries" variant="secondary" size="sm">
            View enquiries
          </ButtonLink>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
            Active products
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A]">
            {kpis.activeProducts}
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#475569]">
            {kpis.totalProducts} total · {kpis.outOfStockCount} out of stock
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
            Active categories
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A]">
            {kpis.activeCategories}
          </p>
          <p className="mt-1 text-xs text-[#475569]">
            Published storefront groups
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
            New enquiries
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0070B8]">
            {kpis.newEnquiries}
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#475569]">
            {kpis.totalEnquiries} total requests
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
            Quoted pipeline
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#0F172A]">
            {formatCurrency(kpis.quotedValue ?? 0)}
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#475569]">
            {kpis.quotedEnquiries} quoted enquiries
          </p>
        </div>

        <Link
          to="/admin/payments"
          className="rounded-lg border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#0070B8]"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
            Captured payments
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-emerald-700">
            {formatCurrency(kpis.paidRevenue ?? 0)}
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#475569]">
            {kpis.paidPaymentsCount ?? 0} captured payments
          </p>
        </Link>
      </div>

      <div className="rounded-lg border border-[#E2E8F0] bg-white p-6">
        <h2 className="font-display text-base font-bold text-[#0F172A]">
          Enquiries by status
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(Object.keys(STATUS_LABELS) as EnquiryStatus[]).map((status) => (
            <Link
              key={status}
              to={`/admin/enquiries?status=${status}`}
              className="rounded-md border border-[#E2E8F0] bg-[#F5F7FA]/60 px-4 py-3 transition-colors hover:border-[#0070B8]"
            >
              <span
                className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[status]}`}
              >
                {STATUS_LABELS[status]}
              </span>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0F172A]">
                {enquiryBreakdown?.[status] ?? 0}
              </p>
            </Link>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-[#E2E8F0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Recent enquiries
          </h2>
          <Link
            to="/admin/enquiries"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0070B8] hover:text-[#005A94]"
          >
            <span>All enquiries</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {recentEnquiries.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-[#64748B]">
            No enquiries submitted yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  <th className="px-6 py-3">Reference</th>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Total</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {recentEnquiries.map((enq) => (
                  <tr key={enq._id} className="hover:bg-[#F5F7FA]/60">
                    <td className="px-6 py-3.5 font-semibold tabular-nums text-[#0070B8]">
                      {enq.referenceId}
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-[#0F172A]">
                        {enq.fullName}
                      </p>
                      <p className="text-xs text-[#64748B]">{enq.email}</p>
                    </td>
                    <td className="px-6 py-3.5 text-[#475569]">
                      {enq.requestType}
                    </td>
                    <td className="px-6 py-3.5 font-semibold tabular-nums text-[#0F172A]">
                      {formatCurrency(enq.totalAmount)}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[enq.status]}`}
                      >
                        {STATUS_LABELS[enq.status]}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Link
                        to={`/admin/enquiries?selected=${encodeURIComponent(enq._id)}`}
                        className="text-xs font-medium text-[#0070B8] hover:text-[#005A94]"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
