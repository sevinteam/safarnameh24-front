---
title: تشریح بخش‌به‌بخش کد src/app/(landing)/hotel/[city]/page.tsx
summary: توضیح ریدایرکت ۳۰۸ اسلاگ تک‌بخشی هتل، جلوگیری از ساخت شهر جعلی، یکتاسازی آدرس فارسی و ساختار کامل سئوی صفحات شهرها.
---

# تشریح خط‌به‌خط فایل `src/app/(landing)/hotel/[city]/page.tsx`

این مسیر تمام صفحات شهرها مثل `/hotel/tehran` و `/hotel/mashhad` را مدیریت می‌کند و نقش حیاتی در جلوگیری از خطای ۴۰۴ و هدایت صحیح گوگل دارد.

## بخش ۱: تشخیص شهر معتبر در برابر اسلاگ هتل (`generateMetadata` و `CityHotelsPage`)

1. ابتدا مقدار پارامتر `city` با `safeDecode(city)` دیکود می‌شود.
2. با `resolveCitySeoData(decodedCity)` بررسی می‌شود که آیا این اسلاگ واقعاً یک شهر معتبر است یا خیر.
3. **اگر شهر نباشد (`!cityInfo`):**
   - با `fetchHotelIntroductionBySlug(decodedCity)` از بک‌اند استعلام گرفته می‌شود که آیا کاربر یا گوگل یک اسلاگ تک‌بخشی هتل (مثل `/hotel/espinas-palace`) را باز کرده است یا خیر.
   - **اگر هتل پیدا شد:** در تابع صفحه فوراً **`permanentRedirect` (کد ۳۰۸)** به آدرس استاندارد `/hotel/{city_slug}/{hotel}` (مثلاً `/hotel/tehran/espinas-palace`) انجام می‌شود و در `generateMetadata` تگ canonical نیز روی آدرس صحیح تنظیم می‌گردد.
   - **اگر نه شهر بود و نه هتل:** `notFound()` فراخوانی می‌شود (کد ۴۰۴ واقعی) و متای `robots: { index: false, follow: false }` برگردانده می‌شود تا اسلاگ‌های اشتباه یا اسپم در گوگل ایندکس نشوند (جلوگیری از Soft 404).

## بخش ۲: یکتاسازی آدرس شهر (`permanentRedirect`)

- اگر کاربر یا لینک قدیمی با حروف بزرگ یا نام فارسی (مثل `/hotel/تهران` یا `/hotel/Tehran`) وارد صفحه شود، شرط مقایسه اسلاگ آن را با کد **۳۰۸** به نسخه استاندارد حروف کوچک انگلیسی (`/hotel/tehran`) منتقل می‌کند.

## بخش ۳: متادیتای شهر (`generateMetadata`)

- داده‌های `/hotel/cities/{slug}/seo/` از بک‌اند گرفته شده و با اطلاعات محلی `src/lib/seo-cities.ts` ترکیب می‌شوند.
- کلیدواژه‌های تخصصی شهر (مثل `رزرو هتل {cityName}`, `بهترین هتل های {cityName}`) و برای تهران عبارت‌های مرتبط با هتل‌های شاخص اضافه می‌شوند.
- `ogImage` ابتدا تصویر سئوی بک‌اند، سپس تصویر خود شهر و در نهایت لوگوی پیش‌فرض را انتخاب می‌کند.

## بخش ۴: اسکیما و رندر صفحه شهر

- گراف `jsonLd` شامل `CollectionPage`، `BreadcrumbList` سه سطحی، `ItemList` تا ۱۵ هتل شهر، و `FAQPage` (از بک‌اند یا `seoMeta.faqs`) ساخته می‌شود.
- بخش‌های Breadcrumb، تگ `<h1>`، `Setting`، ستون `Filters`، کامپوننت‌های لیست (`SuggestedHotels`, `AmazingHotels`, `HotelList` با fallback اسکلتون) و `CitySeoDirectory` در خروجی HTML رندر می‌شوند.
