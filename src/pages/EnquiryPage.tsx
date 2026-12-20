import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { EnquirySubmission, EnquiryType } from '../types/store';
import {
  formatCategoryLabel,
  formatCurrency,
  formatSkuCode,
  generateReferenceId,
} from '../utils/storeUtils';
import { StudioImage } from '../components/StudioImage';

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
    clearEnquiries,
    pushToast,
  } = useStore();

  const [form, setForm] = useState<FormValues>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [lastSubmitted, setLastSubmitted] = useState<EnquirySubmission | null>(null);

  const validate = (): boolean => {
    const errors: Partial<Record<keyof FormValues, string>> = {};
    if (!form.fullName.trim()) {
      errors.fullName = 'Please enter your full name.';
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (
      cart.length === 0 &&
      (form.requestType === 'Quotation Request' ||
        form.requestType === 'Bulk Order Enquiry')
    ) {
      errors.notes =
        'Your enquiry basket is empty. Add products from the catalogue or switch to Technical Support / Installation Consultation.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!validate()) return;

    const submission: EnquirySubmission = {
      referenceId: generateReferenceId(),
      submittedAt: new Date().toISOString(),
      fullName: form.fullName.trim(),
      companyName: form.companyName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      requestType: form.requestType,
      notes: form.notes.trim(),
      items: cart.map((item) => ({ ...item })),
      totalAmount: cartSubtotal,
    };

    saveEnquiry(submission);
    setLastSubmitted(submission);
    if (cart.length > 0) {
      clearCart();
    }
    setForm(INITIAL_FORM);
    setFormErrors({});
    pushToast(`Demo enquiry ${submission.referenceId} saved locally`, 'accent');
  };

  return (
    <div className="mx-auto max-w-[1360px] px-5 pt-10 sm:px-8">
      <div className="border-b border-[#232834] pb-8">
        <p className="text-xs font-medium text-[#8C96A8]">
          B2B workflow demonstration · Frontend only
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F3F5F8] sm:text-4xl">
          Enquiry & Quotation Basket
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#B2BAC8]">
          Adjust quantities, review your estimated API subtotal, and prepare a
          demo quotation request. Nothing submitted here is sent to external
          staff, and no real order or payment is processed.
        </p>
      </div>

      {/* Confirmation state after submission */}
      {lastSubmitted && (
        <div
          role="status"
          className="mt-8 rounded-lg border border-[#E5A93B]/60 bg-[#151820] p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-[#E5A93B]"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F3F5F8]">
                  Demo enquiry recorded locally
                </h2>
                <p className="mt-1 text-sm text-[#B2BAC8]">
                  Reference{' '}
                  <span className="font-mono font-medium text-[#E5A93B]">
                    {lastSubmitted.referenceId}
                  </span>{' '}
                  has been saved in this browser’s local storage. No email,
                  order, or payment was transmitted.
                </p>
                <p className="mt-2 text-xs text-[#8C96A8]">
                  {lastSubmitted.requestType} · {lastSubmitted.fullName}
                  {lastSubmitted.companyName ? ` (${lastSubmitted.companyName})` : ''} ·{' '}
                  {lastSubmitted.items.length} line{' '}
                  {lastSubmitted.items.length === 1 ? 'item' : 'items'} · Total{' '}
                  <span className="font-mono tabular-nums">
                    {formatCurrency(lastSubmitted.totalAmount)}
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLastSubmitted(null)}
              className="text-xs font-medium text-[#8C96A8] hover:text-[#F3F5F8] cursor-pointer whitespace-nowrap"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main split: Basket items left, Demo enquiry form right */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="rounded-lg border border-[#232834] bg-[#12151C] p-6">
            <div className="flex items-center justify-between border-b border-[#232834] pb-4">
              <h2 className="font-display text-lg font-semibold text-[#F3F5F8]">
                Selected Items
              </h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-medium text-[#8C96A8] hover:text-[#F3F5F8] cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 text-center">
                <ShoppingBag className="h-7 w-7 text-[#8C96A8]" aria-hidden="true" />
                <h3 className="mt-4 font-display text-base font-semibold text-[#F3F5F8]">
                  No items in your enquiry basket
                </h3>
                <p className="mt-1.5 max-w-sm text-sm text-[#8C96A8]">
                  Add products from the catalogue to attach them to a quotation
                  request, or use the form for a general technical support demo
                  enquiry.
                </p>
                <Link
                  to="/products"
                  className="mt-6 inline-flex h-10 items-center gap-2 rounded-md border border-[#32394A] px-4 text-sm font-medium text-[#F3F5F8] hover:bg-[#181C25]"
                >
                  <span>Browse Catalogue</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <>
                <ul className="divide-y divide-[#232834]">
                  {cart.map(({ product, quantity }) => (
                    <li
                      key={product.id}
                      className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-4">
                        <Link
                          to={`/products/${product.id}`}
                          className="h-16 w-16 shrink-0 overflow-hidden rounded-md"
                        >
                          <StudioImage
                            src={product.image}
                            alt={product.title}
                            className="h-full w-full p-2"
                          />
                        </Link>
                        <div className="min-w-0">
                          <Link
                            to={`/products/${product.id}`}
                            className="line-clamp-1 text-sm font-medium text-[#F3F5F8] hover:text-[#E5A93B]"
                          >
                            {product.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-[#8C96A8]">
                            {formatCategoryLabel(product.category)} ·{' '}
                            <span className="font-mono">
                              {formatSkuCode(product.id)}
                            </span>{' '}
                            ·{' '}
                            <span className="font-mono tabular-nums">
                              {formatCurrency(product.price)} each
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <div className="inline-flex items-center rounded-md border border-[#232834] bg-[#0C0F14]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, quantity - 1)}
                            aria-label={`Decrease quantity for ${product.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center text-[#B2BAC8] hover:text-[#F3F5F8] cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="w-10 text-center font-mono text-xs tabular-nums text-[#F3F5F8]">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, quantity + 1)}
                            aria-label={`Increase quantity for ${product.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center text-[#B2BAC8] hover:text-[#F3F5F8] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <span className="w-20 text-right font-mono text-sm font-medium tabular-nums text-[#F3F5F8]">
                          {formatCurrency(product.price * quantity)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          aria-label={`Remove ${product.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded text-[#8C96A8] hover:bg-[#181C25] hover:text-[#F3F5F8] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 space-y-2 border-t border-[#232834] pt-4 text-sm">
                  <div className="flex justify-between text-[#8C96A8]">
                    <span>Demo Subtotal</span>
                    <span className="font-mono tabular-nums text-[#B2BAC8]">
                      {formatCurrency(cartSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#8C96A8]">
                    <span>Volume discount</span>
                    <span className="text-xs">Not applied (demo phase)</span>
                  </div>
                  <div className="flex justify-between border-t border-[#232834] pt-3 text-base font-semibold text-[#F3F5F8]">
                    <span>Estimated Total</span>
                    <span className="font-mono tabular-nums text-[#E5A93B]">
                      {formatCurrency(cartSubtotal)}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Contact details form */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-lg border border-[#232834] bg-[#12151C] p-6"
          >
            <h2 className="font-display text-lg font-semibold text-[#F3F5F8]">
              Contact & Request Details
            </h2>
            <p className="mt-1 text-xs text-[#8C96A8]">
              Demo submission only — stored locally in your browser.
            </p>

            <div className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="enquiry-type"
                  className="block text-xs font-medium text-[#B2BAC8]"
                >
                  Request Type
                </label>
                <select
                  id="enquiry-type"
                  value={form.requestType}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      requestType: e.target.value as EnquiryType,
                    }))
                  }
                  className="mt-1.5 h-11 w-full rounded-md border border-[#232834] bg-[#0C0F14] px-3.5 text-sm text-[#F3F5F8] focus:border-[#E5A93B] focus:outline-none cursor-pointer"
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
                  htmlFor="full-name"
                  className="block text-xs font-medium text-[#B2BAC8]"
                >
                  Full Name *
                </label>
                <input
                  id="full-name"
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, fullName: e.target.value }))
                  }
                  placeholder="Alex Mercer"
                  className="mt-1.5 h-11 w-full rounded-md border border-[#232834] bg-[#0C0F14] px-3.5 text-sm text-[#F3F5F8] placeholder-[#6B7383] focus:border-[#E5A93B] focus:outline-none"
                />
                {formErrors.fullName && (
                  <p className="mt-1 text-xs text-[#F59E0B]">
                    {formErrors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="company-name"
                  className="block text-xs font-medium text-[#B2BAC8]"
                >
                  Company / Organization
                </label>
                <input
                  id="company-name"
                  type="text"
                  value={form.companyName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, companyName: e.target.value }))
                  }
                  placeholder="Optional"
                  className="mt-1.5 h-11 w-full rounded-md border border-[#232834] bg-[#0C0F14] px-3.5 text-sm text-[#F3F5F8] placeholder-[#6B7383] focus:border-[#E5A93B] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="work-email"
                    className="block text-xs font-medium text-[#B2BAC8]"
                  >
                    Email Address *
                  </label>
                  <input
                    id="work-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="name@company.com"
                    className="mt-1.5 h-11 w-full rounded-md border border-[#232834] bg-[#0C0F14] px-3.5 text-sm text-[#F3F5F8] placeholder-[#6B7383] focus:border-[#E5A93B] focus:outline-none"
                  />
                  {formErrors.email && (
                    <p className="mt-1 text-xs text-[#F59E0B]">
                      {formErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="block text-xs font-medium text-[#B2BAC8]"
                  >
                    Phone Number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    placeholder="Optional"
                    className="mt-1.5 h-11 w-full rounded-md border border-[#232834] bg-[#0C0F14] px-3.5 text-sm text-[#F3F5F8] placeholder-[#6B7383] focus:border-[#E5A93B] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="notes"
                  className="block text-xs font-medium text-[#B2BAC8]"
                >
                  Delivery Timeline / Project Notes
                </label>
                <textarea
                  id="notes"
                  rows={4}
                  value={form.notes}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="Share preferred delivery windows, installation context, or questions…"
                  className="mt-1.5 w-full rounded-md border border-[#232834] bg-[#0C0F14] p-3.5 text-sm text-[#F3F5F8] placeholder-[#6B7383] focus:border-[#E5A93B] focus:outline-none"
                />
                {formErrors.notes && (
                  <p className="mt-1 text-xs text-[#F59E0B]">
                    {formErrors.notes}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-md bg-[#E5A93B] px-6 text-sm font-semibold text-[#0A0C10] transition-colors hover:bg-[#F0BA52] cursor-pointer"
            >
              Submit Demo Quotation Request
            </button>
          </form>
        </div>
      </div>

      {/* Saved demo enquiry history (localStorage) */}
      {enquiries.length > 0 && (
        <section className="mt-16 border-t border-[#232834] pt-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F3F5F8]">
                Saved Demo Enquiries
              </h2>
              <p className="mt-1 text-xs text-[#8C96A8]">
                Read-only local log stored only in this browser.
              </p>
            </div>
            <button
              type="button"
              onClick={clearEnquiries}
              className="text-xs font-medium text-[#8C96A8] hover:text-[#F3F5F8] cursor-pointer"
            >
              Clear history
            </button>
          </div>

          <div className="mt-6 overflow-x-auto rounded-lg border border-[#232834] bg-[#12151C]">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#232834] text-xs text-[#8C96A8]">
                  <th className="p-4 font-medium">Reference</th>
                  <th className="p-4 font-medium">Request Type</th>
                  <th className="p-4 font-medium">Contact</th>
                  <th className="p-4 font-medium text-right">Items</th>
                  <th className="p-4 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232834]">
                {enquiries.map((entry) => (
                  <tr key={entry.referenceId}>
                    <td className="p-4 font-mono text-xs tabular-nums text-[#E5A93B]">
                      {entry.referenceId}
                    </td>
                    <td className="p-4 text-[#F3F5F8]">{entry.requestType}</td>
                    <td className="p-4 text-[#B2BAC8]">
                      {entry.fullName}
                      {entry.companyName ? ` · ${entry.companyName}` : ''}
                    </td>
                    <td className="p-4 text-right font-mono tabular-nums text-[#B2BAC8]">
                      {entry.items.reduce((sum, item) => sum + item.quantity, 0)}
                    </td>
                    <td className="p-4 text-right font-mono tabular-nums text-[#F3F5F8]">
                      {formatCurrency(entry.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
