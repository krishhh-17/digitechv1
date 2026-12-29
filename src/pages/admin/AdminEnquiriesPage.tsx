import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Briefcase, Download, Search, Trash2, X } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import {
  deleteAdminEnquiry,
  exportAdminEnquiriesCsv,
  getAdminEnquiries,
  getAdminEnquiryById,
  getAdminUsers,
  updateAdminEnquiry,
} from '../../services/adminService';
import { convertEnquiryToCrmDeal } from '../../services/crmService';
import type {
  AdminEnquiry,
  AdminStaffUser,
  EnquiryPaymentStatus,
  EnquiryStatus,
  PaginationMeta,
} from '../../types/store';
import { formatCurrency, getOptimizedImageUrl } from '../../utils/storeUtils';
import { Button } from '../../components/ui/Button';

const STATUS_TABS: { value: EnquiryStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'quoted', label: 'Quoted' },
  { value: 'won', label: 'Won' },
  { value: 'closed', label: 'Closed' },
];

const REQUEST_TYPES = [
  'all',
  'Quotation Request',
  'Bulk Order Enquiry',
  'Technical Support',
  'Installation Consultation',
];

const STATUS_BADGE: Record<EnquiryStatus, string> = {
  new: 'bg-[#EEF6FC] text-[#0070B8]',
  reviewing: 'bg-amber-50 text-amber-800',
  quoted: 'bg-indigo-50 text-indigo-800',
  won: 'bg-emerald-50 text-emerald-800',
  closed: 'bg-slate-100 text-slate-700',
};

const PAYMENT_STATUS_BADGE: Record<EnquiryPaymentStatus, string> = {
  unpaid: 'bg-slate-100 text-slate-700',
  pending: 'bg-amber-50 text-amber-800',
  paid: 'bg-emerald-50 text-emerald-800',
  failed: 'bg-red-50 text-red-700',
  refunded: 'bg-purple-50 text-purple-800',
};

export function AdminEnquiriesPage() {
  const { isAdmin } = useAdminAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialStatus =
    (searchParams.get('status') as EnquiryStatus | 'all') || 'all';
  const initialSelectedId = searchParams.get('selected') || '';

  const [enquiries, setEnquiries] = useState<AdminEnquiry[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [statusFilter, setStatusFilter] = useState<EnquiryStatus | 'all'>(
    initialStatus
  );
  const [requestTypeFilter, setRequestTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const urlStatus =
      (searchParams.get('status') as EnquiryStatus | 'all') || 'all';
    setStatusFilter(urlStatus);
    setPage(1);
  }, [searchParams]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [selectedEnquiry, setSelectedEnquiry] = useState<AdminEnquiry | null>(
    null
  );
  const [staffUsers, setStaffUsers] = useState<AdminStaffUser[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>('new');
  const [editQuotedAmount, setEditQuotedAmount] = useState('');
  const [editAssignedTo, setEditAssignedTo] = useState('');
  const [newNote, setNewNote] = useState('');
  const [savingDetail, setSavingDetail] = useState(false);
  const [sendingToCrm, setSendingToCrm] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const handleSendToCrm = async (enq: AdminEnquiry) => {
    setSendingToCrm(true);
    setDetailError(null);
    try {
      const res = await convertEnquiryToCrmDeal(enq._id);
      navigate(`/admin/crm/customers?selected=${res.customer._id}`);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : 'Could not convert enquiry to CRM deal.'
      );
    } finally {
      setSendingToCrm(false);
    }
  };

  useEffect(() => {
    getAdminUsers()
      .then(setStaffUsers)
      .catch(() => {
        // Optional assignee list
      });
  }, []);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAdminEnquiries({
        status: statusFilter,
        requestType: requestTypeFilter,
        search: debouncedSearch || undefined,
        page,
        limit: 20,
      });
      setEnquiries(res.enquiries ?? []);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load enquiries.'
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, requestTypeFilter, debouncedSearch, page]);

  useEffect(() => {
    void loadEnquiries();
  }, [loadEnquiries]);

  const openDetail = useCallback(
    async (id: string) => {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const detail = await getAdminEnquiryById(id);
        setSelectedEnquiry(detail);
        setEditStatus(detail.status);
        setEditQuotedAmount(
          detail.quotedAmount !== null && detail.quotedAmount !== undefined
            ? String(detail.quotedAmount)
            : ''
        );
        const assigneeId =
          detail.assignedTo && typeof detail.assignedTo === 'object'
            ? detail.assignedTo._id
            : typeof detail.assignedTo === 'string'
              ? detail.assignedTo
              : '';
        setEditAssignedTo(assigneeId);
        setNewNote('');
      } catch (err) {
        setDetailError(
          err instanceof Error ? err.message : 'Could not load enquiry details.'
        );
      } finally {
        setDetailLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (initialSelectedId) {
      void openDetail(initialSelectedId);
    }
  }, [initialSelectedId, openDetail]);

  const closeDetail = () => {
    setSelectedEnquiry(null);
    setDetailError(null);
    if (searchParams.has('selected')) {
      const next = new URLSearchParams(searchParams);
      next.delete('selected');
      setSearchParams(next, { replace: true });
    }
  };

  const handleSaveDetail = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEnquiry) return;
    setDetailError(null);

    const parsedQuote =
      editQuotedAmount.trim() === '' ? null : Number(editQuotedAmount);
    if (
      parsedQuote !== null &&
      (Number.isNaN(parsedQuote) || parsedQuote < 0)
    ) {
      setDetailError('Quoted amount must be 0 or greater.');
      return;
    }

    setSavingDetail(true);
    try {
      const updated = await updateAdminEnquiry(selectedEnquiry._id, {
        status: editStatus,
        quotedAmount: parsedQuote,
        assignedTo: editAssignedTo || null,
        internalNote: newNote.trim() || undefined,
      });
      setSelectedEnquiry(updated);
      setNewNote('');
      setEnquiries((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : 'Could not update enquiry.'
      );
    } finally {
      setSavingDetail(false);
    }
  };

  const handleDeleteEnquiry = async (enq: AdminEnquiry) => {
    if (!isAdmin) return;
    if (!window.confirm(`Delete enquiry "${enq.referenceId}" permanently?`)) {
      return;
    }
    setDetailError(null);
    setError(null);
    try {
      await deleteAdminEnquiry(enq._id);
      if (selectedEnquiry?._id === enq._id) closeDetail();
      await loadEnquiries();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not delete enquiry.'
      );
    }
  };

  const handleExportCsv = async () => {
    if (!isAdmin) return;
    setError(null);
    setExporting(true);
    try {
      await exportAdminEnquiriesCsv({
        status: statusFilter,
        requestType: requestTypeFilter,
        search: debouncedSearch || undefined,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not export CSV file.'
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            Enquiries
          </h1>
        </div>

        {isAdmin && (
          <Button
            variant="secondary"
            size="md"
            disabled={exporting}
            onClick={() => void handleExportCsv()}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{exporting ? 'Exporting CSV…' : 'Export CSV'}</span>
          </Button>
        )}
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
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                active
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
            placeholder="Search by reference ID, name, company, or email"
            aria-label="Search enquiries"
            className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
          />
        </div>

        <select
          value={requestTypeFilter}
          onChange={(e) => {
            setRequestTypeFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by request type"
          className="h-10 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
        >
          {REQUEST_TYPES.map((type) => (
            <option key={type} value={type}>
              {type === 'all' ? 'All request types' : type}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div
          className={
            selectedEnquiry || detailLoading || detailError
              ? 'xl:col-span-7'
              : 'xl:col-span-12'
          }
        >
          {loading ? (
            <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-6">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded bg-[#F5F7FA]"
                />
              ))}
            </div>
          ) : enquiries.length === 0 ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-12 text-center">
              <p className="text-sm text-[#475569]">
                No enquiries match the active filters.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[660px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      <th className="px-4 py-3">Reference</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {enquiries.map((enq) => {
                      const isSelected = selectedEnquiry?._id === enq._id;
                      return (
                        <tr
                          key={enq._id}
                          className={
                            isSelected
                              ? 'bg-[#EEF6FC]/60'
                              : 'hover:bg-[#F5F7FA]/60'
                          }
                        >
                          <td className="px-4 py-3 font-semibold tabular-nums text-[#0070B8]">
                            {enq.referenceId}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#0F172A]">
                              {enq.fullName}
                            </p>
                            <p className="text-xs text-[#64748B]">
                              {enq.companyName
                                ? `${enq.companyName} · ${enq.email}`
                                : enq.email}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#475569]">
                            {enq.requestType}
                          </td>
                          <td className="px-4 py-3 font-semibold tabular-nums text-[#0F172A]">
                            {formatCurrency(enq.totalAmount)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded px-2 py-0.5 text-xs font-medium capitalize ${STATUS_BADGE[enq.status]}`}
                            >
                              {enq.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {(() => {
                              const ps = enq.paymentStatus ?? 'unpaid';
                              return (
                                <span
                                  className={`inline-block rounded px-2 py-0.5 text-xs font-medium capitalize ${PAYMENT_STATUS_BADGE[ps]}`}
                                >
                                  {ps}
                                </span>
                              );
                            })()}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => void openDetail(enq._id)}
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
                        setPage((p) => Math.min(pagination.totalPages, p + 1))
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

        {(selectedEnquiry || detailLoading || detailError) && (
          <div className="xl:col-span-5">
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-6">
              {detailLoading ? (
                <div className="space-y-4">
                  <div className="h-6 w-40 animate-pulse rounded bg-[#F5F7FA]" />
                  <div className="h-32 animate-pulse rounded bg-[#F5F7FA]" />
                </div>
              ) : detailError && !selectedEnquiry ? (
                <div className="space-y-4">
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
                      aria-label="Close enquiry detail"
                      className="rounded p-1 text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#0F172A] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : selectedEnquiry ? (
                <div className="space-y-6">
                  <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                    <div>
                      <p className="text-xs font-semibold tabular-nums text-[#0070B8]">
                        {selectedEnquiry.referenceId}
                      </p>
                      <h2 className="mt-0.5 font-display text-lg font-bold text-[#0F172A]">
                        {selectedEnquiry.fullName}
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        {selectedEnquiry.email}
                        {selectedEnquiry.phone
                          ? ` · ${selectedEnquiry.phone}`
                          : ''}
                      </p>
                      {selectedEnquiry.companyName && (
                        <p className="text-xs text-[#475569]">
                          {selectedEnquiry.companyName}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {(() => {
                          const ps = selectedEnquiry.paymentStatus ?? 'unpaid';
                          return (
                            <span
                              className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium capitalize ${PAYMENT_STATUS_BADGE[ps]}`}
                            >
                              Payment: {ps}
                            </span>
                          );
                        })()}
                        {selectedEnquiry.paidAt && (
                          <span className="text-[11px] text-emerald-700">
                            Paid {new Date(selectedEnquiry.paidAt).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={closeDetail}
                      aria-label="Close enquiry detail"
                      className="rounded p-1 text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#0F172A] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {selectedEnquiry.notes && (
                    <div className="rounded-md bg-[#F5F7FA] p-3 text-xs text-[#334155]">
                      <p className="font-semibold text-[#0F172A]">
                        Customer notes
                      </p>
                      <p className="mt-1 whitespace-pre-wrap leading-relaxed">
                        {selectedEnquiry.notes}
                      </p>
                    </div>
                  )}

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      Line items ({selectedEnquiry.items.length})
                    </h3>
                    {selectedEnquiry.items.length === 0 ? (
                      <p className="mt-2 text-xs text-[#64748B]">
                        Consultation / general request (no line items).
                      </p>
                    ) : (
                      <ul className="mt-2 divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                        {selectedEnquiry.items.map((item, idx) => (
                          <li
                            key={`${item.productId}-${idx}`}
                            className="flex items-center gap-3 py-2.5 text-xs"
                          >
                            {item.imageUrl && (
                              <img
                                src={getOptimizedImageUrl(item.imageUrl, 400)}
                                alt={item.title}
                                className="h-9 w-9 shrink-0 rounded border border-[#E2E8F0] bg-[#F5F7FA] object-contain p-0.5"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-1 font-medium text-[#0F172A]">
                                {item.title}
                              </p>
                              <p className="text-[#64748B]">
                                {item.sku} · {item.quantity} ×{' '}
                                {formatCurrency(item.unitPrice)}
                              </p>
                            </div>
                            <span className="font-semibold tabular-nums text-[#0F172A]">
                              {formatCurrency(item.unitPrice * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3 flex items-center justify-between text-sm font-semibold text-[#0F172A]">
                      <span>Server total</span>
                      <span className="tabular-nums">
                        {formatCurrency(selectedEnquiry.totalAmount)}
                      </span>
                    </div>
                  </div>

                  {detailError && (
                    <p role="alert" className="text-xs font-medium text-red-600">
                      {detailError}
                    </p>
                  )}

                  <form
                    onSubmit={(e) => void handleSaveDetail(e)}
                    className="space-y-4 border-t border-[#E2E8F0] pt-4"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="enq-detail-status"
                          className="mb-1 block text-xs font-medium text-[#334155]"
                        >
                          Status
                        </label>
                        <select
                          id="enq-detail-status"
                          value={editStatus}
                          onChange={(e) =>
                            setEditStatus(e.target.value as EnquiryStatus)
                          }
                          className="h-9 w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                        >
                          {STATUS_TABS.filter((t) => t.value !== 'all').map(
                            (tab) => (
                              <option key={tab.value} value={tab.value}>
                                {tab.label}
                              </option>
                            )
                          )}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="enq-detail-quote"
                          className="mb-1 block text-xs font-medium text-[#334155]"
                        >
                          Quoted amount ($)
                        </label>
                        <input
                          id="enq-detail-quote"
                          type="number"
                          step="0.01"
                          min={0}
                          value={editQuotedAmount}
                          onChange={(e) => setEditQuotedAmount(e.target.value)}
                          placeholder="Optional"
                          className="h-9 w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 text-sm tabular-nums text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="enq-detail-assignee"
                        className="mb-1 block text-xs font-medium text-[#334155]"
                      >
                        Assign to staff
                      </label>
                      <select
                        id="enq-detail-assignee"
                        value={editAssignedTo}
                        onChange={(e) => setEditAssignedTo(e.target.value)}
                        className="h-9 w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                      >
                        <option value="">Unassigned</option>
                        {staffUsers.map((u) => (
                          <option key={u._id} value={u._id}>
                            {u.name} ({u.role})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="enq-detail-note"
                        className="mb-1 block text-xs font-medium text-[#334155]"
                      >
                        Add internal note
                      </label>
                      <textarea
                        id="enq-detail-note"
                        rows={2}
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        placeholder="Record follow-up calls, discount terms, or lead times"
                        className="w-full rounded-md border border-[#CBD5E1] bg-white p-2.5 text-xs text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="submit"
                        size="sm"
                        disabled={savingDetail}
                        className="flex-1"
                      >
                        {savingDetail ? 'Saving update…' : 'Update enquiry'}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={sendingToCrm}
                        onClick={() => void handleSendToCrm(selectedEnquiry)}
                      >
                        <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{sendingToCrm ? 'Converting…' : 'Send to CRM'}</span>
                      </Button>
                      {isAdmin && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleDeleteEnquiry(selectedEnquiry)}
                          className="border-red-200 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </Button>
                      )}
                    </div>
                  </form>

                  {selectedEnquiry.internalNotes?.length > 0 && (
                    <div className="border-t border-[#E2E8F0] pt-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                        Internal notes
                      </h3>
                      <ul className="mt-2 space-y-2">
                        {selectedEnquiry.internalNotes.map((note, idx) => (
                          <li
                            key={note._id ?? idx}
                            className="rounded-md bg-[#F5F7FA] p-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                              <span className="font-medium text-[#0F172A]">
                                {note.authorName}
                              </span>
                              <span>
                                {new Date(note.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <p className="mt-1 whitespace-pre-wrap text-[#334155]">
                              {note.body}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
