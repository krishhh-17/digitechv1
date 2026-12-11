import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingCart,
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
import { StudioImage } from '../components/ui/StudioImage';
import { Badge } from '../components/ui/Badge';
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
    clearEnquiries,
    pushToast,
  } = useStore();

  const [form, setForm] = useState<FormValues>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [lastSubmitted, setLastSubmitted] = useState<EnquirySubmission | null>(null);

  const validate = (): boolean => {
    const errors: Partial<Record<keyof FormValues, string>> = {};
    if (!form.fullName.trim()) errors.fullName = 'Please enter your full name.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (
      cart.length === 0 &&
      (form.requestType === 'Quotation Request' ||
        form.requestType === 'Bulk Order Enquiry')
    ) {
      errors.notes =
        'Your enquiry basket is empty. Add products or choose Technical Support.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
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
    clearCart();
    setForm(INITIAL_FORM);
    pushToast(`Enquiry saved (${submission.referenceId})`, 'accent');
  };

  return (
    <div className="bg-[#F4F6F9] pb-16">
      <div className="border-b border-[#DCE2EA] bg-white">
        <div className="mx-auto max-w-[1360px] px-5 py-10 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#0077C8]">
            B2B Procurement Workflow
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
            Quotation & Enquiry
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4B5563]">
            Adjust bulk quantities from your cart and submit a local demonstration
            enquiry to receive an instant reference ID.
          </p>
        </div>
      </div>

      <div className="mx-auto mt-8 grid max-w-[1360px] grid-cols-1 gap-8 px-5 sm:px-8 lg:grid-cols-12">
        {/* Form Column */}
        <div className="lg:col-span-7">
          {lastSubmitted && (
            <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <h2 className="font-display text-base font-bold text-emerald-900">
                    Enquiry Recorded Locally
                  </h2>
                  <p className="mt-1 text-sm text-emerald-800">
                    Reference ID:{' '}
                    <span className="font-mono font-bold">
                      {lastSubmitted.referenceId}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-xl border border-[#DCE2EA] bg-white p-6 shadow-sm sm:p-8"
          >
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Contact & Request Details
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="h-10 w-full rounded-md border border-[#C3CCD8] px-3 text-sm text-[#111827] focus:border-[#0077C8] focus:outline-none"
                />
                {formErrors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.fullName}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
                  Company Name
                </label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="h-10 w-full rounded-md border border-[#C3CCD8] px-3 text-sm text-[#111827] focus:border-[#0077C8] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="h-10 w-full rounded-md border border-[#C3CCD8] px-3 text-sm text-[#111827] focus:border-[#0077C8] focus:outline-none"
                />
                {formErrors.email && (
                  <p className="mt-1 text-xs text-red-600">{formErrors.email}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="h-10 w-full rounded-md border border-[#C3CCD8] px-3 text-sm text-[#111827] focus:border-[#0077C8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
                Request Type
              </label>
              <select
                value={form.requestType}
                onChange={(e) =>
                  setForm({ ...form, requestType: e.target.value as EnquiryType })
                }
                className="h-10 w-full rounded-md border border-[#C3CCD8] bg-white px-3 text-sm text-[#111827] focus:border-[#0077C8] focus:outline-none"
              >
                {ENQUIRY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
                Project Notes / Requirements
              </label>
              <textarea
                rows={4}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Share delivery timelines, compatibility questions, or quantity targets..."
                className="w-full rounded-md border border-[#C3CCD8] p-3 text-sm text-[#111827] focus:border-[#0077C8] focus:outline-none"
              />
              {formErrors.notes && (
                <p className="mt-1 text-xs text-red-600">{formErrors.notes}</p>
              )}
            </div>

            <Button type="submit" size="lg" className="w-full">
              Submit Demo Enquiry
            </Button>
          </form>
        </div>

        {/* Basket & History Column */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-[#DCE2EA] bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Quotation Basket
            </h2>

            {cart.length === 0 ? (
              <div className="py-10 text-center">
                <ShoppingCart className="mx-auto h-8 w-8 text-[#9CA3AF]" />
                <p className="mt-3 text-sm text-[#4B5563]">
                  Your basket is empty.
                </p>
                <div className="mt-4">
                  <ButtonLink to="/products" variant="secondary" size="sm">
                    Browse Products
                  </ButtonLink>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <ul className="divide-y divide-[#EAEEF3]">
                  {cart.map(({ product, quantity }) => (
                    <li key={product.id} className="flex gap-3 py-4">
                      <StudioImage
                        src={product.image}
                        alt={product.title}
                        className="h-16 w-16 shrink-0 rounded-lg border border-[#DCE2EA] p-2"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/products/${product.id}`}
                          className="line-clamp-1 text-sm font-semibold text-[#111827] hover:text-[#0077C8]"
                        >
                          {product.title}
                        </Link>
                        <p className="text-xs text-[#6B7280]">
                          {formatCategoryLabel(product.category)} · {formatSkuCode(product.id)}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded border border-[#C3CCD8]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.id, quantity - 1)}
                              className="px-2 py-1 text-[#374151] hover:bg-[#F4F6F9] cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-2 font-mono text-xs font-semibold">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.id, quantity + 1)}
                              className="px-2 py-1 text-[#374151] hover:bg-[#F4F6F9] cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#111827]">
                              {formatCurrency(product.price * quantity)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeFromCart(product.id)}
                              className="text-[#6B7280] hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex items-center justify-between border-t border-[#DCE2EA] pt-4 text-base font-bold">
                  <span>Estimated Total</span>
                  <span className="font-mono text-[#0077C8]">
                    {formatCurrency(cartSubtotal)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {enquiries.length > 0 && (
            <div className="rounded-xl border border-[#DCE2EA] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#111827]">
                  Saved Enquiries ({enquiries.length})
                </h2>
                <button
                  type="button"
                  onClick={clearEnquiries}
                  className="text-xs font-semibold text-[#6B7280] hover:text-red-600 cursor-pointer"
                >
                  Clear History
                </button>
              </div>
              <ul className="mt-4 space-y-3">
                {enquiries.slice(0, 5).map((enq) => (
                  <li
                    key={enq.referenceId}
                    className="rounded-lg border border-[#EAEEF3] bg-[#F4F6F9] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[#0077C8]">
                        {enq.referenceId}
                      </span>
                      <Badge tone="neutral">{enq.requestType}</Badge>
                    </div>
                    <p className="mt-1 font-medium text-[#111827]">
                      {enq.fullName} · {formatCurrency(enq.totalAmount)}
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
