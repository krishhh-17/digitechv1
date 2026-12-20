import { Link } from 'react-router-dom';
import { SectionHeading } from '../ui/SectionHeading';

export function EnquiryWorkflow() {
  return (
    <section
      aria-labelledby="workflow-heading"
      className="border-t border-[#E2E8F0] bg-[#F5F7FA] py-20"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <SectionHeading
          id="workflow-heading"
          title="How quotation enquiries work"
          description="Keep your shortlist in this browser, then submit your request directly to our quotation team."
          actionLabel="Open enquiry form"
          actionTo="/enquiry"
        />

        <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3">
          <div className="border-t border-[#CBD5E1] pt-5">
            <h3 className="font-display text-lg font-bold text-[#0F172A]">
              Build a supply cart
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">
              Add items from any category and adjust quantities in the cart
              drawer or on the enquiry page.
            </p>
          </div>
          <div className="border-t border-[#CBD5E1] pt-5">
            <h3 className="font-display text-lg font-bold text-[#0F172A]">
              Save items to compare
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">
              Mark up to three products to inspect price, rating, category, and
              specifications together on the{' '}
              <Link
                to="/compare"
                className="text-[#0070B8] underline underline-offset-4 hover:text-[#005A94]"
              >
                compare page
              </Link>
              .
            </p>
          </div>
          <div className="border-t border-[#CBD5E1] pt-5">
            <h3 className="font-display text-lg font-bold text-[#0F172A]">
              Receive a reference ID
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">
              Submit the enquiry form to verify unit pricing on the server and
              receive a tracking reference ID.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
