---
title: تشریح خط‌به‌خط کد src/components/landing/shared/BackendConnectionGate.tsx
summary: توضیح کامل گارد پایش سلامت بک‌اند، بررسی خطاهای React Query و نمایش کارت خطای ارتباطی در صورت قطعی سرور.
---

# تشریح خط‌به‌خط فایل `src/components/landing/shared/BackendConnectionGate.tsx`

این کامپوننت وظیفه مانیتور کردن وضعیت سلامت ارتباط با سرور بک‌اند را در صفحات لندینگ بر عهده دارد.

## بررسی خط‌به‌خط و ساختار کد

- **خط ۱ تا ۱۲ (ایمپورت‌ها):**
  - هوک‌های `useEffect` و `useSyncExternalStore` از React.
  - `usePathname` برای بررسی مسیر فعلی URL.
  - `useQueryClient` از TanStack React Query برای بررسی وضعیت کش کوئری‌ها.
  - ابزارهای پایش وضعیت از `src/utils/backendStatus.ts` (`getBackendStatusSnapshot`, `isBackendDownError`, `markBackendDownNow`, `subscribeBackendStatus`).
- **خط ۲۰ تا ۳۰ (ثوابت پایش):**
  - `CORE_QUERY_PREFIXES`: پیشوند کوئری‌های کلیدی مثل پیکربندی اصلی، بنرها، هتل‌های پیشنهادی، شهرهای پربازدید و لیست هتل‌ها که سلامت آن‌ها نشان‌دهنده دسترسی به بک‌اند است.
  - `BYPASS_PATHS`: مسیرهایی مثل `/contact-us` یا `/privacypolicy` که حتی در زمان قطعی موقت سرور نیز باید محتوای استاتیک خود را نشان دهند و به صفحه خطا هدایت نشوند.
- **خط ۳۲ تا ۴۱ (`BackendConnectionGate` و `useSyncExternalStore`):**
  - با استفاده از `useSyncExternalStore` به تغییرات وضعیت سلامت بک‌اند (`backendDown`) گوش می‌دهد تا در سراسر لندینگ واکنش نشان دهد.
- **خط ۴۲ تا ۷۵ (`evaluateCache` و بررسی کوئری‌ها):**
  - این `useEffect` تمام کش کوئری‌های React Query را بررسی می‌کند.
  - اگر کوئری‌های کلیدی (`isCore`) دچار خطای قطعی بک‌اند (`isBackendDownError`) شده باشند و تعداد خطاهای هسته به حد نصاب (۲ خطا یا بیشتر) برسد، با `markBackendDownNow()` وضعیت قطع سراسری سرور فعال می‌شود.
  - با `queryClient.getQueryCache().subscribe(...)` هر تغییر در وضعیت کوئری‌ها بلافاصله ارزیابی می‌شود.
- **خط ۷۷ تا ۸۷ (نمایش کارت خطا):**
  - اگر بک‌اند قطع باشد (`isBackendDown`) و در مسیرهای مستثنی (`isBypassedRoute`) نباشیم، محتوای صفحه جای خود را به `<ConnectionFallbackCard />` می‌دهد تا کاربر دکمه تلاش مجدد را داشته باشد.
- **خط ۸۹ تا ۹۵ (رندر عادی):**
  - در حالت عادی، `{children}`، نوار پایین موبایل (`bottomBar`) و فوتر (`footer`) به کاربر نمایش داده می‌شوند.
