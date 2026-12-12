---
title: تشریح بخش‌به‌بخش کد src/app/(landing)/hotel/[city]/[hotel]/page.tsx
summary: توضیح کامل واکشی ۱۳ اندپوینت موازی، SSR Hydration برای React Query، ریدایرکت ۳۰۸ شهر اشتباه، و ساخت اسکیمای کامل Hotel در Google.
---

# تشریح خط‌به‌خط فایل `src/app/(landing)/hotel/[city]/[hotel]/page.tsx`

این فایل مهم‌ترین صفحه تبدیل و سئو (صفحه اختصاصی هر هتل، مثل `/hotel/tehran/espinas-palace`) را مدیریت می‌کند.

## بخش ۱: واکشی داده‌ها با `React.cache()` (خطوط ۱۱۸ تا ۱۶۴)

- ۱۳ تابع کمکی برای اندپوینت‌های یک هتل (`seo`, `introduction`, `description`, `images`, `all-facilities`, `faq`, `comments`, `points-summary`, `tags`, `rules`, `nearby-places`, `further-description`, `rooms`) همگی با `cache()` رپ شده‌اند.
- **فایده مهم:** داده‌های مشترک بین `generateMetadata` و بدنه صفحه (`Hotel`) در یک رندر فقط **یک‌بار** از بک‌اند درخواست می‌شوند و دوباره از کش همین ریکوئست خوانده می‌شوند.

## بخش ۲: تولید متادیتای صفحه هتل (`generateMetadata` - خطوط ۱۹۹ تا ۲۸۴)

- به صورت موازی ۵ اندپوینت اصلی متا (`seo`, `introduction`, `description`, `images`, `tags`) گرفته می‌شوند.
- اگر بک‌اند `seo.title_tag` یا `seo.description` تنظیم کرده باشد اولویت با آن است؛ در غیر این صورت عنوان فارسی هدفمند (`رزرو هتل {نام} در {شهر} با بهترین قیمت | زروان تریپ`) ساخته می‌شود.
- تابع `parseKeywords` کلیدواژه‌های بک‌اند، برچسب‌های هتل (`tags`) و ترکیب‌های فارسی پرجستجو (`رزرو هتل X در Y`, `قیمت هتل X Y`) را بدون تکرار ترکیب می‌کند.
- شرط `shouldIndex = Boolean(hotelData?.name) && !seo?.no_index` تضمین می‌کند صفحات بدون داده یا علامت‌گذاری‌شده با `no_index` در گوگل ثبت نشوند.

## بخش ۳: گارد خطا، ریدایرکت ۳۰۸ و بررسی اتصال بک‌اند (خطوط ۳۴۵ تا ۳۶۱)

1. اگر `hotelData` برنگشت: ابتدا سلامت سرور با `/config/main` چک می‌شود؛ اگر سرور کلان قطع باشد `<ConnectionFallbackCard />` نمایش داده می‌شود (تا صفحه ۴۰۴ غلط به گوگل ندهد)، وگرنه `notFound()` برگردانده می‌شود.
2. **اصلاح شهر اشتباه:** اگر `city` داخل URL با `hotelData.city_slug` واقعی هتل یکی نباشد، بلافاصله ریدایرکت ۳۰۸ به `/hotel/{hotelData.city_slug}/{hotelSlug}` انجام می‌شود.

## بخش ۴: SSR Hydration برای React Query (خطوط ۳۶۸ تا ۴۱۳)

- یک `QueryClient` سمت سرور ساخته شده و نتایج ۱۱ کوئری (`['hotel-information', slug]`, `['hotel-description', slug]`, `['hotel-pictures', slug]`, `['hotel-services', slug]`, `['hotel-faqs', slug]`, `['hotel-comments-list', slug]`, `['hotel-comments-average', slug]`, `['hotel-tags', slug]`, `['hotel-rules', slug]`, `['hotel-nearby-places', slug]`, `['hotel-further-description', slug]`) با `setQueryData` داخل آن پر می‌شوند.
- سپس کل کامپوننت داخل `<HydrationBoundary state={dehydrate(queryClient)}>` قرار می‌گیرد تا کامپوننت‌های کلاینت در همان HTML اولیه سرور **بدون لودینگ دوباره** رندر شوند.
- **هشدار توسعه:** هنگام تغییر نام هر `queryKey` در کامپوننت‌های کلاینت، حتماً نام کلید متناظرش را در این فایل هم تغییر دهید.

## بخش ۵: اسکیمای کامل `Hotel` در Schema.org (خطوط ۴۱۵ تا ۶۵۶)

- `hotelNode` شامل موارد زیر است:
  - `alternateName` با حالت‌های مختلف نام فارسی هتل + شهر
  - `starRating`، `containedInPlace` (لینک به صفحه شهر)، `address` و `geo` (`latitude`/`longitude`)
  - `potentialAction` از نوع `ReserveAction`
  - `amenityFeature` تا ۳۰ ویژگی هتل و اتاق
  - `aggregateRating` و حداکثر ۱۰ `review` از نظرات واقعی مسافران
  - `makesOffer` از نوع `AggregateOffer`: کمترین و بیشترین نرخ تقویم اتاق‌ها را از تومان به **ریال (`* 10`)** با `priceCurrency: 'IRR'` تبدیل می‌کند تا گوگل رنج قیمت را درست بخواند.
- همراه با `BreadcrumbList` چهار سطحی و `FAQPage` اختصاصی همان هتل.

## بخش ۶: چیدمان بخش‌ها و `sectionLinks` پویا

- آرایه `sectionLinks` فقط بخش‌هایی را در نوار پرش سریع نمایش می‌دهد که برای آن هتل واقعاً محتوا داشته باشند (`hasRules`, `hasFacilities`, `hasNearbyPlaces`, `hasFaqs`).
- پس از Breadcrumb و `<h1>` با بج ستاره‌ها، به ترتیب `Pictures`، دکمه‌های علاقه‌مندی و گالری، `Configs`، `Description`، `InitialInformation`، `Rooms`، `AdditionalDetails`، `RulesAndRegulations`، `EssentialTips`، `Facilities`، `ImportantPlaces`، `FrequentlyQuestions`، `CustomerReviews`، `Tags` و `SuggestedHotels` رندر می‌شوند.
