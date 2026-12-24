import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Minus, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { submitEnquiry, trackEnquiry } from '../services/enquiryService';
import type { EnquirySubmission, EnquiryType } from '../types/store';
import {
  formatCategoryLabel,
  formatCurrency,
  formatSkuCode,
} from '../utils/storeUtils';
import { StudioImage } from '../components/ui/StudioImage';
import { Button, ButtonLink } from '../components/ui/Button';

const ENQUIRY_TYPES: EnquiryType[] = [
  'Quotation Request',
  'Bulk Order Enquiry',
  'Technical Support',
  'Installation Consultation',
];

interface FormValues {
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  requestType: EnquiryType;
  notes: string;
}

const INITIAL_FORM: FormValues = {
  fullName: '',
  companyName: '',
  email: '',
  phone: '',
  requestType: 'Quotation Request',
  notes: '',
};

export function EnquiryPage() {
  const {
    cart,
    cartSubtotal,
    updateQuantity,
    removeFromCart,
    clearCart,
    enquiries,
    saveEnquiry,
    updateEnquiryRecord,
    clearEnquiries,
    pushToast,
  } = useStore();

  const [refreshingRefId, setRefreshingRefId] = useState<string | null>(null);

  const handleRefreshEnquiryStatus = async (referenceId: string, email: string) => {
    setRefreshingRefId(referenceId);
    try {
      const res = await trackEnquiry(referenceId, email);
      updateEnquiryRecord(referenceId, {
        status: res.enquiry.status,
        quotedAmount: res.enquiry.quotedAmount,
      });
      pushToast(`${referenceId} is now "${res.enquiry.status}"`, 'accent');
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : 'Could not refresh enquiry status',
        'error'
      );
    } finally {
      setRefreshingRefId(null);
    }
  };

  const [form, setForm] = useState<FormValues>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof FormValues, string>>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastSubmitted, setLastSubmitted] = useState<EnquirySubmission | null>(
    null
  );

  const validate = (): boolean => {
    const errors: Partial<Record<keyof FormValues, string>> = {};
    if (!form.fullName.trim()) errors.fullName = 'Enter your full name.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errors.email = 'Enter a valid email address.';
    }
    if (
      cart.length === 0 &&
      (form.requestType === 'Quotation Request' ||
        form.requestType === 'Bulk Order Enquiry')
    ) {
      errors.notes =
        'Add at least one item to your cart, or choose Technical Support / Installation Consultation.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const response = await submitEnquiry({
        fullName: form.fullName.trim(),
        companyName: form.companyName.trim() || undefined,
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        requestType: form.requestType,
        notes: form.notes.trim() || undefined,
        items: cart.map((item) => ({
          productId: item.product._id ?? item.product.id,
          quantity: item.quantity,
        })),
      });

      const serverEnquiry = response.enquiry;
      const submission: EnquirySubmission = {
        referenceId: serverEnquiry.referenceId,
        submittedAt: serverEnquiry.createdAt || new Date().toISOString(),
        fullName: form.fullName.trim(),
        companyName: form.companyName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        requestType: form.requestType,
        notes: form.notes.trim(),
        items: cart.map((item) => ({ ...item })),
        totalAmount: serverEnquiry.totalAmount,
        status: serverEnquiry.status,
      };

      saveEnquiry(submission);
      setLastSubmitted(submission);
      clearCart();
      setForm(INITIAL_FORM);
      pushToast(`Submitted enquiry ${submission.referenceId}`, 'accent');
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to submit your enquiry right now. Your cart items have been kept.';
      setSubmitError(message);
      pushToast('Enquiry submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-10 sm:px-8">
      <div className="border-b border-[#E2E8F0] pb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
          Request a quotation or consultation
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] text-[#475569]">
          Submit your selected items and contact details directly to the
          DigiTech team. Unit prices and totals are verified on the server and
          assigned a tracking reference ID.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {lastSubmitted && (
            <div
              role="status"
              className="mb-8 flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-emerald-900"
            >
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-base font-bold">
                  Enquiry submitted
                </h2>
                <p className="mt-1 text-sm">
                  Reference ID:{' '}
                  <strong className="tabular-nums">
                    {lastSubmitted.referenceId}
                  </strong>{' '}
                  · Verified total:{' '}
                  <strong className="tabular-nums">
                    {formatCurrency(lastSubmitted.totalAmount)}
                  </strong>
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  Keep this reference ID when following up with our team.
                </p>
              </div>
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="mb-8 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-5 text-red-900"
            >
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-base font-bold">
                  Could not submit enquiry
                </h2>
                <p className="mt-1 text-sm">{submitError}</p>
                <p className="mt-1 text-xs text-red-800">
                  Your cart and form details are still here. Check your details
                  and try again.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Contact details
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="enq-name"
                  className="mb-1.5 block text-sm font-medium text-[#334155]"
                >
                  Full name *
                </label>
                <input
                  id="enq-name"
                  type="text"
                  disabled={submitting}
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
                />
                {formErrors.fullName && (
                  <p className="mt-1 text-xs text-red-600">
                    {formErrors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="enq-company"
                  className="mb-1.5 block text-sm font-medium text-[#334155]"
                >
                  Company
                </label>
                <input
                  id="enq-company"
                  type="text"
                  disabled={submitting}
                  value={form.companyName}
                  onChange={(e) =>
                    setForm({ ...form, companyName: e.target.value })
                  }
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
                />
              </div>

              <div>
                <label
                  htmlFor="enq-email"
                  className="mb-1.5 block text-sm font-medium text-[#334155]"
                >
                  Email *
                </label>
                <input
                  id="enq-email"
                  type="email"
                  disabled={submitting}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
                />
                {formErrors.email && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="enq-phone"
                  className="mb-1.5 block text-sm font-medium text-[#334155]"
                >
                  Phone
                </label>
                <input
                  id="enq-phone"
                  type="tel"
                  disabled={submitting}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="enq-type"
                className="mb-1.5 block text-sm font-medium text-[#334155]"
              >
                Request type
              </label>
              <select
                id="enq-type"
                disabled={submitting}
                value={form.requestType}
                onChange={(e) =>
                  setForm({ ...form, requestType: e.target.value as EnquiryType })
                }
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
              >
                {ENQUIRY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="enq-notes"
                className="mb-1.5 block text-sm font-medium text-[#334155]"
              >
                Notes
              </label>
              <textarea
                id="enq-notes"
                rows={4}
                disabled={submitting}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Quantity targets, delivery timing, or technical questions"
                className="w-full rounded-md border border-[#CBD5E1] bg-white p-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
              />
              {formErrors.notes && (
                <p className="mt-1 text-xs text-red-600">{formErrors.notes}</p>
              )}
            </div>

            <Button type="submit" size="lg" disabled={submitting}>
              {submitting ? 'Submitting enquiry…' : 'Submit enquiry'}
            </Button>
          </form>
        </div>

        <div className="space-y-10 lg:col-span-5">
          <div className="border-t border-[#E2E8F0] pt-6 lg:border-t-0 lg:pt-0">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Selected items
            </h2>

            {cart.length === 0 ? (
              <div className="mt-4 rounded-lg bg-[#F5F7FA] px-5 py-10 text-center">
                <p className="text-sm text-[#475569]">Your cart is empty.</p>
                <div className="mt-4">
                  <ButtonLink to="/products" variant="secondary" size="sm">
                    Browse catalogue
                  </ButtonLink>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <ul className="divide-y divide-[#E2E8F0]">
                  {cart.map(({ product, quantity }) => (
                    <li key={product.id} className="flex gap-3 py-4">
                      <StudioImage
                        src={product.image}
                        alt={product.title}
                        width={400}
                        className="h-16 w-16 shrink-0 rounded-md p-2"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/products/${product.id}`}
                          className="line-clamp-1 text-sm font-semibold text-[#0F172A] hover:text-[#0070B8]"
                        >
                          {product.title}
                        </Link>
                        <p className="text-xs text-[#64748B]">
                          {formatCategoryLabel(product.category)} ·{' '}
                          {product.sku ?? formatSkuCode(product.id)}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded border border-[#CBD5E1]">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${product.title}`}
                              onClick={() =>
                                updateQuantity(product.id, quantity - 1)
                              }
                              className="px-2 py-1 text-[#334155] hover:bg-[#F5F7FA] cursor-pointer"
                            >
                              <Minus className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <span className="px-2 text-xs font-semibold tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${product.title}`}
                              onClick={() =>
                                updateQuantity(product.id, quantity + 1)
                              }
                              className="px-2 py-1 text-[#334155] hover:bg-[#F5F7FA] cursor-pointer"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold tabular-nums text-[#0F172A]">
                              {formatCurrency(product.price * quantity)}
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${product.title}`}
                              onClick={() => removeFromCart(product.id)}
                              className="text-[#64748B] hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-base font-semibold text-[#0F172A]">
                  <span>Estimated subtotal</span>
                  <span className="tabular-nums">
                    {formatCurrency(cartSubtotal)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">
                  Totals are recalculated on the server from live catalogue
                  prices upon submission.
                </p>
              </div>
            )}
          </div>

          {enquiries.length > 0 && (
            <div className="border-t border-[#E2E8F0] pt-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  Recent enquiries ({enquiries.length})
                </h2>
                <button
                  type="button"
                  onClick={clearEnquiries}
                  className="text-xs font-medium text-[#64748B] hover:text-red-600 cursor-pointer"
                >
                  Clear history
                </button>
              </div>
              <ul className="mt-4 divide-y divide-[#E2E8F0]">
                {enquiries.slice(0, 5).map((enq) => (
                  <li key={enq.referenceId} className="py-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold tabular-nums text-[#0070B8]">
                        {enq.referenceId}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#EEF6FC] px-2 py-0.5 text-[11px] font-medium capitalize text-[#0070B8]">
                          {enq.status ?? 'new'}
                        </span>
                        <button
                          type="button"
                          disabled={refreshingRefId === enq.referenceId}
                          onClick={() =>
                            void handleRefreshEnquiryStatus(
                              enq.referenceId,
                              enq.email
                            )
                          }
                          aria-label={`Refresh status for ${enq.referenceId}`}
                          title="Sync latest status from server"
                          className="rounded p-1 text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#0070B8] disabled:opacity-50 cursor-pointer"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${
                              refreshingRefId === enq.referenceId
                                ? 'animate-spin'
                                : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-[#475569]">
                      {enq.fullName} · {enq.requestType} ·{' '}
                      {formatCurrency(enq.totalAmount)}
                      {enq.quotedAmount !== null &&
                      enq.quotedAmount !== undefined
                        ? ` · Quoted: ${formatCurrency(enq.quotedAmount)}`
                        : ''}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
