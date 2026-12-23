---
title: مسیرها و صفحات عمومی (App Router)
category: معماری صفحات
order: 2
summary: توضیح فایل‌به‌فایل مسیرهای زیرمجموعه src/app/(landing) و Route Handlerهای کمکی ریدایرکت و مدیا.
---

# مسیرها و صفحات عمومی (`src/app/(landing)`)

تمامی صفحات قابل مشاهده توسط کاربران و موتورهای جستجو در گروه مسیر `(landing)` قرار دارند. هر مسیر در فایل `page.tsx` خود دارای `metadata` یا `generateMetadata` اختصاصی است.

## شرح فایل‌به‌فایل مسیرهای `(landing)`

| مسیر فایل | آدرس URL | کاری که در فایل انجام شده است | نکات ادامه توسعه |
| --- | --- | --- | --- |
| `src/app/(landing)/layout.tsx` | لایوت گروه لندینگ | رندر مودال حساب کاربری (`UserAccount`)، `HeaderV2`، `BackendConnectionGate` (همراه `Footer`) و Prefetch داده‌های پایه منو و فوتر سمت سرور (`prefetchLandingChrome`) همراه با `HydrationBoundary`؛ گیت `robots` با `isIndexableEnvironment()` و `metadata.title.template` روی `%s`. | برای افزودن المان سراسری در همه صفحات عمومی از این فایل استفاده کنید و از `headers()` استفاده نکنید تا کش ISR حفظ شود. |
| `src/app/(landing)/page.tsx` | `/` | صفحه اصلی با `export const revalidate = 120` (کش ISR برای باز شدن آنی در ترافیک تبلیغاتی) و Prefetch هم‌زمان تمام بخش‌های صفحه در سرور (`prefetchLandingHome`)؛ تزریق اسکیما `FAQPage` و رندر تمام ماژول‌های صفحه اصلی با داده‌های آماده در HTML اولیه. | هنگام تغییر کلیدهای کوئری بخش‌های اصلی، `src/lib/landingPrefetch.ts` هم باید همگام بماند. |
| `src/app/(landing)/hotel/page.tsx` | `/hotel` | صفحه لیست کل هتل‌ها: واکشی `fetchAllCitiesForSeo`، `fetchCitySeoFromBackend` و لیست هتل‌ها سمت سرور؛ تولید داینامیک متادیتا، **اعمال خودکار `robots: noindex, follow` روی URLهای دارای Query String** (مثل `?city=pirooz` یا پارامترهای فیلتر) همراه با Canonical تمیز، تزریق گراف JSON-LD (`CollectionPage`, `BreadcrumbList`, `ItemList`, `FAQPage`)، نمایش Breadcrumb، تگ `h1`، نوار `Filters` و لیست `HotelList` داخل `Suspense`. | اسکلتون `Suspense` اینجا رندر می‌شود؛ فیلترها در کلاینت از طریق `nuqs` مدیریت می‌شوند. |
| `src/app/(landing)/hotel/[city]/page.tsx` | `/hotel/tehran` | صفحه اختصاصی شهرها: بررسی اسلاگ شهر با `resolveCitySeoData` (الزام وجود نام فارسی معتبر با `hasPersianText`)؛ **اگر شهر نباشد** با `findHotelMatchBySlugOrSearch` (معرفی هتل + جستجوی مکمل) بررسی می‌شود و در صورت تطابق ریدایرکت دائم **۳۰۸** به `/hotel/{city_slug}/{hotel}` (با متای `noindex, follow` در مرحله میانی) انجام می‌شود؛ در غیر این صورت `notFound()` واقعی با `noindex` می‌زند. همچنین آدرس‌های فارسی یا حروف بزرگ به اسلاگ استاندارد ۳۰۸ می‌شوند. | از ساخت شهر جعلی برای اسلاگ‌های انگلیسی نامعتبر جلوگیری شده تا خطای نتایج سرچ گوگل تکرار نشود. |
| `src/app/(landing)/hotel/[city]/[hotel]/page.tsx` | `/hotel/tehran/espinas-palace` | صفحه کامل هتل: واکشی موازی ۱۳ اندپوینت بک‌اند سمت سرور با `cache()`؛ ریدایرکت **۳۰۸** در صورت عدم تطابق `city` با `city_slug` واقعی هتل؛ بازگشت `<ConnectionFallbackCard />` در زمان قطعی بک‌اند یا `notFound()` برای هتل ناموجود؛ گیت `shouldIndex` با `isIndexableEnvironment()`؛ **Hydration** کامل کش `QueryClient` با `HydrationBoundary`؛ و ساخت JSON-LD کامل. | نام‌های `queryKey` داخل `queryClient.setQueryData` باید دقیقاً با کلیدهای `useQuery` در کامپوننت‌های کلاینت ماژول `hotel` هم‌خوانی داشته باشد. |
| `src/app/(landing)/blog/page.tsx` | `/blog` | صفحه فهرست مقالات مجله گردشگری با متادیتا (گیت‌شده با `isIndexableEnvironment()`)، اسکیما `Blog` و بنر `BlogHeroBanner` دارای شمارنده پویای تعداد مقالات هر دسته‌بندی به عدد فارسی. | شمارنده دسته‌بندی هم از API زنده `/blog/articles/` و هم از Fallback مقالات پیش‌فرض پشتیبانی می‌کند. |
| `src/app/(landing)/blog/[slug]/page.tsx` | `/blog/[slug]` | صفحه نمایش جزئیات مقاله گردشگری بر اساس `slug` همراه با متادیتای مقاله. | نکات سئو و تاریخ انتشار مقاله از پاسخ API خوانده می‌شود. |
| `src/app/(landing)/about-us/page.tsx` | `/about-us` | صفحه درباره ما با رندر ماژول‌های `about-us` (`OurStory`, `ReasonOfSelection`, `LookingAtServices`, `Gallery`, `FrequentlyQuestions`). | متن‌ها از `src/constants/landing/about-us.ts` خوانده می‌شوند. |
| `src/app/(landing)/contact-us/page.tsx` | `/contact-us` | صفحه تماس با ما شامل راه‌های ارتباطی، نقشه و فرم ارسال پیام (`SendTicket`). | شماره تماس و آدرس در `src/constants/landing/contact-us.tsx` تعریف شده است. |
| `src/app/(landing)/rules/page.tsx` | `/rules` | صفحه قوانین و مقررات رزرو و استرداد با نوار ناوبری داخلی و سوالات متداول بخش قوانین. | متن بندهای قانونی در `src/constants/landing/rules.ts` قرار دارد. |
| `src/app/(landing)/privacypolicy/page.tsx` | `/privacypolicy` | صفحه حریم خصوصی و حفاظت از اطلاعات کاربران. | در `pages-sitemap.xml` ثبت شده است. |
| `src/app/(landing)/review/[trackingCode]/page.tsx` | `/review/[trackingCode]` | صفحه اختصاصی ثبت نظر مسافر پس از اتمام اقامت با استفاده از کد پیگیری رزرو؛ دارای `noindex`. | نباید در موتورهای جستجو ایندکس شود. |
| `src/app/(landing)/tourism-magazine/page.tsx` و `[slug]/page.tsx` | `/tourism-magazine` | صفحات مجله و استوری‌های گردشگری (`MagazineView` و `StoryModal`). | در `robots.ts` از ایندکس خارج شده تا محتوای تکراری با `/blog` ایجاد نکند. |
| `src/app/(landing)/admin-review/page.tsx` | `/admin-review` | صفحه ثبت و بررسی نظر از پنل ادمین (دارای `noindex`). | فقط برای کاربری داخلی ادمین استفاده می‌شود. |

## Route Handlerهای مدیا و کالبک خارج از `(landing)`

- `src/app/media/[...path]/route.ts` — درخواست‌های `/media/...` را با ریدایرکت ۳۰۰۷ به `https://cps.safarnameh24.com/media/...` هدایت می‌کند تا آدرس‌های نسبی مدیای بک‌اند بدون خطا بارگذاری شوند.
- `src/app/payment/callback/route.ts` — مسیر کالبک بازگشت از درگاه پرداخت بانکی و هدایت به وضعیت نهایی رزرو.
