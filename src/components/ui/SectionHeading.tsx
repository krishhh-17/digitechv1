import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  actionTo?: string;
  id?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  actionLabel,
  actionTo,
  id,
}: SectionHeadingProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#0077C8]">
            {eyebrow}
          </p>
        )}
        <h2
          id={id}
          className="mt-1 font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-[#4B5563]">
            {description}
          </p>
        )}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0077C8] transition-colors hover:text-[#005FA3] whitespace-nowrap shrink-0"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
