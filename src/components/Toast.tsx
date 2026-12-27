import React from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';

export interface ToastItem {
  id: number;
  message: string;
  tone?: 'success' | 'info' | 'error';
}

export const ToastStack: React.FC<{ toasts: ToastItem[]; onDismiss: (id: number) => void }> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[100] flex max-w-sm flex-col gap-2">
      {toasts.map((t) => {
        const Icon =
          t.tone === 'error' ? AlertCircle : t.tone === 'info' ? Info : CheckCircle2;
        const color =
          t.tone === 'error'
            ? 'border-red-200 bg-red-50 text-red-900'
            : t.tone === 'info'
              ? 'border-tealbrand-200 bg-white text-ink-900'
              : 'border-emerald-200 bg-white text-ink-900';
        const iconColor =
          t.tone === 'error'
            ? 'text-red-600'
            : t.tone === 'info'
              ? 'text-tealbrand-700'
              : 'text-emerald-600';
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onDismiss(t.id)}
            className={`animate-fadeUp flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left text-sm font-medium shadow-elevated transition hover:opacity-95 ${color}`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
            <span>{t.message}</span>
          </button>
        );
      })}
    </div>
  );
};
