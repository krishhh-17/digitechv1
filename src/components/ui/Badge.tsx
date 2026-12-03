import type { ReactNode } from 'react';

type BadgeTone = 'blue' | 'navy' | 'neutral' | 'success' | 'cyan';

const TONE_CLASSES: Record<BadgeTone, string> = {
  blue: 'bg-[#EBF5FC] text-[#005FA3] border-[#BBDDF4]',
  navy: 'bg-[#0B1220] text-white border-[#0B1220]',
  neutral: 'bg-[#F4F6F9] text-[#4B5563] border-[#DCE2EA]',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cyan: 'bg-[#00A3E0]/15 text-[#7CE0FF] border-[#00A3E0]/40',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'blue', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
