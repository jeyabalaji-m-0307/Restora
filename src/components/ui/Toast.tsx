import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { ToastMessage } from '../../types';

interface ToastContextValue {
  toast: (options: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_META = {
  success: {
    icon: CheckCircle2,
    iconColor: 'text-[#287A61]',
    border: 'border-[#287A61]/25',
  },
  error: {
    icon: XCircle,
    iconColor: 'text-[#DC2626]',
    border: 'border-[#DC2626]/25',
  },
  warning: {
    icon: AlertTriangle,
    iconColor: 'text-[#D97706]',
    border: 'border-[#D97706]/25',
  },
  info: {
    icon: Info,
    iconColor: 'text-[#6F4E37] dark:text-cyan-300',
    border: 'border-[#6F4E37]/20 dark:border-cyan-200/20',
  },
} as const;

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());
  const prefersReduced = useReducedMotion();

  const dismissToast = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timerId of timers.values()) {
        window.clearTimeout(timerId);
      }
      timers.clear();
    };
  }, []);

  const toast = useCallback(
    (options: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...options, id }]);
      const timerId = window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
      timersRef.current.set(id, timerId);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ toast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => {
            const meta = VARIANT_META[item.variant];
            const Icon = meta.icon;
            return (
              <motion.div
                key={item.id}
                initial={prefersReduced ? false : { opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                className={`pointer-events-auto crystal-glass-strong rounded-2xl border ${meta.border} shadow-xl px-4 py-3.5 flex items-start gap-3`}
              >
                <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${meta.iconColor}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--role-text)]">{item.title}</p>
                  {item.description && (
                    <p className="text-xs text-[var(--role-text-muted)] mt-0.5 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(item.id)}
                  aria-label={`Dismiss notification: ${item.title}`}
                  className="text-[var(--role-text-muted)] hover:text-[var(--role-text)] p-1 rounded-md cursor-pointer transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
