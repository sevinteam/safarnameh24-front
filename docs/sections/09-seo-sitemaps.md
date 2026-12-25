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
| `src/proxy.ts` | پراکسی لبه درخواست Next.js 16: تشخیص میزبان از `x-forwarded-host` / `host`؛ تزریق خودکار هدر `X-Robots-Tag: noindex, nofollow, noarchive` روی `dev.zarvantrip.com` و تمام هاست‌های غیرتولیدی و همچنین روی مسیرهای خصوصی (`/seoadmins`, `/admins`, `/dashboard`, `/payment`, `/docs`, `/api`)، به‌همراه هندلر ریدایرکت لینک کوتاه وبلاگ `/?p=<id>` به `/blog/<slug>`. | مسیرهای خصوصی جدید را به `PRIVATE_ROBOTS_PREFIXES` اضافه کنید. |
| `src/lib/seo.ts` | قلب سئوی سرور: توابع تشخیص هاست (`INDEXABLE_PRODUCTION_HOSTS`, `isIndexableHost`, `shouldSendNoIndexForHost`, `hasPersianText`)، کدگشایی چندمرحله‌ای اسلاگ‌های فارسی (`safeDecode` تا ۳ پاس برای رفع ۴۰۴ اسلاگ دوبارـکدگذاری‌شده)، `fetchBackendJson` (با کش حافظه و Cooldown خطا)، `fetchAllHotelsForSitemap`، `fetchAllCitiesForSeo`، `findHotelMatchBySlugOrSearch`، `resolveCitySeoData` (جلوگیری کامل از ساخت شهر جعلی برای اسلاگ‌های انگلیسی نامعتبر)، و توابع ساخت XML (`buildSitemapIndexXml`, `buildUrlSetXml` با پشتیبانی `image:caption`). | هر اندپوینت سئویی جدید باید از طریق `fetchBackendJson` فراخوانی شود و `resolveCitySeoData` هرگز شهر غیرفارسی جعلی نسازد. |
| `src/lib/seo-cities.ts` | بانک اطلاعات سئوی ۲۰ شهر پرطرفدار ایران (`POPULAR_IRANIAN_CITIES`) شامل tagline، توضیحات، highlights، سوالات متداول و توابع `normalizeCityInput`, `findPopularCity`, `resolveCityNameAndSlug`. | اگر بک‌اند برای یک شهر داده‌ای در `/seo/` ثبت نکرده باشد، از این داده‌ها به‌عنوان Fallback غنی استفاده می‌شود. |
| `src/lib/seo-enhancer.ts` | تابع کمکی `generateEnhancedHotelSeo` برای تولید خودکار عنوان، توضیحات، کلیدواژه و ساختار پایه Schema `Hotel` بر اساس ستاره، شهر و تگ‌های هتل. | قابل استفاده برای ماژول‌های جدید یا پیش‌نمایش سئو. |
| `src/lib/seoAuditEngine.ts` | موتور پایش و عیب‌یابی زنده سئو برای پنل `/seoadmins`: جمع‌آوری لیست شهرها و هتل‌ها، بررسی کمبودهای باقی‌مانده و پروب زنده مسیرها روی `zarvantrip.com` و `dev.zarvantrip.com`. | ساختار ساده و قابل فهم با توضیحات دوگانه (کارفرما + برنامه‌نویس). |
| `src/components/landing/shared/CitySeoDirectory.tsx` | کامپوننت نمایش قابل مشاهده راهنمای شهر، highlights، برچسب‌های بک‌اند، لیست هتل‌های برتر قابل رزرو، سوالات متداول شهر و لینک شهرهای پرطرفدار. | از کلاس `sr-only` خارج شده و به‌صورت باکس تمیز و خوانا در انتهای `/hotel` و `/hotel/[city]` رندر می‌شود. |
| `src/app/robots.ts` | تولید پویا و Host-Aware فایل `/robots.txt`: روی `dev.zarvantrip.com` خزش را باز می‌گذارد تا ربات هدر `X-Robots-Tag: noindex` را بخواند و صفحات تکراری تستی را حذف کند؛ روی `zarvantrip.com` تمام سایت‌مپ‌ها (از جمله `images-sitemap.xml` و `blog-sitemap.xml`) و مسیرهای `/blog` و `/blog/` را معرفی و مسیرهای خصوصی (`/seoadmins/`, `/admins/`, `/docs/`, پارامترهای فیلتر) را مسدود می‌کند. | هر پارامتر فیلتر جدیدی که فقط حالت نمایش لیست را تغییر می‌دهد باید به `disallow` اضافه شود تا Crawl Budget هدر نرود. |
| `src/app/sitemap.xml/route.ts` | روت `<sitemapindex>` مادر که آدرس `pages-sitemap.xml`، `city-sitemap.xml`، `hotels-sitemap.xml`، `images-sitemap.xml` و `blog-sitemap.xml` را با هدر کش Edge معرفی می‌کند (`revalidate = 3600`). | در Google Search Console فقط همین آدرس `/sitemap.xml` را ثبت کنید. |
| `src/app/pages-sitemap.xml/route.ts` | سایت‌مپ صفحات ثابت (`/`, `/hotel`, `/blog`, `/about-us`, `/contact-us`, `/rules`, `/privacypolicy`) همراه با `image:image` لوگوی سایت برای صفحه اصلی. | با اضافه شدن صفحه استاتیک عمومی جدید، URL آن را اینجا اضافه کنید. |
| `src/app/city-sitemap.xml/route.ts` | سایت‌مپ پویا تمام شهرهای ایران از `fetchAllCitiesForSeo` با لینک `/hotel/{slug}` و تصویر شهر. | شهرهای جدید بک‌اند خودکار وارد این فایل می‌شوند. |
| `src/app/hotels-sitemap.xml/route.ts` | سایت‌مپ پویا کل هتل‌های فعال از `fetchAllHotelsForSitemap` با فرمت آدرس `/hotel/{city.slug}/{hotel.slug}`، اولویت `0.90` و تگ `image:image` تصویر اصلی هتل. | به‌محض ثبت هتل جدید در بک‌اند و پاک شدن کش ساعتی (`revalidate = 3600`)، هتل خودکار وارد سایت‌مپ می‌شود. |
| `src/app/images-sitemap.xml/route.ts` | سایت‌مپ اختصاصی تصاویر هتل‌ها با فرمت استاندارد Google Image Sitemap شامل `<image:loc>`, `<image:title>` و `<image:caption>` فارسی و هدر Edge Cache. | تمام تصاویر شاخص هتل‌ها را برای رتبه‌گیری در سرچ عکس گوگل خروجی می‌دهد. |
| `src/app/blog-sitemap.xml/route.ts` | سایت‌مپ پویا و بدون کش مقالات وبلاگ (`dynamic = 'force-dynamic'`, `revalidate = 0`, `no-store`) تغذیه‌شده از `/blog/sitemap/` جنگو (با Fallback روی `/blog/articles/`)، حذف خودکار مقالات `no_index=true` و تولید `<image:image>`, `priority`, `changefreq` و `lastmod`. | پس از انتشار مقاله جدید در پنل جنگو، بلافاصله در این سایت‌مپ قرار می‌گیرد. |
| `src/lib/blogPrefetch.ts` | پیش‌واکشی سمت سرور مقالات برای `/blog` (`prefetchBlogHome`) و صفحه اصلی `/` (`prefetchHomeMagazine`) تا لینک‌های داخلی `/blog/[slug]` و تیترهای `H2` مستقیم در HTML اولیه (SSR) دیده شوند. | بدون کش (`revalidate = 0`) تا انتشار مقاله جدید بلافاصله در HTML اولیه منعکس شود. |

## ۲. قوانین ریدایرکت ۳۰۸، Hreflang، ایزوله‌سازی دامنه تستی و Canonical

- **ایزوله‌سازی `dev.zarvantrip.com`:** در `src/proxy.ts` همه درخواست‌های دامنه تستی هدر `X-Robots-Tag: noindex, nofollow, noarchive` می‌گیرند تا نتایج تستی در گوگل ایندکس نشوند.
- **ریدایرکت اسلاگ تک‌بخشی هتل (`/hotel/pirooz` و ...):** اگر اسلاگی شهر نباشد، `resolveCitySeoData` آن را رد می‌کند و `/hotel/[city]/page.tsx` با `findHotelMatchBySlugOrSearch` هتل را پیدا کرده و ریدایرکت ۳۰۸ به `/hotel/{city_slug}/{hotel}` (با عنوان فارسی) انجام می‌دهد.
- **اصلاح شهر اشتباه و اسلاگ نامعتبر:** آدرس‌های با شهر اشتباه به `/hotel/{city_slug}/{hotel}` ریدایرکت ۳۰۸ و اسلاگ‌های ناموجود کد `404` واقعی با `noindex` می‌گیرند.
- **تگ‌های بین‌المللی زبان (`hreflang`):** در `src/app/layout.tsx`، `src/app/(landing)/layout.tsx`، صفحه خانه، وبلاگ و صفحات هتل‌ها تگ‌های `alternates.languages` برای `fa-IR` و `x-default` تزریق شده‌اند.
- **متن جایگزین فارسی (`alt`)، غنی‌سازی تصاویر هتل‌ها و مسدودسازی فیلترها:** ویژگی‌های `alt` در کارت‌های صفحه اصلی (`BestHotels.tsx` و `BestSellingHotelA.tsx`)، گالری‌های دسکتاپ/موبایل هتل (`LSPicturesGallery`, `MImageGallery`)، عکس‌های اتاق (`RoomPicture`) و اماکن اطراف به فارسی توصیفی اصلاح شدند؛ تصاویر شاخص هتل‌های یافت‌شده از `search/hotel-city` نیز در `fetchAllHotelsForSitemap` تکمیل می‌شوند و URLهای فیلتردار `/hotel?city=...` متای `noindex, follow` می‌گیرند.

## ۳. گراف داده‌های ساختاریافته (JSON-LD)

- `src/app/layout.tsx` -> `TravelAgency` + `WebSite` + `SearchAction`
- `src/app/(landing)/page.tsx` -> `FAQPage` (۲۲ سوال متداول رزرو هتل)
- `src/app/(landing)/hotel/page.tsx` و `hotel/[city]/page.tsx` -> `CollectionPage` + `BreadcrumbList` + `ItemList` + `FAQPage`
- `src/app/(landing)/hotel/[city]/[hotel]/page.tsx` -> `Hotel` + `ReserveAction` + `AggregateRating` + `Review` + `AggregateOffer` (به ریال) + `BreadcrumbList` + `FAQPage`
- `src/app/(landing)/blog/page.tsx` -> `Blog` + `BreadcrumbList` (متصل به `/blog/seo/` جنگو)
- `src/app/(landing)/blog/[slug]/page.tsx` -> `BlogPosting` / `Article` / `NewsArticle` / `HowTo` (بر اساس `seo_meta.schema_type`) + `BreadcrumbList` + `FAQPage` اختیاری از `seo_meta.faq_schema`

## ۴. داشبورد آنالیز سئو (`/seoadmins`)

- **نمای کارفرما و پنل برنامه‌نویس:** کارفرما می‌تواند نمودارها، امتیاز سلامت، وضعیت حل مشکلات و کمبودها را به زبان ساده ببیند؛ دسترسی به **پنل برنامه‌نویس** (شامل مسیر فایل‌ها، نمونه‌کد اصلاحی، شبیه‌ساز قوانین `robots.txt`، نمایشگر خام `JSON-LD` و خروجی JSON/Markdown) با رمز عبور محافظت شده است.
- **آنالیز زنده وبلاگ و استوری‌ها:** کارت KPI اختصاصی «سئو و محتوای وبلاگ»، نوار خلاصه ۴کارته بالای تب «مقالات وبلاگ» (`BlogSEOMeta`، سئوی `/blog`، استوری‌های فعال/ویدیویی و استوری‌های متصل به هتل)، بررسی زنده تعداد لینک‌های SSR مقالات و تگ‌های `H1`/`H2` در HTML اولیه `/` و `/blog` (`blog-ssr-crawlability` و `gap-blog-ssr-prefetch-headings`)، وضعیت `blog-sitemap.xml` (`force-dynamic` / `no-store`)، تصویر `DEFAULT_OG_IMAGE` اختصاصی (`zarvantrip-og.png`)، تک‌ـH1 سراسری، بررسی ریدایرکت `/?p=<id>` و `safeDecode()`، لینک‌سازی داخلی `HomeTourismMagazine` در صفحه اصلی، نبود دیتای فیک و `404` واقعی، و مسیرهای سریع `/blog` و `/blog-sitemap.xml` در ابزار تست زنده URL.
- **تست زنده URL:** ابزار `/api/seoadmins/probe` امکان تست هم‌زمان پاسخ سرور روی `zarvantrip.com` و `dev.zarvantrip.com` را فراهم می‌کند و اکنون مقادیر `h1Count`، `h2Count` و `ssrBlogLinksCount` را هم برمی‌گرداند.
