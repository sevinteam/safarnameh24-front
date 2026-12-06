---
title: معماری سئو، سایت‌مپ و داده‌های ساختاریافته
category: سئو و عملکرد
order: 9
summary: تشریح فایل‌به‌فایل سیستم سئو (seo.ts, seo-cities.ts, seo-enhancer.ts, sitemap index, robots.ts, CitySeoDirectory) و راهنمای حفظ رتبه‌های گوگل.
---

# معماری سئو، سایت‌مپ و اسکیما (`src/lib/seo*`, `sitemap*`, `robots.ts`)

این بخش هسته اصلی سئوی تکنیکال و محتوایی زروان تریپ است و به گونه‌ای طراحی شده که بدون دخالت دستی، با اضافه شدن شهرها و هتل‌های جدید در بک‌اند، سایت‌مپ و متادیتا به‌طور خودکار توسعه پیدا کنند.

## ۱. شرح فایل‌به‌فایل سیستم سئو

| مسیر فایل | کاری که در فایل انجام شده است | نکات ادامه توسعه |
| --- | --- | --- |
| `src/lib/seo.ts` | قلب سئوی سرور: تعریف `SITE_URL`، `fetchBackendJson` (با کش حافظه و Cooldown خطا برای جلوگیری از کندی SSR)، `fetchAllHotelsForSitemap` (تجمیع هتل‌ها از کلیدواژه‌های الفبای فارسی + تا **۱۰۰ صفحه** از `best-filter` بدون محدودیت ۱۸۸ هتل)، `fetchAllCitiesForSeo` (ترکیب شهرهای محبوب + شهرهای API)، `fetchHotelIntroductionBySlug`، `resolveCitySeoData` (جلوگیری از ساخت شهر جعلی برای اسلاگ‌های انگلیسی نامعتبر)، `fetchCitySeoFromBackend`، `fetchSiteGlobalSeoData` (ایمن‌سازی در dev) و توابع ساخت XML استاندارد (`buildSitemapIndexXml`, `buildUrlSetXml`). | هر اندپوینت سئویی جدید باید از طریق `fetchBackendJson` با timeout و revalidate مشخص فراخوانی شود. |
| `src/lib/seo-cities.ts` | بانک اطلاعات سئوی ۲۰ شهر پرطرفدار ایران (`POPULAR_IRANIAN_CITIES`) شامل tagline، توضیحات، highlights، سوالات متداول و توابع `normalizeCityInput`, `findPopularCity`, `resolveCityNameAndSlug`. | اگر بک‌اند برای یک شهر داده‌ای در `/seo/` ثبت نکرده باشد، از این داده‌ها به‌عنوان Fallback غنی استفاده می‌شود. |
| `src/lib/seo-enhancer.ts` | تابع کمکی `generateEnhancedHotelSeo` برای تولید خودکار عنوان، توضیحات، کلیدواژه و ساختار پایه Schema `Hotel` بر اساس ستاره، شهر و تگ‌های هتل. | قابل استفاده برای ماژول‌های جدید یا پیش‌نمایش سئو. |
| `src/components/landing/shared/CitySeoDirectory.tsx` | کامپوننت نمایش قابل مشاهده راهنمای شهر، highlights، برچسب‌های بک‌اند، لیست هتل‌های برتر قابل رزرو، سوالات متداول شهر و لینک شهرهای پرطرفدار. | از کلاس `sr-only` خارج شده و به‌صورت باکس تمیز و خوانا در انتهای `/hotel` و `/hotel/[city]` رندر می‌شود. |
| `src/app/robots.ts` | تولید فایل `/robots.txt` با الگوگیری از معماری سایت‌های مرجع گردشگری: اجازه کامل به صفحات اصلی، `/hotel`, `/blog` و هر چهار فایل سایت‌مپ؛ مسدودسازی مسیرهای خصوصی (`/dashboard/`, `/payment/`, `/api/`, `/admin/`, `/admins/`, `/docs/`) و مسدودسازی پارامترهای فیلتر تکراری (`/*?*sort=`, `/*?*min-price=`, `/*?*star=`, `/*?*start-date=`, `/*?*end-date=`, `/*?*passengers=`). | هر پارامتر فیلتر جدیدی که فقط حالت نمایش لیست را تغییر می‌دهد باید به `disallow` اضافه شود تا Crawl Budget هدر نرود. |
| `src/app/sitemap.xml/route.ts` | روت `<sitemapindex>` مادر که آدرس `pages-sitemap.xml`، `city-sitemap.xml` و `hotels-sitemap.xml` را معرفی می‌کند (`revalidate = 3600`). | در Google Search Console فقط همین آدرس `/sitemap.xml` را ثبت کنید. |
| `src/app/pages-sitemap.xml/route.ts` | سایت‌مپ صفحات ثابت (`/`, `/hotel`, `/blog`, `/about-us`, `/contact-us`, `/rules`, `/privacypolicy`) همراه با `image:image` لوگوی سایت برای صفحه اصلی. | با اضافه شدن صفحه استاتیک عمومی جدید، URL آن را اینجا اضافه کنید. |
| `src/app/city-sitemap.xml/route.ts` | سایت‌مپ پویا تمام شهرهای ایران از `fetchAllCitiesForSeo` با لینک `/hotel/{slug}` و تصویر شهر. | شهرهای جدید بک‌اند خودکار وارد این فایل می‌شوند. |
| `src/app/hotels-sitemap.xml/route.ts` | سایت‌مپ پویا کل هتل‌های فعال از `fetchAllHotelsForSitemap` با فرمت آدرس `/hotel/{city.slug}/{hotel.slug}`، اولویت `0.90` و تگ `image:image` تصویر اصلی هتل. | به‌محض ثبت هتل جدید در بک‌اند و پاک شدن کش ساعتی (`revalidate = 3600`)، هتل خودکار وارد سایت‌مپ می‌شود. |

## ۲. قوانین ریدایرکت ۳۰۸، Canonical و جلوگیری از خطا

- **ریدایرکت اسلاگ تک‌بخشی هتل:** اگر کاربر یا گوگل وارد `/hotel/espinas-palace` شود، فایل `src/app/(landing)/hotel/[city]/page.tsx` تشخیص می‌دهد این اسلاگ نام شهر نیست و با استعلام از بک‌اند ریدایرکت ۳۰۸ به `/hotel/tehran/espinas-palace` انجام می‌دهد.
- **اصلاح شهر اشتباه در URL هتل:** اگر آدرس با شهر اشتباه باز شود (مثلاً `/hotel/shiraz/espinas-palace`)، فایل `src/app/(landing)/hotel/[city]/[hotel]/page.tsx` به `/hotel/tehran/espinas-palace` ریدایرکت ۳۰۸ می‌زند.
- **اسلاگ نامعتبر (Soft 404 ممنوع):** اسلاگ‌های ناموجود در `/hotel/[city]` و `/hotel/[city]/[hotel]` کد `404` واقعی (`notFound()`) و متای `robots: noindex` برمی‌گردانند.
- **حذف متون انگلیسی و لودینگ در HTML اولیه:** ویژگی‌های `alt` در `HeroSection.tsx` و `hotel-groups.tsx` فارسی و توصیفی شدند و متن `"در حال بارگذاری..."` از SSR لیست هتل‌ها حذف شد تا در اسنیپت نتایج گوگل ظاهر نشود.

## ۳. گراف داده‌های ساختاریافته (JSON-LD)

- `src/app/layout.tsx` -> `TravelAgency` + `WebSite` + `SearchAction`
- `src/app/(landing)/page.tsx` -> `FAQPage` (۲۲ سوال متداول رزرو هتل)
- `src/app/(landing)/hotel/page.tsx` و `hotel/[city]/page.tsx` -> `CollectionPage` + `BreadcrumbList` + `ItemList` + `FAQPage`
- `src/app/(landing)/hotel/[city]/[hotel]/page.tsx` -> `Hotel` + `ReserveAction` + `AggregateRating` + `Review` + `AggregateOffer` (به ریال) + `BreadcrumbList` + `FAQPage`
