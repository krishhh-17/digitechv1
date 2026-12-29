import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Inbox,
  LogOut,
  User,
} from 'lucide-react';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import {
  getMyCustomerEnquiries,
  getMyCustomerPayments,
  type CustomerEnquiryRecord,
  type CustomerPaymentRecord,
} from '../services/customerService';
import { formatPaymentCurrency } from '../services/paymentService';
import { formatCurrency } from '../utils/storeUtils';
import { Button, ButtonLink } from '../components/ui/Button';

export function CustomerAccountPage() {
  const { customer, loading, logout, updateProfile } = useCustomerAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'enquiries' | 'payments' | 'profile'>('enquiries');
  const [enquiries, setEnquiries] = useState<CustomerEnquiryRecord[]>([]);
  const [payments, setPayments] = useState<CustomerPaymentRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const loadAccountData = useCallback(async () => {
    setDataLoading(true);
    setError(null);
    try {
      const [enqRes, payRes] = await Promise.all([
        getMyCustomerEnquiries(),
        getMyCustomerPayments(),
      ]);
      setEnquiries(enqRes.enquiries);
      setPayments(payRes.payments);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load account history.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (customer) {
      setName(customer.name);
      setCompanyName(customer.companyName);
      setPhone(customer.phone);
      void loadAccountData();
    }
  }, [customer, loadAccountData]);

  if (!loading && !customer) {
    return <Navigate to="/login?redirect=/account" replace />;
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      await updateProfile({
        name: name.trim(),
        companyName: companyName.trim(),
        phone: phone.trim(),
      });
      setSavedMsg('Profile saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            {customer?.name ?? 'My Account'}
          </h1>
          <p className="mt-0.5 text-sm text-[#64748B]">
            {customer?.email}
            {customer?.companyName ? ` · ${customer.companyName}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ButtonLink to="/enquiry" size="sm">
            New enquiry
          </ButtonLink>
          <Button variant="secondary" size="sm" onClick={() => void handleSignOut()}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            { key: 'enquiries', label: `Enquiries (${enquiries.length})`, icon: Inbox },
            { key: 'payments', label: `Payments (${payments.length})`, icon: CreditCard },
            { key: 'profile', label: 'Profile', icon: User },
          ] as const
        ).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
              tab === key
                ? 'bg-[#0070B8] text-white'
                : 'border border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F5F7FA]'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-6">
        {tab === 'enquiries' && (
          dataLoading ? (
            <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-6">
              <div className="h-12 animate-pulse rounded bg-[#F5F7FA]" />
              <div className="h-12 animate-pulse rounded bg-[#F5F7FA]" />
            </div>
          ) : enquiries.length === 0 ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center">
              <p className="text-sm text-[#475569]">You have not submitted any enquiries yet.</p>
              <ButtonLink to="/products" className="mt-4" size="sm">
                Browse catalogue
              </ButtonLink>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      <th className="px-4 py-3">Reference</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {enquiries.map((e) => (
                      <tr key={e._id} className="hover:bg-[#F5F7FA]/60">
                        <td className="px-4 py-3 font-semibold tabular-nums text-[#0070B8]">
                          <Link to="/enquiry" className="hover:underline">
                            {e.referenceId}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-[#334155]">{e.requestType}</td>
                        <td className="px-4 py-3">
                          <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
                            {e.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-xs font-medium capitalize ${
                              e.paymentStatus === 'paid'
                                ? 'bg-emerald-50 text-emerald-800'
                                : e.paymentStatus === 'failed'
                                  ? 'bg-red-50 text-red-700'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {e.paymentStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold tabular-nums text-[#0F172A]">
                          {formatCurrency(e.quotedAmount ?? e.totalAmount)}
                        </td>
                        <td className="px-4 py-3 text-right text-xs tabular-nums text-[#64748B]">
                          {new Date(e.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}

        {tab === 'payments' && (
          dataLoading ? (
            <div className="h-24 animate-pulse rounded-lg border border-[#E2E8F0] bg-white" />
          ) : payments.length === 0 ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center text-sm text-[#475569]">
              No payment records yet.
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      <th className="px-4 py-3">Reference</th>
                      <th className="px-4 py-3">Order ID</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {payments.map((p) => (
                      <tr key={p._id} className="hover:bg-[#F5F7FA]/60">
                        <td className="px-4 py-3 font-semibold tabular-nums text-[#0070B8]">
                          {p.referenceId}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[#475569]">
                          {p.razorpayOrderId}
                        </td>
                        <td className="px-4 py-3 font-semibold tabular-nums text-[#0F172A]">
                          {formatPaymentCurrency(p.amount, p.currency)} {p.currency}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-700">
                            {p.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-xs tabular-nums text-[#64748B]">
                          {new Date(p.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}

        {tab === 'profile' && (
          <form
            onSubmit={(e) => void handleSaveProfile(e)}
            className="max-w-lg space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6"
          >
            {savedMsg && (
              <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>{savedMsg}</span>
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-[#334155]">
                Email
              </label>
              <input
                disabled
                value={customer?.email ?? ''}
                className="h-10 w-full rounded-md border border-[#E2E8F0] bg-[#F5F7FA] px-3 text-sm text-[#64748B]"
              />
            </div>
            <div>
              <label htmlFor="acct-name" className="mb-1 block text-xs font-medium text-[#334155]">
                Full name
              </label>
              <input
                id="acct-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="acct-company" className="mb-1 block text-xs font-medium text-[#334155]">
                  Company
                </label>
                <input
                  id="acct-company"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="acct-phone" className="mb-1 block text-xs font-medium text-[#334155]">
                  Phone
                </label>
                <input
                  id="acct-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                />
              </div>
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save profile'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
