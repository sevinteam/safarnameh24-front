---
title: تشریح بخش‌به‌بخش کد src/components/landing/shared/MainWrapper.tsx
summary: توضیح تنظیمات کش React Query، بررسی وضعیت coming-soon، چیدمان تمام Providerهای سراسری و کنترل خطا/توست‌ها.
---

# تشریح خط‌به‌خط فایل `src/components/landing/shared/MainWrapper.tsx`

این کامپوننت کلاینت (`'use client'`) لایه محافظ و تامین‌کننده تمام کانتکست‌ها در ریشه پروژه (`src/app/layout.tsx`) است.

## بخش ۱: پیکربندی کلاینت React Query (`useState(() => new QueryClient(...))`)

- ساخت `QueryClient` به‌صورت lazy داخل `useState` باعث می‌شود با رندر مجدد کامپوننت، کش داده‌ها پاک نشود.
- تنظیمات `defaultOptions.queries`:
  - `retry: 1` — در خطاهای شبکه فقط ۱ بار تلاش مجدد می‌کند تا صفحه سریع پاسخ دهد.
  - `staleTime: 1000 * 60 * 5` (۵ دقیقه) — داده‌های دریافت‌شده تا ۵ دقیقه تازه محسوب می‌شوند و در جابه‌جایی بین صفحات درخواست تکراری نمی‌زند.
  - `gcTime: 1000 * 60 * 15` (۱۵ دقیقه) — نگهداری کش در حافظه رم.
  - `refetchOnWindowFocus: false`، `refetchOnMount: false`، `refetchOnReconnect: false` — جلوگیری از چشمک زدن یا لودینگ ناگهانی هنگام تغییر تب مرورگر یا بازگشت کاربر به صفحه قبلی.

## بخش ۲: بررسی وضعیت حالت «به‌زودی» (`useEffect` روی `/config/coming-soon/`)

- بلافاصله پس از مانت شدن کلاینت، با `generalInstance('/config/coming-soon/')` وضعیت سایت را از بک‌اند چک می‌کند.
- برای جلوگیری از کرش در ساختارهای مختلف پاسخ، هم `response?.data?.data?.is_active` و هم `response?.data?.is_active` چک می‌شوند.
- با فلگ `isMounted` در Cleanup، در صورت Unmount شدن کامپوننت دیگر `setActive` صدا زده نمی‌شود.

## بخش ۳: سلسله‌مراتب Providerها و کنترل خروجی

1. اگر `isError` فعال شود، کامپوننت `src/components/landing/shared/ServerError.tsx` رندر می‌شود.
2. اگر `isActive` (حالت Coming Soon) فعال باشد، فقط کامپوننت `ComingSoon` نمایش داده می‌شود.
3. در حالت عادی، Providerها به ترتیب زیر دور کل `{props.children}` قرار می‌گیرند:
   - `UserAccountProvider` (وضعیت ورود و مدال کاربر)
   - `HotelOrCityProvider` (شهر یا هتل انتخابی در جستجو)
   - `DatePickerProvider` (تاریخ ورود و خروج)
   - `PassengersProvider` (تعداد اتاق و نفرات)
   - `AuthHandler` داخل `<Suspense fallback={null}>` (همگام‌سازی پارامترهای ورود)
   - `HotelQueryProvider` (وضعیت لیست هتل‌ها)
   - `NuqsAdapter` (اتصال کتابخانه `nuqs` به Next.js App Router برای خواندن/نوشتن فیلترهای URL)
   - `ToastContainer` با `zIndex: 99999` برای نمایش اعلان‌ها روی تمام مدال‌ها.

- **نکته توسعه:** هر کانتکست جدیدی که هم در لندینگ و هم در داشبورد نیاز است باید داخل `MainWrapper.tsx` اضافه شود.
