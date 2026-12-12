---
title: تشریح بخش‌به‌بخش کد src/app/(landing)/hotel/page.tsx
summary: توضیح متادیتای داینامیک صفحه لیست هتل‌ها، کانونیکال بر اساس شهر، گراف JSON-LD، حذف متن لودینگ SSR و دایرکتوری سئوی شهرها.
---

# تشریح خط‌به‌خط فایل `src/app/(landing)/hotel/page.tsx`

این صفحه مسیر `/hotel` و حالت‌های جستجو با Query Parameter (مثل `/hotel?city=tehran` یا `/hotel?last-minute=show`) را مدیریت می‌کند.

## بخش ۱: تولید متادیتای هوشمند (`generateMetadata`)

- پارامترهای `city`، `last-minute`، `amazing-hotels` و `star` از `searchParams` خوانده می‌شوند.
- اگر `city` وجود داشته باشد، `resolveCitySeoData(cityParam)` اطلاعات شهر را پیدا می‌کند و `fetchCitySeoFromBackend(cityInfo?.slug || 'all')` تنظیمات سئوی بک‌اند را می‌گیرد.
- **منطق Canonical:** اگر کاربر از طریق `/hotel?city=tehran` وارد شده باشد، تگ `canonical` به `/hotel/tehran` اشاره می‌کند تا اعتبار سئو به صفحه اختصاصی شهر منتقل شود و دو صفحه رقیب یکدیگر نشوند.
- اولویت عنوان و توضیحات: ابتدا مقادیر `backendSeo.title_tag` و `backendSeo.description` و در نبود آن‌ها متون بهینه‌شده بر اساس شهر یا فیلتر (`لحظه آخری` / `شگفت‌انگیز` / `ستاره`).
- کنترل ایندکس: اگر بک‌اند `no_index: true` برگرداند، متای صفحه `noindex, nofollow` می‌شود.

## بخش ۲: دریافت داده‌های سئو در رندر سرور (`BestHotels`)

- سه درخواست به‌صورت موازی با `Promise.all` اجرا می‌شوند:
  1. `fetchAllCitiesForSeo()` — لیست تمام شهرها برای لینک‌سازی داخلی.
  2. `fetchCitySeoFromBackend(cityInfo?.slug || 'all')` — محتوای سئوی مدیریتی از بک‌اند.
  3. لیست هتل‌های شهر یا صفحه اول `best-filter` برای ساخت `ItemList` اسکیما و نمایش در `CitySeoDirectory`.

## بخش ۳: گراف داده‌های ساختاریافته (`jsonLd`)

- شامل ۴ نود در `@graph`:
  - `CollectionPage`: معرفی صفحه لیست هتل‌ها.
  - `BreadcrumbList`: مسیر `خانه > رزرو هتل > (نام شهر)`.
  - `ItemList`: حداکثر ۱۲ هتل برتر (با اولویت `featured_hotels` بک‌اند).
  - `FAQPage`: سوالات متداول مرتبط در صورت وجود در پاسخ بک‌اند.

## بخش ۴: چیدمان، حذف متن لودینگ و `Suspense`

- نوار جستجو و فیلتر موبایل داخل `StickyArea` قرار گرفته است.
- **Breadcrumb و `<h1>` قابل مشاهده:** بالای لیست با لینک‌های بازگشت به خانه و عنوان واقعی صفحه (`pageHeading`) نمایش داده می‌شوند تا ساختار تیترها برای کاربر و گوگل شفاف باشد.
- **فیکس سئو (حذف `"در حال بارگذاری..."`):** به جای متن ساده لودینگ که قبلاً در نتیجه گوگل می‌افتاد، داخل `fallback` تگ `<Suspense>` از اسکلتون گرافیکی (`animate-pulse`) استفاده شده است.
- در کنار سایدبار `Filters`، سه بخش `SuggestedHotels`، `AmazingHotels` و `HotelList` رندر می‌شوند و در انتها `CitySeoDirectory` راهنمای شهرها را نمایش می‌دهد.
