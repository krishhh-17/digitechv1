import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, RefreshCw, Search, X } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import {
  getAdminPaymentById,
  getAdminPayments,
} from '../../services/adminService';
import { formatPaymentCurrency } from '../../services/paymentService';
import type {
  AdminPayment,
  PaginationMeta,
  PaymentMode,
  PaymentStatus,
} from '../../types/store';
import { Button } from '../../components/ui/Button';

const STATUS_TABS: { value: PaymentStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'created', label: 'Created' },
  { value: 'authorized', label: 'Authorized' },
  { value: 'captured', label: 'Captured' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
];

const PAYMENT_STATUS_BADGE: Record<PaymentStatus, string> = {
  created: 'bg-slate-100 text-slate-700',
  authorized: 'bg-[#EEF6FC] text-[#0070B8]',
  captured: 'bg-emerald-50 text-emerald-800',
  failed: 'bg-red-50 text-red-700',
  refunded: 'bg-purple-50 text-purple-800',
};

const MODE_BADGE: Record<PaymentMode, string> = {
  mock: 'bg-amber-50 text-amber-800',
  live: 'bg-emerald-50 text-emerald-800',
};

export function AdminPaymentsPage() {
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'all'>('all');
  const [modeFilter, setModeFilter] = useState<PaymentMode | 'all'>('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedPayment, setSelectedPayment] = useState<AdminPayment | null>(
    null
  );
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminPayments({
        status: statusFilter,
        mode: modeFilter,
        search: debouncedSearch || undefined,
        page,
        limit: 20,
      });
      setPayments(res.payments ?? []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load payments.'
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, modeFilter, debouncedSearch, page]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const openDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const detail = await getAdminPaymentById(id);
      setSelectedPayment(detail);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : 'Could not load payment details.'
      );
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDetail = () => {
    setSelectedPayment(null);
    setDetailError(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            Payments
          </h1>
        </div>

        <Button
          variant="secondary"
          size="md"
          disabled={loading}
          onClick={() => void loadPayments()}
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh payments</span>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${active
                ? 'bg-[#0070B8] text-white'
                : 'bg-white text-[#334155] hover:bg-[#EEF6FC] hover:text-[#0070B8]'
                }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by reference ID, customer, order ID, or payment ID"
            aria-label="Search payments"
            className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
          />
        </div>

        <select
          value={modeFilter}
          onChange={(e) => {
            setModeFilter(e.target.value as PaymentMode | 'all');
            setPage(1);
          }}
          aria-label="Filter by mode"
          className="h-10 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
        >
          <option value="all">All modes</option>
          <option value="mock">Mock mode</option>
          <option value="live">Live mode</option>
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <AlertCircle
            className="h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {(() => {
          const hasDetail = Boolean(
            selectedPayment || detailLoading || detailError
          );
          return (
            <div className={hasDetail ? 'xl:col-span-7' : 'xl:col-span-12'}>
              {loading ? (
                <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-6">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-12 animate-pulse rounded bg-[#F5F7FA]"
                    />
                  ))}
                </div>
              ) : payments.length === 0 ? (
                <div className="rounded-lg border border-[#E2E8F0] bg-white p-12 text-center">
                  <p className="text-sm text-[#475569]">
                    No payments match the active filters.
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
                  <div className="overflow-x-auto">
                    <table
                      className={`w-full border-collapse text-left text-sm ${
                        hasDetail ? 'min-w-[520px]' : 'min-w-[760px]'
                      }`}
                    >
                      <thead>
                        <tr className="border-b border-[#E2E8F0] bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                          <th className="px-4 py-3">Reference</th>
                          <th className="px-4 py-3">Customer</th>
                          {!hasDetail && (
                            <th className="px-4 py-3">Razorpay IDs</th>
                          )}
                          <th className="px-4 py-3">Amount</th>
                          {!hasDetail && <th className="px-4 py-3">Mode</th>}
                          <th className="px-4 py-3">Status</th>
                          {!hasDetail && <th className="px-4 py-3">Updated</th>}
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {payments.map((payment) => {
                          const isSelected =
                            selectedPayment?._id === payment._id;
                          return (
                            <tr
                              key={payment._id}
                              className={
                                isSelected
                                  ? 'bg-[#EEF6FC]/60'
                                  : 'hover:bg-[#F5F7FA]/60'
                              }
                            >
                              <td className="px-4 py-3 whitespace-nowrap font-semibold tabular-nums text-[#0070B8]">
                                {payment.referenceId}
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-medium text-[#0F172A]">
                                  {payment.customerName}
                                </p>
                                <p className="text-xs text-[#64748B]">
                                  {payment.customerEmail}
                                </p>
                              </td>
                              {!hasDetail && (
                                <td className="px-4 py-3 font-mono text-xs text-[#475569]">
                                  <p>{payment.razorpayOrderId}</p>
                                  {payment.razorpayPaymentId && (
                                    <p className="text-[#64748B]">
                                      {payment.razorpayPaymentId}
                                    </p>
                                  )}
                                </td>
                              )}
                              <td className="px-4 py-3 whitespace-nowrap font-semibold tabular-nums text-[#0F172A]">
                                <span>
                                  {formatPaymentCurrency(
                                    payment.amount,
                                    payment.currency
                                  )}
                                </span>
                                <span className="ml-1.5 text-[11px] font-medium text-[#64748B]">
                                  {payment.currency}
                                </span>
                              </td>
                              {!hasDetail && (
                                <td className="px-4 py-3">
                                  <span
                                    className={`inline-block rounded px-2 py-0.5 text-xs font-medium capitalize ${MODE_BADGE[payment.mode]}`}
                                  >
                                    {payment.mode}
                                  </span>
                                </td>
                              )}
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-block rounded px-2 py-0.5 text-xs font-medium capitalize ${PAYMENT_STATUS_BADGE[payment.status]}`}
                                >
                                  {payment.status}
                                </span>
                              </td>
                              {!hasDetail && (
                                <td className="px-4 py-3 text-xs tabular-nums text-[#64748B]">
                                  {new Date(payment.updatedAt).toLocaleString()}
                                </td>
                              )}
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => void openDetail(payment._id)}
                                  className="text-xs font-medium text-[#0070B8] hover:text-[#005A94] cursor-pointer"
                                >
                                  Inspect
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-3 text-xs text-[#475569]">
                      <span className="tabular-nums">
                        Page {pagination.page} of {pagination.totalPages} (
                        {pagination.total})
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={pagination.page <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          Previous
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={pagination.page >= pagination.totalPages}
                          onClick={() =>
                            setPage((p) =>
                              Math.min(pagination.totalPages, p + 1)
                            )
                          }
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {(selectedPayment || detailLoading || detailError) && (
          <div className="xl:col-span-5">
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-6">
              {detailLoading ? (
                <div className="space-y-4">
                  <div className="h-6 w-40 animate-pulse rounded bg-[#F5F7FA]" />
                  <div className="h-32 animate-pulse rounded bg-[#F5F7FA]" />
                </div>
              ) : detailError && !selectedPayment ? (
                <div className="flex items-start justify-between gap-3">
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 text-sm text-red-700"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                      aria-hidden="true"
                    />
                    <span>{detailError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={closeDetail}
                    aria-label="Close payment detail"
                    className="rounded p-1 text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#0F172A] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ) : selectedPayment ? (
                <div className="space-y-6">
                  <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                    <div>
                      <p className="text-xs font-semibold tabular-nums text-[#0070B8]">
                        {selectedPayment.referenceId}
                      </p>
                      <h2 className="mt-0.5 font-display text-lg font-bold text-[#0F172A]">
                        {selectedPayment.customerName}
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        {selectedPayment.customerEmail}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium capitalize ${PAYMENT_STATUS_BADGE[selectedPayment.status]}`}
                        >
                          {selectedPayment.status}
                        </span>
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium capitalize ${MODE_BADGE[selectedPayment.mode]}`}
                        >
                          {selectedPayment.mode} mode
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={closeDetail}
                      aria-label="Close payment detail"
                      className="rounded p-1 text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#0F172A] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <dl className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#64748B]">Amount</dt>
                      <dd className="font-semibold tabular-nums text-[#0F172A]">
                        {formatPaymentCurrency(
                          selectedPayment.amount,
                          selectedPayment.currency
                        )}{' '}
                        ({selectedPayment.currency})
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#64748B]">Razorpay order ID</dt>
                      <dd className="font-mono text-[#0F172A]">
                        {selectedPayment.razorpayOrderId}
                      </dd>
                    </div>
                    {selectedPayment.razorpayPaymentId && (
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[#64748B]">Razorpay payment ID</dt>
                        <dd className="font-mono text-[#0F172A]">
                          {selectedPayment.razorpayPaymentId}
                        </dd>
                      </div>
                    )}
                    {selectedPayment.method && (
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[#64748B]">Method</dt>
                        <dd className="capitalize text-[#0F172A]">
                          {selectedPayment.method}
                        </dd>
                      </div>
                    )}
                    {selectedPayment.paidAt && (
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[#64748B]">Paid at</dt>
                        <dd className="tabular-nums text-[#0F172A]">
                          {new Date(selectedPayment.paidAt).toLocaleString()}
                        </dd>
                      </div>
                    )}
                    {selectedPayment.refundId && (
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[#64748B]">Refund ID</dt>
                        <dd className="font-mono text-[#0F172A]">
                          {selectedPayment.refundId}
                        </dd>
                      </div>
                    )}
                    {(selectedPayment.refundedAmountPaise ?? 0) > 0 && (
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-[#64748B]">Refunded amount</dt>
                        <dd className="tabular-nums text-[#0F172A]">
                          {formatPaymentCurrency(
                            (selectedPayment.refundedAmountPaise ?? 0) / 100,
                            selectedPayment.currency
                          )}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {(selectedPayment.failureCode ||
                    selectedPayment.failureDescription) && (
                      <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                        <p className="font-semibold">Failure details</p>
                        <p className="mt-1">
                          {selectedPayment.failureCode
                            ? `${selectedPayment.failureCode}: `
                            : ''}
                          {selectedPayment.failureDescription ||
                            'Payment failed.'}
                        </p>
                      </div>
                    )}

                  <div className="border-t border-[#E2E8F0] pt-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      Webhook audit log ({selectedPayment.webhookEvents?.length ?? 0})
                    </h3>
                    {!selectedPayment.webhookEvents ||
                      selectedPayment.webhookEvents.length === 0 ? (
                      <p className="mt-2 text-xs text-[#64748B]">
                        No webhook events recorded yet for this order.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-2.5">
                        {selectedPayment.webhookEvents.map((ev, idx) => (
                          <li
                            key={`${ev.payloadHash}-${idx}`}
                            className="rounded-md border border-[#E2E8F0] bg-[#F5F7FA] p-3 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-[#0F172A]">
                                {ev.event}
                              </span>
                              <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium capitalize text-[#334155]">
                                {ev.status}
                              </span>
                            </div>
                            <div className="mt-1.5 space-y-0.5 text-[11px] text-[#64748B]">
                              <p>
                                Received:{' '}
                                {new Date(ev.receivedAt).toLocaleString()}
                              </p>
                              {ev.eventId && (
                                <p className="font-mono">
                                  Event ID: {ev.eventId}
                                </p>
                              )}
                              {ev.paymentId && (
                                <p className="font-mono">
                                  Payment ID: {ev.paymentId}
                                </p>
                              )}
                              <p className="truncate font-mono">
                                Hash: {ev.payloadHash}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
