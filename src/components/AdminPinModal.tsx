import React, { useState } from 'react';
import { Lock, ShieldCheck, X, ArrowRight, KeyRound } from 'lucide-react';

interface AdminPinModalProps {
  open: boolean;
  expectedPin: string;
  onSuccess: () => void;
  onClose: () => void;
}

export const AdminPinModal: React.FC<AdminPinModalProps> = ({
  open,
  expectedPin,
  onSuccess,
  onClose,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === expectedPin) {
      setPin('');
      setError('');
      onSuccess();
    } else {
      setError(`Incorrect PIN. Demo PIN is ${expectedPin}.`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-tealbrand-900/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-fadeUp relative w-full max-w-md overflow-hidden rounded-3xl bg-white p-6 shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-ink-600 transition hover:bg-sand-100"
          aria-label="Close admin access modal"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-tealbrand-900 text-white">
          <ShieldCheck className="h-6 w-6" />
        </div>

        <h2 className="mt-4 font-display text-2xl font-bold text-ink-900">
          Admin Control Panel
        </h2>
        <p className="mt-1 text-sm text-ink-600">
          Manage destinations, configure <strong>Saathi AI</strong> bot behavior, review chat logs,
          and moderate community tips.
        </p>

        <div className="mt-4 rounded-2xl border border-saffron-100 bg-saffron-50 px-4 py-3 text-xs text-saffron-600">
          <div className="flex items-center gap-1.5 font-bold">
            <KeyRound className="h-3.5 w-3.5" />
            Quick Demo Access
          </div>
          <p className="mt-0.5 text-ink-600">
            Default demo PIN is <code className="rounded bg-white px-1.5 py-0.5 font-bold text-ink-900">{expectedPin}</code>. You can change or disable this PIN inside Admin Settings.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-600">
              Enter Admin PIN
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                type="password"
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  setError('');
                }}
                placeholder="Enter PIN (e.g. 1234)"
                autoFocus
                className="w-full rounded-xl border border-sand-200 bg-sand-50 py-2.5 pl-10 pr-4 text-sm font-semibold tracking-widest text-ink-900 outline-none transition focus:border-tealbrand-700 focus:bg-white"
              />
            </div>
            {error && <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-tealbrand-900 py-2.5 text-sm font-semibold text-white transition hover:bg-tealbrand-800"
          >
            Enter Admin Panel
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setPin('');
              setError('');
              onSuccess();
            }}
            className="w-full rounded-xl border border-sand-200 bg-sand-50 py-2 text-xs font-semibold text-tealbrand-800 transition hover:bg-tealbrand-50"
          >
            One-Click Demo Unlock (Skip PIN)
          </button>
        </form>
      </div>
    </div>
  );
};
