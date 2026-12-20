import { Link } from 'react-router-dom';

interface SectionHeadingProps {
  title: string;
  description?: string;
  actionLabel?: string;
  actionTo?: string;
  id?: string;
}

export function SectionHeading({
  title,
  description,
  actionLabel,
  actionTo,
  id,
}: SectionHeadingProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2
          id={id}
          className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#475569]">
            {description}
          </p>
        )}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="text-sm font-medium text-[#0070B8] underline underline-offset-4 transition-colors hover:text-[#005A94] whitespace-nowrap shrink-0"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
