'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ title, description, variant }: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [{ id, title, description, variant }, ...prev].slice(0, 3));
      setTimeout(() => {
        dismiss(id);
      }, 4500);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed top-3 right-3 z-[1000] flex flex-col gap-2 w-[calc(100vw-1.5rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((toast) => {
          const styles: Record<ToastVariant, string> = {
            info: 'bg-[#1c1917] text-stone-100 border-stone-700',
            success: 'bg-emerald-950 text-emerald-50 border-emerald-800',
            warning: 'bg-amber-950 text-amber-50 border-amber-800',
            error: 'bg-rose-950 text-rose-50 border-rose-800',
          };
          const iconColor: Record<ToastVariant, string> = {
            info: 'text-[#ea580c]',
            success: 'text-emerald-400',
            warning: 'text-amber-400',
            error: 'text-rose-400',
          };
          const Icon =
            toast.variant === 'success'
              ? CheckCircle2
              : toast.variant === 'warning' || toast.variant === 'error'
                ? AlertTriangle
                : Info;

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto animate-report-in rounded-xl border px-4 py-3 shadow-lg flex items-start gap-3 ${styles[toast.variant]}`}
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor[toast.variant]}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold leading-tight">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs opacity-85 mt-1 leading-snug">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="opacity-75 hover:opacity-100 p-1 -m-1 rounded-lg cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
