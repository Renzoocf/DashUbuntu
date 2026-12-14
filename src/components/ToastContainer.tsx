import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { ToastItem } from '../hooks/useHomelabSimulation';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 right-4 left-4 z-50 flex flex-col gap-2 sm:left-auto sm:bottom-5 sm:w-96 pointer-events-none"
    >
      {toasts.map((toast) => {
        const icon =
          toast.variant === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : toast.variant === 'warning' ? (
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          ) : toast.variant === 'error' ? (
            <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <Info className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
          );

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-white/10 bg-[#141418]/95 p-3.5 shadow-2xl backdrop-blur-xl"
          >
            {icon}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-zinc-100">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-[11px] text-zinc-400 leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Cerrar notificación"
              className="rounded-md p-1 text-zinc-500 hover:bg-white/5 hover:text-zinc-300 transition"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
