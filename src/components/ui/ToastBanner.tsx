import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function ToastBanner() {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 sm:bottom-6 sm:right-6"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex min-w-[260px] max-w-sm items-center gap-3 rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ${
            toast.tone === 'error'
              ? 'border-red-200 bg-white text-red-700'
              : toast.tone === 'neutral'
                ? 'border-[#E2E8F0] bg-white text-[#0F172A]'
                : 'border-[#0070B8]/25 bg-[#0F172A] text-white'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
          ) : toast.tone === 'neutral' ? (
            <Info className="h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
          )}
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className={`rounded p-0.5 transition-colors cursor-pointer ${
              toast.tone === 'accent'
                ? 'text-white/70 hover:text-white'
                : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
