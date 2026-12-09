import { Award, Headphones, ShieldCheck, Truck } from 'lucide-react';

const TRUST_ITEMS = [
  {
    icon: Truck,
    title: 'Fast Demo Dispatch',
    copy: 'Clear pricing and streamlined supply baskets ready for quotation review.',
  },
  {
    icon: ShieldCheck,
    title: 'Compare With Confidence',
    copy: 'Evaluate up to 3 products side by side with exact API data fields.',
  },
  {
    icon: Headphones,
    title: 'Dedicated B2B Support',
    copy: 'Guided enquiry workflows for bulk orders and installation consultations.',
  },
  {
    icon: Award,
    title: 'Structured Architecture',
    copy: 'Built for speed, accessibility, and clean component maintainability.',
  },
];

export function TrustStrip() {
  return (
    <section className="mx-auto max-w-[1360px] px-5 pt-12 sm:px-8">
      <div className="grid grid-cols-1 gap-6 rounded-xl border border-[#DCE2EA] bg-[#F4F6F9] p-6 sm:grid-cols-2 lg:grid-cols-4">
        {TRUST_ITEMS.map(({ icon: Icon, title, copy }) => (
          <div key={title} className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#0077C8] shadow-sm">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#111827]">
                {title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
                {copy}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
