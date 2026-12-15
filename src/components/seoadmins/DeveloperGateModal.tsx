'use client';

import { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldAlert, X } from 'lucide-react';

type Props = {
  open: boolean;
  onClose: () => void;
  onUnlocked: () => void;
};

const DEVELOPER_PASS = 'alirezazzz9419@';

export default function DeveloperGateModal({ open, onClose, onUnlocked }: Props) {
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim() === DEVELOPER_PASS) {
      sessionStorage.setItem('zarvan_dev_unlocked', '1');
      setPassword('');
      setError('');
      onUnlocked();
    } else {
      setError('رمز عبور اشتباه است. لطفاً رمز معتبر بخش فنی را وارد کنید.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">احراز هویت پنل برنامه‌نویس</h2>
              <p className="text-xs text-slate-500">دسترسی به ابزارهای فنی، کدهای اصلاحی و شبیه‌سازها</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="بستن"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="seo-dev-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
              رمز عبور بخش فنی
            </label>
            <div className="relative">
              <input
                id="seo-dev-password"
                type={showPass ? 'text' : 'password'}
                dir="ltr"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter developer password..."
                autoFocus
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass((prev) => !prev)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                aria-label="نمایش رمز"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {error && (
              <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              بازگشت به نمای کارفرما
            </button>
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              تایید و بازگشایی پنل
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
