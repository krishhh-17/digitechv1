import { ArrowRight, FileText, GitCompareArrows } from 'lucide-react';
import { ButtonLink } from '../ui/Button';
import { Badge } from '../ui/Badge';

export function PromoBanners() {
  return (
    <section className="mx-auto max-w-[1360px] px-5 pt-16 sm:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B1220] to-[#162238] p-8 text-white sm:p-10">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#00A3E0]/20 blur-3xl" />
          <Badge tone="cyan">Comparison Tool</Badge>
          <h3 className="mt-4 max-w-sm font-display text-2xl font-bold leading-snug">
            Compare specs side by side before you commit.
          </h3>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">
            Select up to 3 products from the catalogue to review pricing,
            ratings, categories, and descriptions in a clean comparison matrix.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <ButtonLink to="/compare" variant="primary" size="md">
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
              <span>Open Compare Matrix</span>
            </ButtonLink>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#BBDDF4] bg-[#EBF5FC] p-8 text-[#0B1220] sm:p-10">
          <Badge tone="blue">B2B Procurement</Badge>
          <h3 className="mt-4 max-w-sm font-display text-2xl font-bold leading-snug">
            Need bulk quantities or a formal quotation?
          </h3>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#374151]">
            Transfer your cart straight into our quotation enquiry builder,
            specify project notes, and receive a local demo reference ID.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <ButtonLink to="/enquiry" variant="dark" size="md">
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Start Quotation</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
