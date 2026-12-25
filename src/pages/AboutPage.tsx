import { useSiteContent } from '../context/SiteContentContext';
import { ButtonLink } from '../components/ui/Button';

export function AboutPage() {
  const { content } = useSiteContent();
  return (
    <div className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
          {content.about.title}
        </h1>
        <p className="mt-4 text-[17px] leading-relaxed text-[#475569]">
          {content.about.lead}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink to="/products" variant="primary" size="md">
            Browse catalogue
          </ButtonLink>
          <ButtonLink to="/enquiry" variant="secondary" size="md">
            Request a quote
          </ButtonLink>
        </div>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-10 border-t border-[#E2E8F0] pt-12 md:grid-cols-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            {content.about.card1Title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            {content.about.card1Body}
          </p>
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            {content.about.card2Title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            {content.about.card2Body}
          </p>
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            {content.about.card3Title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            {content.about.card3Body}
          </p>
        </div>
      </div>

    </div>
  );
}
