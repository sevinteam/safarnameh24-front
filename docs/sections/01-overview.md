---
title: معرفی کلی، معماری و فایل‌های ریشه
category: شروع سریع
order: 1
summary: آشنایی با ساختار کلی فرانت‌اند زروان تریپ، فایل‌های پیکربندی ریشه و لایوت اصلی پروژه.
---

# معرفی کلی پروژه زروان تریپ

این مستندات برای توسعه‌دهندگان فرانت‌اند طراحی شده است تا پیش از تغییر در هر بخش، دقیقاً بدانند **هر فایل چه وظیفه‌ای دارد، چه تغییراتی تاکنون روی آن انجام شده و برای ادامه توسعه به کجا مراجعه کنند**.

## پشته فناوری (Tech Stack)

| ابزار / کتابخانه | کاربرد در پروژه |
| --- | --- |
| Next.js 16 (App Router) | مسیریابی، رندر سمت سرور (SSR)، ISR، فایل `src/proxy.ts`، متادیتا و Route Handlerها |
| React 19 + TypeScript | ساختار کامپوننت‌ها، Server/Client Components و تایپ‌سیفتی |
| Tailwind CSS + Radix UI | طراحی رابط کاربری، مدال‌ها، دراپ‌داون‌ها و آکاردئون‌ها |
| TanStack React Query | مدیریت کش سمت کلاینت، اسکرول بی‌نهایت و همگام‌سازی SSR با `HydrationBoundary` |
| Recharts + Motion | نمودارهای تحلیلی پنل `/seoadmins` و داشبورد و انیمیشن‌های رابط کاربری |
| nuqs | همگام‌سازی وضعیت فیلترهای جستجو با Query String آدرس |
| react-hook-form + zod | مدیریت فرم‌های رزرو، تماس با ما و اعتبارسنجی ورودی کاربر |

## شرح فایل‌های ریشه و پیکربندی اصلی

| مسیر فایل | وظیفه و پیاده‌سازی انجام‌شده | نکات برای ادامه کار فرانت‌اند |
| --- | --- | --- |
| `package.json` | تعریف اسکریپت‌های `dev` (پورت ۳۰۰۰)، `build`، `start` و وابستگی‌ها (`next`, `react-query`, `recharts`, `motion`, `nuqs`, `lucide-react`, `swiper`, `leaflet`, `zod`). | برای اجرای لوکال `npm run dev` استفاده کنید؛ مستندات فقط روی محیط `development` فعال است. |
| `next.config.ts` | پیکربندی لودر تصاویر اختصاصی (`src/lib/imageLoader.ts`)، هدرهای امنیتی و `X-Robots-Tag: noindex, nofollow` برای `/admins/*` و `/seoadmins/*`، `allowedDevOrigins` و دامنه‌های مجاز تصویر. | هنگام افزودن دامنه تصویر جدید یا پنل خصوصی جدید، تنظیمات `images.remotePatterns` و `headers()` اینجا بررسی شود. |
| `.env.example` | الگوی متغیرهای محیطی پروژه شامل `NEXT_PUBLIC_API_BASE_URL`، `APP_URL` و `DOCS_ACCESS_PASSWORD`. | مقادیر حساس را هرگز در گیت کامیت نکنید و فایل `.env.local` را فقط روی سیستم خودتان بسازید. |
| `.dockerignore` | جلوگیری از کپی شدن فایل‌های اضافی و پوشه `docs/` در ایمیج Docker پروداکشن. | برای اطمینان از عدم انتشار مستندات روی سرور، نام `docs` همیشه باید در این فایل بماند. |
| `.gitignore` | نادیده گرفتن `docs/.auth-hash.json` تا هش رمز عبور لوکال فرانت‌اندکار وارد مخزن گیت نشود. | فایل‌های `.md` داخل `docs/sections/` در گیت نگهداری می‌شوند تا تیم فرانت به آن‌ها دسترسی داشته باشد. |
| `src/proxy.ts` | لایه Proxy در Next.js 16 برای تزریق هدر `X-Robots-Tag: noindex, nofollow, noarchive` روی دامنه تستی `dev.safarnameh24.com` (و تمام دامنه‌های غیر از `safarnameh24.com`) و مسیرهای خصوصی (`/seoadmins`, `/admins`, `/dashboard`, `/payment`, `/docs`, `/api`). | در Next.js 16 به جای `middleware.ts` از `src/proxy.ts` با تابع `proxy()` استفاده می‌شود. |
| `src/app/layout.tsx` | لایوت ریشه کل اپلیکیشن: لود فونت‌های محلی `IRANSansX` و `Inter` (با تنظیمات بهینه Preload)، درج `preconnect` به `cps.safarnameh24.com`، تنظیم `html lang="fa" dir="rtl"`، گیت `robots` با `isIndexableEnvironment()`، درج Google Tag Manager مشروط در `<body>` فقط روی `production` و دامنه `safarnameh24.com`، و تزریق JSON-LD سراسری. | از فراخوانی `headers()` در RootLayout خودداری شده تا کش ISR صفحه اصلی حفظ شود. |
| `src/app/globals.css` | استایل‌های پایه Tailwind، متغیرهای رنگ برند (`--clr-main-light`, `cs-blue`, `cs-dark-blue`) و کلاس‌های کمکی (`flex-center`, `shadow-light`, `ss01`). | هنگام تغییر رنگ‌های اصلی سایت، متغیرهای تم در این فایل بررسی شوند. |
| `src/app/global-error.tsx` | مرز خطای سراسری (Global Error Boundary) در سطح ریشه Next.js با دکمه تلاش مجدد به زبان فارسی. | در خطاهای رندر غیرمنتظره روت، این کامپوننت نمایش داده می‌شود. |
| `src/app/not-found.tsx` | صفحه ۴۰۴ سراسری با متن راهنما، دکمه بازگشت به صفحه اصلی و لینک سریع لیست هتل‌ها. | صفحات نامعتبر یا اسلاگ‌های ناموجود از این صفحه استفاده می‌کنند. |

## ساختار پوشه‌های کلیدی `src/`

- `src/app/(landing)/` — صفحات عمومی سایت، جستجوی هتل، جزئیات هتل، بلاگ و فرایند رزرو/پرداخت
- `src/app/dashboard/` — پنل کاربری مسافران (رزروها، کیف پول، مسافران ذخیره شده، تیکت‌ها، باشگاه مشتریان)
- `src/app/admin/` و `src/app/admins/` — پنل‌های مدیریت و تیکتینگ ادمین
- `src/app/seoadmins/` — داشبورد تحلیل و عیب‌یابی سئو برای کارفرما و برنامه‌نویس (همراه با نمودارهای Recharts و تست زنده URL)
- `src/app/api/` — Route Handlerهای پراکسی سمت سرور (`/api/v1/*`)، تحلیل سئو (`/api/seoadmins/*`)، سشن ادمین و APIهای لوکال `/docs`
- `src/components/` — کامپوننت‌های UI تفکیک‌شده به `landing`، `dashboard`، `seoadmins`، `docs`، `ui` و `icons`
- `src/context/` — کانتکست‌های تاریخ، مسافران، شهر/هتل، لیست هتل‌ها، حساب کاربری و وضعیت رزرو
- `src/hooks/` — هوک‌های سفارشی وضعیت لاگین، Debounce، ابعاد صفحه و داشبورد
- `src/lib/` — هسته کش API (`publicApiCache.ts`, `landingPrefetch.ts`)، ابزارهای سئو و آنالیز (`seo.ts`, `seoAuditEngine.ts`)، نقشه سایت، لودر تصویر و مستندات
- `src/services/` و `src/utils/` — کلاینت‌های Axios، مدیریت خطای بک‌اند، Fallback و تبدیل تاریخ/اعداد

## امنیت مستندات (`/docs`)

- فایل‌های مستندات در مسیر `/docs/sections/*.md` نگهداری می‌شوند.
- مسیر `/docs` و تمام APIهای `/api/docs-*` با شرط `process.env.NODE_ENV === 'development'` قفل شده‌اند و در محیط سرور پروداکشن (`production`) خودکار پاسخ `404` می‌دهند.
- همچنین مسیر `/docs/` در `src/app/robots.ts` Disallow شده و متادیتای آن دارای `noindex, nofollow` است.
