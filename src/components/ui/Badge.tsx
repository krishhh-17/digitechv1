import type { ReactNode } from 'react';

type BadgeTone = 'blue' | 'navy' | 'neutral' | 'success' | 'cyan';

const TONE_CLASSES: Record<BadgeTone, string> = {
  blue: 'text-[#0070B8] bg-[#EEF6FC]',
  navy: 'text-white bg-[#0F172A]',
  neutral: 'text-[#475569] bg-[#F5F7FA]',
  success: 'text-emerald-800 bg-emerald-50',
  cyan: 'text-[#E0F2FE] bg-white/10',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
