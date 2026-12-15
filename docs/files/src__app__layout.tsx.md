---
title: تشریح بخش‌به‌بخش کد src/app/layout.tsx
summary: توضیح کامل فونت‌های محلی، متادیتای سراسری سئو، اسکیماهای TravelAgency و WebSite، اسکریپت Google Tag Manager و رپر اصلی MainWrapper.
---

# تشریح خط‌به‌خط فایل `src/app/layout.tsx`

این فایل **Root Layout** کل اپلیکیشن سفرنامه ۲۴ است؛ یعنی هر صفحه‌ای در سایت (`/`, `/hotel`, `/dashboard`, `/docs` و...) داخل خروجی این فایل رندر می‌شود.

## بخش ۱: بارگذاری فونت‌های محلی (`interFont` و `iranSansFont`)

- با `localFont` از `next/font/local` دو فونت اصلی سایت مستقیماً از پوشه `public/font/` بارگذاری می‌شوند تا درخواست اضافی به فونت‌های خارجی گوگل ارسال نشود:
  - `interFont`: وزن‌های `100` تا `900` (عادی و ایتالیک) برای اعداد/متون انگلیسی با متغیر CSS `--font-inter`.
  - `iranSansFont`: وزن‌های `400` تا `900` (نسخه‌های `woff` و `woff2` از `IRANSansX-*-D4`) برای متون فارسی با متغیر `--font-sans`.
- در تگ `<body>` کلاس‌های `interFont.variable`، `iranSansFont.variable` و `ss01 font-sans antialiased` ست شده‌اند (`ss01` اعداد فارسی یکدست را فعال می‌کند).
- **اگر خواستید فونت جدید اضافه کنید:** فایل‌های `woff2` را در `public/font/` قرار داده و آرایه `src` همین بخش را آپدیت کنید.

## بخش ۲: متادیتای سراسری سئو (`export const metadata`)

این آبجکت پایه متادیتای تمام صفحات سایت است و اگر صفحه‌ای متادیتای اختصاصی تعریف نکند، مقادیر اینجا استفاده می‌شوند:

- `metadataBase: getMetadataBaseUrl()` — از `src/lib/seo.ts` خوانده می‌شود تا تمام آدرس‌های نسبی OpenGraph و Twitter به URL کامل دامنه (`https://safarnameh24.com` یا `APP_URL`) تبدیل شوند.
- `title.default` و `title.template: '%s'` — چرا `template` برابر `'%s'` است؟ چون قبلاً پسوند برند تکراری در انتهای عنوان‌ها می‌افتاد؛ با `'%s'` هر صفحه کنترل کامل تایتل سئو را دارد و کلمه «سفرنامه ۲۴» دوبار تکرار نمی‌شود.
- `robots` و `googleBot` — به گوگل اجازه ایندکس (`index: true, follow: true`) می‌دهد و با `'max-image-preview': 'large'` و `'max-snippet': -1` نمایش تصاویر بزرگ و توضیحات کامل را در نتایج جستجو فعال می‌کند.
- `openGraph` و `twitter` — پیش‌فرض اشتراک‌گذاری سایت در شبکه‌های اجتماعی با `locale: 'fa_IR'` و تصویر `DEFAULT_OG_IMAGE`.

## بخش ۳: تنظیمات Viewport (`export const viewport`)

- عرض برابر با `device-width`، `initialScale: 1` و `viewportFit: 'cover'` تنظیم شده تا در موبایل و آیفون‌ها بریدگی ناچ صفحه پوشش داده شود.

## بخش ۴: داده‌های سئوی سراسری و اسکیمای JSON-LD (`RootLayout` و `siteJsonLd`)

در ابتدای تابع سرور `RootLayout`:

1. با فراخوانی `await fetchSiteGlobalSeoData()` از `src/lib/seo.ts` اطلاعات تماس، ایمیل، آدرس دفتر، لوگو و لینک شبکه‌های اجتماعی از بک‌اند (یا مقادیر امن پیش‌فرض در حالت `development`) گرفته می‌شود.
2. گراف `@graph` در استاندارد `Schema.org` ساخته شده و در `<script type="application/ld+json">` انتهای `body` تزریق می‌شود تا گوگل ساختار برند را بشناسد:
   - نود `TravelAgency` (`@id: .../ #organization`): معرفی سفرنامه ۲۴ به عنوان آژانس مسافرتی رسمی با تلفن پشتیبانی، ایمیل، آدرس پستی ایران و `sameAs` (لینک شبکه‌های اجتماعی).
   - نود `WebSite` (`@id: .../#website`): معرفی سایت به زبان `fa-IR` همراه با `potentialAction` از نوع `SearchAction` روی آدرس `https://safarnameh24.com/hotel?city={search_term_string}` تا قابلیت کادر جستجوی سایت‌لینک در گوگل فعال شود.

- **نکته توسعه:** اگر ساختار مسیر جستجوی شهرها تغییر کرد، حتماً `urlTemplate` داخل `SearchAction` را هم هم‌زمان اصلاح کنید.

## بخش ۵: اسکریپت Google Tag Manager (`GTM_ID = 'GTM-PFSBR64'`)

- تگ‌های `<Script id="google-tag-manager" strategy="afterInteractive">` و `<noscript>` داخل `<body>` و پشت شرط `isProd = process.env.NODE_ENV === 'production'` قرار دارند و اسکریپت فقط روی دامنه‌های `safarnameh24.com` و `www.safarnameh24.com` بارگذاری می‌شود.
  - قرارگیری در `<body>` و محدودسازی به محیط پروداکشن باعث جلوگیری از خطای `Uncaught SyntaxError: Unexpected token '<'` در محیط توسعه/پیش‌نمایش و حفظ امتیاز سرعت لود اولیه (LCP / FCP) می‌شود.
  - تمام تگ‌های آنالیتیکس، گوگل ادز و ایونت‌های رصد رفتار کاربر در پروداکشن از طریق همین کانتینر `GTM-PFSBR64` مدیریت می‌شوند.
- **نکته تغییر:** برای تغییر آیدی Google Tag Manager کافیست مقدار ثابت `GTM_ID` در بالای فایل را ویرایش کنید.

## بخش ۶: چیدمان نهایی و رپر کلاینت (`MainWrapper`)

- `<html lang="fa" dir="rtl">` راست‌به‌چین و زبان فارسی کل پروژه را تنظیم می‌کند.
- `suppressHydrationWarning` روی `body` از خطاهای جزئی افزونه‌های مرورگر جلوگیری می‌کند.
- تمام `{children}` داخل `src/components/landing/shared/MainWrapper.tsx` قرار می‌گیرند تا React Query، کانتکست‌های جستجو، `nuqs` و `ToastContainer` در تمام مسیرها در دسترس باشند.
