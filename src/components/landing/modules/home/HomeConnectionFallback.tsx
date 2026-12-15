'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  WifiOff,
  RefreshCw,
  PhoneCall,
  ShieldCheck,
  Clock,
  Headset,
} from 'lucide-react';
import { clearProxyUnreachable } from '@/utils/proxyFallback';
import { resetBackendDownStatus } from '@/utils/backendStatus';
import { generalInstance } from '@/utils/services';

import { cn } from '@/utils/utils';

type ConnectionFallbackCardProps = {
  onRetry?: () => Promise<void> | void;
  className?: string;
};

export function ConnectionFallbackCard({
  onRetry,
  className,
}: ConnectionFallbackCardProps = {}) {
  const queryClient = useQueryClient();
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetry = async () => {
    setIsRetrying(true);
    clearProxyUnreachable();
    resetBackendDownStatus();

    try {
      await generalInstance('/config/main');
    } catch {
      // Backend failure interceptor will automatically restore fallback state
    }

    if (onRetry) {
      await onRetry();
    }

    await queryClient.invalidateQueries();
    await queryClient.refetchQueries({ type: 'active' });
    setTimeout(() => setIsRetrying(false), 1000);
  };

  return (
    <section
      dir="rtl"
      aria-live="polite"
      className={cn(
        'mx-auto mt-6 w-full rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-[0_1rem_2.5rem_rgba(0,0,0,0.04)] sm:p-10 lg:mt-10',
        className,
      )}
    >
      <div className="flex flex-col items-center text-center">
        <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-cs-red/10 text-cs-red ring-1 ring-cs-red/20">
          <WifiOff className="size-8" strokeWidth={1.8} />
        </div>

        <h2 className="text-xl font-extrabold text-zinc-900 sm:text-2xl">
          در حال حاضر ارتباط با سرور برقرار نشد
        </h2>

        <p className="mt-3 max-w-xl text-sm font-medium leading-7 text-zinc-600 sm:text-base">
          دریافت فهرست هتل‌ها و اطلاعات سایت با اختلال یا کندی موقت مواجه شده
          است. لطفاً اتصال اینترنت خود را بررسی کرده و چند لحظه دیگر دوباره تلاش
          کنید.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRetry}
            disabled={isRetrying}
            className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-cs-red px-6 text-sm font-bold text-white shadow-sm transition hover:bg-red-700 disabled:opacity-70"
          >
            <RefreshCw
              className={`size-4 ${isRetrying ? 'animate-spin' : ''}`}
              strokeWidth={2.2}
            />
            <span>
              {isRetrying ? 'در حال تلاش مجدد...' : 'تلاش مجدد برای بارگذاری'}
            </span>
          </button>

          <Link
            href="/contact-us"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-5 text-sm font-bold text-zinc-800 transition hover:bg-zinc-100"
          >
            <Headset className="size-4 text-zinc-600" strokeWidth={2} />
            <span>تماس با پشتیبانی</span>
          </Link>
        </div>
      </div>

      <div className="mt-9 grid gap-4 border-t border-zinc-100 pt-7 sm:grid-cols-3">
        <div className="flex items-start gap-3 rounded-xl bg-[#F8F8F8] p-4">
          <div className="shadow-xs flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-cs-red">
            <Clock className="size-5" strokeWidth={2} />
          </div>
          <div className="space-y-1 text-right">
            <p className="text-sm font-bold text-zinc-800">
              اختلال موقت ارتباط
            </p>
            <p className="text-xs font-medium leading-5 text-zinc-500">
              به محض پاسخ‌دهی سرور، هتل‌ها و پیشنهادهای ویژه به‌صورت خودکار
              نمایش داده می‌شوند.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl bg-[#F8F8F8] p-4">
          <div className="shadow-xs flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-cs-red">
            <ShieldCheck className="size-5" strokeWidth={2} />
          </div>
          <div className="space-y-1 text-right">
            <p className="text-sm font-bold text-zinc-800">
              اطلاعات شما محفوظ است
            </p>
            <p className="text-xs font-medium leading-5 text-zinc-500">
              رزروها، سوابق پرداخت و تیکت‌های پشتیبانی شما بدون هیچ تغییری در
              سیستم ذخیره هستند.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl bg-[#F8F8F8] p-4">
          <div className="shadow-xs flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-cs-red">
            <PhoneCall className="size-5" strokeWidth={2} />
          </div>
          <div className="space-y-1 text-right">
            <p className="text-sm font-bold text-zinc-800">پشتیبانی ۲۴ ساعته</p>
            <p className="text-xs font-medium leading-5 text-zinc-500">
              برای راهنمایی فوری می‌توانید با شماره{' '}
              <span dir="ltr" className="font-bold text-zinc-700">
                021-22347613
              </span>{' '}
              تماس بگیرید.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeConnectionFallback() {
  // توسط BackendConnectionGate در لایوت اصلی مدیریت می‌شود تا هنگام قطع بک‌اند فقط همین کارت نمایش داده شود
  return null;
}
