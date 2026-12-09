import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Layers, Wrench } from 'lucide-react';
import { SectionHeading } from '../ui/SectionHeading';

const GUIDES = [
  {
    icon: Layers,
    category: 'Architecture',
    title: 'How our modular storefront is organized',
    summary:
      'Explore the structured folders for layout, homepage bands, product cards, hooks, and data configs.',
    to: '/about',
  },
  {
    icon: Wrench,
    category: 'Installation',
    title: 'Upgrading & compatibility best practices',
    summary:
      'Learn how to match categories, compare API fields, and prepare hardware supply lists safely.',
    to: '/about',
  },
  {
    icon: BookOpen,
    category: 'Procurement',
    title: 'Preparing a bulk quotation enquiry',
    summary:
      'Step-by-step guide to adding items, setting quantities, and saving reference summaries locally.',
    to: '/enquiry',
  },
];

export function ResourcesSection() {
  return (
    <section className="mx-auto max-w-[1360px] px-5 pt-16 sm:px-8">
      <SectionHeading
        eyebrow="Guides & Support"
        title="Learn & Upgrade Smarter"
        description="Helpful resources modeled after Crucial's educational support hub."
        actionLabel="Visit Support Center"
        actionTo="/about"
      />

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        {GUIDES.map(({ icon: Icon, category, title, summary, to }) => (
          <Link
            key={title}
            to={to}
            className="group flex flex-col rounded-xl border border-[#DCE2EA] bg-white p-6 transition-all duration-150 hover:border-[#0077C8] hover:shadow-md"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EBF5FC] text-[#0077C8]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#0077C8]">
              {category}
            </p>
            <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-[#111827] group-hover:text-[#0077C8]">
              {title}
            </h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4B5563]">
              {summary}
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0077C8]">
              <span>Read guide</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
