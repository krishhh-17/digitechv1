import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import {
  createCrmActivity,
  createCrmCustomer,
  deleteCrmCustomer,
  getCrmCustomerDetail,
  getCrmCustomers,
  updateCrmActivity,
  updateCrmCustomer,
} from '../../services/crmService';
import type {
  CrmActivityType,
  CrmCustomer,
  CrmCustomerDetailData,
  CrmCustomerStatus,
  PaginationMeta,
} from '../../types/store';
import { formatCurrency } from '../../utils/storeUtils';
import { Button } from '../../components/ui/Button';

const STATUS_BADGE: Record<CrmCustomerStatus, string> = {
  lead: 'bg-[#EEF6FC] text-[#0070B8]',
  active: 'bg-emerald-50 text-emerald-800',
  inactive: 'bg-slate-100 text-slate-700',
};

export function AdminCrmCustomersPage() {
  const { isAdmin } = useAdminAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get('selected') || '';

  const [customers, setCustomers] = useState<CrmCustomer[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = useState<CrmCustomerStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detail, setDetail] = useState<CrmCustomerDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formCompany, setFormCompany] = useState('');
  const [formStatus, setFormStatus] = useState<CrmCustomerStatus>('lead');
  const [formNotes, setFormNotes] = useState('');
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [actType, setActType] = useState<CrmActivityType>('note');
  const [actSubject, setActSubject] = useState('');
  const [actBody, setActBody] = useState('');
  const [actDue, setActDue] = useState('');
  const [savingAct, setSavingAct] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getCrmCustomers({
        status: statusFilter,
        search: debouncedSearch || undefined,
        page,
        limit: 20,
      });
      setCustomers(res.customers);
      setPagination(res.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, page]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const loadDetail = useCallback(async (id: string) => {
    if (!id) {
      setDetail(null);
      return;
    }
    setDetailLoading(true);
    try {
      const res = await getCrmCustomerDetail(id);
      setDetail(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load customer detail.');
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const selectCustomer = (id: string) => {
    if (id) {
      setSearchParams({ selected: id });
    } else {
      setSearchParams({});
    }
  };

  const handleCreateCustomer = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavingCustomer(true);
    try {
      const res = await createCrmCustomer({
        name: formName.trim(),
        email: formEmail.trim(),
        phone: formPhone.trim(),
        companyName: formCompany.trim(),
        status: formStatus,
        notes: formNotes.trim(),
      });
      setFormName('');
      setFormEmail('');
      setFormPhone('');
      setFormCompany('');
      setFormStatus('lead');
      setFormNotes('');
      setShowCreate(false);
      await loadCustomers();
      selectCustomer(res.customer._id);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not create customer.');
    } finally {
      setSavingCustomer(false);
    }
  };

  const handleStatusChange = async (cust: CrmCustomer, next: CrmCustomerStatus) => {
    try {
      await updateCrmCustomer(cust._id, { status: next });
      await Promise.all([loadCustomers(), loadDetail(cust._id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update customer status.');
    }
  };

  const handleDeleteCustomer = async (cust: CrmCustomer) => {
    if (!isAdmin) return;
    if (
      !window.confirm(
        `Delete customer "${cust.name}" and all linked deals and activities?`
      )
    ) {
      return;
    }
    try {
      await deleteCrmCustomer(cust._id);
      if (selectedId === cust._id) selectCustomer('');
      await loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete customer.');
    }
  };

  const handleAddActivity = async (e: FormEvent) => {
    e.preventDefault();
    if (!detail || !actSubject.trim()) return;
    setSavingAct(true);
    try {
      await createCrmActivity({
        customerId: detail.customer._id,
        type: actType,
        subject: actSubject.trim(),
        body: actBody.trim(),
        dueDate: actType === 'task' && actDue ? actDue : null,
      });
      setActSubject('');
      setActBody('');
      setActDue('');
      await loadDetail(detail.customer._id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not log activity.');
    } finally {
      setSavingAct(false);
    }
  };

  const handleToggleTask = async (activityId: string, completed: boolean) => {
    if (!detail) return;
    try {
      await updateCrmActivity(activityId, { completed: !completed });
      await loadDetail(detail.customer._id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update task.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          Customers
        </h1>
        <Button
          size="sm"
          onClick={() => {
            setFormError(null);
            setShowCreate(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add customer</span>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'lead', 'active', 'inactive'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => {
              setStatusFilter(st);
              setPage(1);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
              statusFilter === st
                ? 'bg-[#0070B8] text-white'
                : 'border border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F5F7FA]'
            }`}
          >
            {st}
          </button>
        ))}
        <div className="relative ml-auto w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, company..."
            className="h-9 w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
          />
        </div>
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
        <div className={selectedId ? 'xl:col-span-6' : 'xl:col-span-12'}>
          {loading ? (
            <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded bg-[#F5F7FA]" />
              ))}
            </div>
          ) : customers.length === 0 ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-12 text-center text-sm text-[#475569]">
              No customers found.
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      <th className="px-4 py-3">Customer</th>
                      {!selectedId && <th className="px-4 py-3">Company</th>}
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Lifetime value</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {customers.map((c) => (
                      <tr
                        key={c._id}
                        className={
                          selectedId === c._id
                            ? 'bg-[#EEF6FC]/60'
                            : 'hover:bg-[#F5F7FA]/60'
                        }
                      >
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#0F172A]">{c.name}</p>
                          <p className="text-xs text-[#64748B]">{c.email}</p>
                        </td>
                        {!selectedId && (
                          <td className="px-4 py-3 text-[#475569]">
                            {c.companyName || '—'}
                          </td>
                        )}
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_BADGE[c.status]}`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold tabular-nums text-[#0F172A]">
                          {formatCurrency(c.lifetimeValue)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => selectCustomer(c._id)}
                            className="text-xs font-medium text-[#0070B8] hover:text-[#005A94] cursor-pointer"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-3 text-xs text-[#475569]">
                  <span className="tabular-nums">
                    Page {pagination.page} of {pagination.totalPages} ({pagination.total})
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
                      onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {selectedId && (
          <div className="xl:col-span-6">
            <div className="space-y-5 rounded-lg border border-[#E2E8F0] bg-white p-6">
              {detailLoading || !detail ? (
                <div className="space-y-3">
                  <div className="h-6 w-48 animate-pulse rounded bg-[#F5F7FA]" />
                  <div className="h-28 animate-pulse rounded bg-[#F5F7FA]" />
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0F172A]">
                        {detail.customer.name}
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        {detail.customer.email}
                        {detail.customer.phone ? ` · ${detail.customer.phone}` : ''}
                      </p>
                      {detail.customer.companyName && (
                        <p className="mt-0.5 text-xs font-medium text-[#334155]">
                          {detail.customer.companyName}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Customer status"
                        value={detail.customer.status}
                        onChange={(e) =>
                          void handleStatusChange(
                            detail.customer,
                            e.target.value as CrmCustomerStatus
                          )
                        }
                        className="h-8 rounded border border-[#CBD5E1] bg-white px-2 text-xs text-[#334155]"
                      >
                        <option value="lead">Lead</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteCustomer(detail.customer)}
                          aria-label="Delete customer"
                          className="rounded p-1.5 text-[#64748B] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => selectCustomer('')}
                        aria-label="Close customer detail"
                        className="rounded p-1.5 text-[#64748B] hover:bg-[#F5F7FA] cursor-pointer"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-md bg-[#F5F7FA] p-3">
                      <p className="text-[11px] font-medium uppercase text-[#64748B]">LTV</p>
                      <p className="mt-1 text-sm font-bold tabular-nums text-[#0F172A]">
                        {formatCurrency(detail.customer.lifetimeValue)}
                      </p>
                    </div>
                    <div className="rounded-md bg-[#F5F7FA] p-3">
                      <p className="text-[11px] font-medium uppercase text-[#64748B]">Deals</p>
                      <p className="mt-1 text-sm font-bold tabular-nums text-[#0F172A]">
                        {detail.deals.length}
                      </p>
                    </div>
                    <div className="rounded-md bg-[#F5F7FA] p-3">
                      <p className="text-[11px] font-medium uppercase text-[#64748B]">Enquiries</p>
                      <p className="mt-1 text-sm font-bold tabular-nums text-[#0F172A]">
                        {detail.enquiries.length}
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => void handleAddActivity(e)}
                    className="space-y-3 rounded-md border border-[#E2E8F0] bg-[#F5F7FA]/60 p-4"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                      Log activity or follow-up task
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <select
                        aria-label="Activity type"
                        value={actType}
                        onChange={(e) => setActType(e.target.value as CrmActivityType)}
                        className="h-9 rounded border border-[#CBD5E1] bg-white px-2 text-xs text-[#334155]"
                      >
                        <option value="note">Note</option>
                        <option value="call">Call</option>
                        <option value="email">Email</option>
                        <option value="meeting">Meeting</option>
                        <option value="task">Follow-up Task</option>
                      </select>
                      <input
                        required
                        value={actSubject}
                        onChange={(e) => setActSubject(e.target.value)}
                        placeholder="Subject..."
                        className="h-9 rounded border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0F172A] sm:col-span-2"
                      />
                    </div>
                    {actType === 'task' && (
                      <input
                        type="date"
                        value={actDue}
                        onChange={(e) => setActDue(e.target.value)}
                        className="h-9 w-full rounded border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0F172A]"
                      />
                    )}
                    <textarea
                      rows={2}
                      value={actBody}
                      onChange={(e) => setActBody(e.target.value)}
                      placeholder="Details (optional)..."
                      className="w-full rounded border border-[#CBD5E1] bg-white p-2 text-xs text-[#0F172A]"
                    />
                    <div className="flex justify-end">
                      <Button type="submit" size="sm" disabled={savingAct}>
                        {savingAct ? 'Saving...' : 'Add'}
                      </Button>
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      Activity timeline ({detail.activities.length})
                    </h3>
                    {detail.activities.length === 0 ? (
                      <p className="text-xs text-[#94A3B8]">No activity logged yet.</p>
                    ) : (
                      <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {detail.activities.map((a) => (
                          <li
                            key={a._id}
                            className="rounded border border-[#E2E8F0] p-3 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2">
                                {a.type === 'task' && (
                                  <button
                                    type="button"
                                    onClick={() => void handleToggleTask(a._id, a.completed)}
                                    aria-label={a.completed ? 'Mark incomplete' : 'Mark complete'}
                                    className="mt-0.5 cursor-pointer"
                                  >
                                    <CheckCircle2
                                      className={`h-4 w-4 ${
                                        a.completed ? 'text-emerald-600' : 'text-[#CBD5E1]'
                                      }`}
                                    />
                                  </button>
                                )}
                                <div>
                                  <p
                                    className={`font-semibold text-[#0F172A] ${
                                      a.type === 'task' && a.completed ? 'line-through text-[#64748B]' : ''
                                    }`}
                                  >
                                    {a.subject}
                                  </p>
                                  {a.body && <p className="mt-0.5 text-[#475569]">{a.body}</p>}
                                  <p className="mt-1 text-[11px] text-[#94A3B8]">
                                    <span className="capitalize">{a.type.replace('_', ' ')}</span> ·{' '}
                                    {a.authorName} · {new Date(a.createdAt).toLocaleString()}
                                    {a.dueDate ? ` · Due ${new Date(a.dueDate).toLocaleDateString()}` : ''}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add customer"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <form
            onSubmit={(e) => void handleCreateCustomer(e)}
            className="w-full max-w-md space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                Add customer
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Close modal"
                className="rounded p-1 text-[#64748B] hover:bg-[#F5F7FA] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {formError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cust-name" className="mb-1 block text-xs font-medium text-[#334155]">
                  Full name *
                </label>
                <input
                  id="cust-name"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A]"
                />
              </div>
              <div>
                <label htmlFor="cust-email" className="mb-1 block text-xs font-medium text-[#334155]">
                  Email *
                </label>
                <input
                  id="cust-email"
                  type="email"
                  required
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cust-company" className="mb-1 block text-xs font-medium text-[#334155]">
                  Company
                </label>
                <input
                  id="cust-company"
                  value={formCompany}
                  onChange={(e) => setFormCompany(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A]"
                />
              </div>
              <div>
                <label htmlFor="cust-phone" className="mb-1 block text-xs font-medium text-[#334155]">
                  Phone
                </label>
                <input
                  id="cust-phone"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cust-status" className="mb-1 block text-xs font-medium text-[#334155]">
                Status
              </label>
              <select
                id="cust-status"
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as CrmCustomerStatus)}
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
              >
                <option value="lead">Lead</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label htmlFor="cust-notes" className="mb-1 block text-xs font-medium text-[#334155]">
                Notes
              </label>
              <textarea
                id="cust-notes"
                rows={3}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] p-3 text-sm text-[#0F172A]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingCustomer}>
                {savingCustomer ? 'Saving...' : 'Create customer'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
