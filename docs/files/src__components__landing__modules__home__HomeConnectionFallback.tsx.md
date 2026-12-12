---
title: تشریح بخش‌به‌بخش کد src/components/landing/modules/home/HomeConnectionFallback.tsx
summary: توضیح نحوه نمایش بنر قطع ارتباط موقت با سرور و منطق دکمه تلاش مجدد (پاک کردن Cooldown و Refetch).
---

# تشریح خط‌به‌خط فایل `src/components/landing/modules/home/HomeConnectionFallback.tsx`

این فایل دو کامپوننت `ConnectionFallbackCard` و `HomeConnectionFallback` را برای مدیریت زیبا و بدون کرش زمان قطعی موقت سرور یا اینترنت ارائه می‌دهد.

## بخش ۱: شنود زنده وضعیت بک‌اند (`HomeConnectionFallback`)

- با استفاده از هوک `useSyncExternalStore(subscribeBackendStatus, getBackendStatusSnapshot, () => false)` از `src/utils/backendStatus.ts` بدون نیاز به State اضافی به وضعیت سلامت سرور گوش می‌دهد.
- مقدار سوم (`() => false`) برای رندر سمت سرور (SSR Hydration safe) تنظیم شده است.
- تا زمانی که بک‌اند سالم است خروجی `null` است و هیچ فضای اضافی اشغال نمی‌کند.

## بخش ۲: عملیات دکمه «تلاش مجدد» (`handleRetry`)

هنگامی که کاربر روی دکمه تلاش مجدد کلیک می‌کند به ترتیب زیر عمل می‌شود:

1. `clearProxyUnreachable()` — تایمر ۶۰ ثانیه‌ای Fallback مستقیم را پاک می‌کند تا دوباره اتصال استاندارد تست شود.
2. `resetBackendDownStatus()` — فلگ خطای سراسری `backendStatus` را ریست می‌کند.
3. درخواست تست سلامت به `generalInstance('/config/main')` ارسال می‌شود.
4. در صورت وجود `onRetry` سفارشی (مثل `refetch` لیست هتل‌ها) اجرا شده و سپس `queryClient.invalidateQueries()` و `queryClient.refetchQueries({ type: 'active' })` همه داده‌های صفحه را تازه می‌کنند.
