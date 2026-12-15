---
title: تشریح بخش‌به‌بخش کد src/utils/axios.ts
summary: توضیح کامل کلاینت Axios احراز هویت‌شده، رفرش خودکار توکن بدون حلقه، پراکسی و Fallback مستقیم و گزارش وضعیت بک‌اند.
---

# تشریح خط‌به‌خط فایل `src/utils/axios.ts`

این فایل کلاینت اصلی `axiosInstance` است که تمام درخواست‌های نیازمند توکن کاربر (مثل داشبورد، علاقه‌مندی‌ها، نظرات و مراحل پرداخت) از طریق آن ارسال می‌شوند.

## بخش ۱: تعیین آدرس پایه (`getBaseUrl`)

- در مرورگر (`typeof window !== 'undefined'`): همیشه به `/api/v1` درخواست می‌زند تا از Route Handler پراکسی Next.js (`src/app/api/v1/[...path]/route.ts`) عبور کند و مشکل CORS یا افشای کوکی رخ ندهد.
- در سرور (SSR): از `NEXT_PUBLIC_API_BASE_URL` یا در dev از `127.0.0.1:8000` و در پروداکشن از `https://cps.safarnameh24.com/api/v1` استفاده می‌کند.
- گزینه `withCredentials: true` روی کلاینت فعال است تا کوکی‌های HttpOnly ارسال شوند.

## بخش ۲: Interceptor درخواست (`request.use`)

1. اگر Access Token از `getStoredAccessToken()` در `src/utils/authCookies.ts` موجود باشد و هدر `Authorization` ست نشده باشد، خودکار `Bearer ${token}` را اضافه می‌کند.
2. اگر پراکسی موقتاً از کار افتاده باشد (`isProxyUnreachable()` فقط روی دامنه `safarnameh24.com`)، آدرس پایه را به `DIRECT_API_BASE_URL` تغییر می‌دهد و اسلش پایانی مورد نیاز Django را با `ensureTrailingSlash` اضافه می‌کند.

## بخش ۳: Interceptor پاسخ و رفرش هم‌زمان توکن (`response.use` و `refreshAccessToken`)

- در پاسخ موفق: `reportBackendSuccess()` از `src/utils/backendStatus.ts` صدا زده می‌شود تا وضعیت سایت سالم علامت بخورد.
- در خطای Gateway/Timeout پراکسی: با `markProxyUnreachable()` یک بار درخواست را به صورت مستقیم تکرار می‌کند.
- در خطای غیر از `401` (یا اگر درخواست قبلاً `_retry` شده یا خودش `/token/refresh/` بوده باشد): خطا را برمی‌گرداند تا حلقه بی‌نهایت رخ ندهد.
- **جلوگیری از Race Condition روی رفرش توکن:**
  - متغیر مشترک `refreshPromise` باعث می‌شود اگر ۵ درخواست هم‌زمان خطای `401` بگیرند، فقط **یک** درخواست به `/token/refresh/` ارسال شود و بقیه منتظر نتیجه همان Promise بمانند.
  - همچنین اگر نه `refreshToken` و نه `hasAuthHint()` وجود داشته باشد، درخواست رفرش بی‌فایده برای کاربران مهمان ارسال نمی‌شود.
  - اگر رفرش شکست خورد، توکن‌ها پاک می‌شوند و درخواست اصلی برای امنیت (به‌ویژه در پرداخت) به‌صورت مهمان تکرار نمی‌گردد.
