import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import {
  createCrmDeal,
  deleteCrmDeal,
  getCrmCustomers,
  getCrmOverview,
  syncCrmFromEnquiries,
  updateCrmDeal,
} from '../../services/crmService';
import type {
  CrmCustomer,
  CrmDeal,
  CrmDealStage,
  CrmOverviewData,
} from '../../types/store';
import { formatCurrency } from '../../utils/storeUtils';
import { Button } from '../../components/ui/Button';

const STAGE_META: Record<
  CrmDealStage,
  { label: string; badgeClass: string }
> = {
  lead: { label: 'Lead', badgeClass: 'bg-slate-100 text-slate-700' },
  qualified: { label: 'Qualified', badgeClass: 'bg-[#EEF6FC] text-[#0070B8]' },
  proposal: { label: 'Proposal', badgeClass: 'bg-amber-50 text-amber-800' },
  negotiation: { label: 'Negotiation', badgeClass: 'bg-indigo-50 text-indigo-800' },
  won: { label: 'Won', badgeClass: 'bg-emerald-50 text-emerald-800' },
  lost: { label: 'Lost', badgeClass: 'bg-red-50 text-red-700' },
};

export function AdminCrmPipelinePage() {
  const { isAdmin } = useAdminAuth();

  const [overview, setOverview] = useState<CrmOverviewData | null>(null);
  const [customers, setCustomers] = useState<CrmCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyDealId, setBusyDealId] = useState<string | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [stage, setStage] = useState<CrmDealStage>('lead');
  const [value, setValue] = useState('');
  const [expectedCloseDate, setExpectedCloseDate] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, cust] = await Promise.all([
        getCrmOverview(),
        getCrmCustomers({ limit: 100 }),
      ]);
      setOverview(ov);
      setCustomers(cust.customers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load CRM pipeline.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSync = async () => {
    if (!isAdmin) return;
    setSyncing(true);
    setNotice(null);
    setError(null);
    try {
      const res = await syncCrmFromEnquiries();
      setNotice(
        `Synced ${res.enquiriesProcessed} enquiries (${res.customersSynced} customers, ${res.lifetimeValuesUpdated} values updated).`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sync enquiries.');
    } finally {
      setSyncing(false);
    }
  };

  const handleStageChange = async (deal: CrmDeal, nextStage: CrmDealStage) => {
    if (deal.stage === nextStage) return;
    setBusyDealId(deal._id);
    setError(null);
    try {
      await updateCrmDeal(deal._id, { stage: nextStage });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not move deal.');
    } finally {
      setBusyDealId(null);
    }
  };

  const handleDeleteDeal = async (deal: CrmDeal) => {
    if (!isAdmin) return;
    if (!window.confirm(`Delete deal "${deal.title}"?`)) return;
    setBusyDealId(deal._id);
    setError(null);
    try {
      await deleteCrmDeal(deal._id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete deal.');
    } finally {
      setBusyDealId(null);
    }
  };

  const handleCreateDeal = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!title.trim() || !customerId) {
      setFormError('Deal title and customer are required.');
      return;
    }
    setSaving(true);
    try {
      await createCrmDeal({
        title: title.trim(),
        customerId,
        stage,
        value: Number(value) || 0,
        expectedCloseDate: expectedCloseDate || null,
        notes: notes.trim(),
      });
      setTitle('');
      setCustomerId('');
      setStage('lead');
      setValue('');
      setExpectedCloseDate('');
      setNotes('');
      setShowModal(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not create deal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          CRM Pipeline
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleSync()}
              disabled={syncing}
            >
              <RefreshCw
                className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{syncing ? 'Syncing...' : 'Sync enquiries'}</span>
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => {
              setFormError(null);
              setShowModal(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New deal</span>
          </Button>
        </div>
      </div>

      {notice && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading || !overview ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg border border-[#E2E8F0] bg-white" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Link
              to="/admin/crm/customers"
              className="rounded-lg border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#0070B8]"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Customers
              </p>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0F172A]">
                {overview.kpis.totalCustomers}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                {overview.kpis.leadCustomers} leads · {overview.kpis.activeCustomers} active
              </p>
            </Link>

            <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Open pipeline
              </p>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0F172A]">
                {formatCurrency(overview.kpis.openPipelineValue)}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                {overview.kpis.openDealsCount} active deals
              </p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Weighted forecast
              </p>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0070B8]">
                {formatCurrency(overview.kpis.weightedPipelineValue)}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">By stage probability</p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Won deals
              </p>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-emerald-700">
                {formatCurrency(overview.kpis.wonRevenue)}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                {overview.stageSummary.won.count} closed-won
              </p>
            </div>

            <Link
              to="/admin/crm/tasks"
              className="rounded-lg border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#0070B8]"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Open tasks
              </p>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0F172A]">
                {overview.kpis.openTasksCount}
              </p>
              <p
                className={`mt-1 text-xs ${
                  overview.kpis.overdueTasksCount > 0 ? 'font-medium text-red-700' : 'text-[#64748B]'
                }`}
              >
                {overview.kpis.overdueTasksCount} overdue
              </p>
            </Link>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="grid min-w-[1100px] grid-cols-6 gap-4">
              {overview.stages.map((st) => {
                const meta = STAGE_META[st];
                const summary = overview.stageSummary[st];
                const stageDeals = overview.pipeline[st] ?? [];
                return (
                  <div
                    key={st}
                    className="flex min-h-[260px] flex-col rounded-lg border border-[#E2E8F0] bg-white"
                  >
                    <div className="border-b border-[#E2E8F0] bg-[#F5F7FA] px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rounded px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                        <span className="text-xs font-semibold tabular-nums text-[#475569]">
                          {summary.count}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold tabular-nums text-[#0F172A]">
                        {formatCurrency(summary.totalValue)}
                      </p>
                    </div>

                    <div className="flex-1 space-y-2.5 p-2.5">
                      {stageDeals.length === 0 ? (
                        <p className="py-6 text-center text-xs text-[#94A3B8]">
                          No deals
                        </p>
                      ) : (
                        stageDeals.map((deal) => {
                          const cust =
                            typeof deal.customer === 'object' && deal.customer !== null
                              ? deal.customer
                              : null;
                          return (
                            <div
                              key={deal._id}
                              className="space-y-2 rounded-md border border-[#E2E8F0] bg-white p-3"
                            >
                              <div className="flex items-start justify-between gap-1.5">
                                <p className="text-xs font-semibold leading-snug text-[#0F172A]">
                                  {deal.title}
                                </p>
                                {isAdmin && (
                                  <button
                                    type="button"
                                    disabled={busyDealId === deal._id}
                                    onClick={() => void handleDeleteDeal(deal)}
                                    aria-label={`Delete ${deal.title}`}
                                    className="rounded p-0.5 text-[#94A3B8] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                              {cust && (
                                <Link
                                  to={`/admin/crm/customers?selected=${cust._id}`}
                                  className="block truncate text-[11px] text-[#0070B8] hover:underline"
                                >
                                  {cust.companyName || cust.name}
                                </Link>
                              )}
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-semibold tabular-nums text-[#0F172A]">
                                  {formatCurrency(deal.value)}
                                </span>
                                <span className="tabular-nums text-[#64748B]">
                                  {deal.probability}%
                                </span>
                              </div>
                              <select
                                aria-label={`Stage for ${deal.title}`}
                                disabled={busyDealId === deal._id}
                                value={deal.stage}
                                onChange={(e) =>
                                  void handleStageChange(deal, e.target.value as CrmDealStage)
                                }
                                className="h-7 w-full rounded border border-[#CBD5E1] bg-white px-1.5 text-[11px] text-[#334155] focus:border-[#0070B8] focus:outline-none"
                              >
                                {overview.stages.map((opt) => (
                                  <option key={opt} value={opt}>
                                    Move to: {STAGE_META[opt].label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create deal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <form
            onSubmit={(e) => void handleCreateDeal(e)}
            className="w-full max-w-md space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                New deal
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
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

            <div>
              <label htmlFor="deal-title" className="mb-1 block text-xs font-medium text-[#334155]">
                Deal title *
              </label>
              <input
                id="deal-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Acme Corp workstation order"
                className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="deal-customer" className="mb-1 block text-xs font-medium text-[#334155]">
                Customer *
              </label>
              <select
                id="deal-customer"
                required
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              >
                <option value="">Select customer...</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} {c.companyName ? `(${c.companyName})` : `— ${c.email}`}
                  </option>
                ))}
              </select>
              {customers.length === 0 && (
                <p className="mt-1 text-xs text-[#64748B]">
                  No customers yet. Add one in{' '}
                  <Link to="/admin/crm/customers" className="text-[#0070B8] underline">
                    Customers
                  </Link>{' '}
                  or click Sync enquiries.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="deal-value" className="mb-1 block text-xs font-medium text-[#334155]">
                  Value (USD)
                </label>
                <input
                  id="deal-value"
                  type="number"
                  min="0"
                  step="0.01"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm tabular-nums text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="deal-stage" className="mb-1 block text-xs font-medium text-[#334155]">
                  Stage
                </label>
                <select
                  id="deal-stage"
                  value={stage}
                  onChange={(e) => setStage(e.target.value as CrmDealStage)}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                >
                  {Object.entries(STAGE_META).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="deal-close" className="mb-1 block text-xs font-medium text-[#334155]">
                Expected close date
              </label>
              <input
                id="deal-close"
                type="date"
                value={expectedCloseDate}
                onChange={(e) => setExpectedCloseDate(e.target.value)}
                className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="deal-notes" className="mb-1 block text-xs font-medium text-[#334155]">
                Notes
              </label>
              <textarea
                id="deal-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-md border border-[#CBD5E1] p-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Creating...' : 'Create deal'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
