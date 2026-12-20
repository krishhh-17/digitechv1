import { X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ToastBanner() {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm shadow-xl transition-opacity duration-150 ${
            toast.tone === 'error'
              ? 'border-[#B45309] bg-[#1F1710] text-[#FCD34D]'
              : toast.tone === 'accent'
              ? 'border-[#3A4254] bg-[#141821] text-[#F3F5F8]'
              : 'border-[#232834] bg-[#12151C] text-[#B2BAC8]'
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#8C96A8] hover:text-[#F3F5F8] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
