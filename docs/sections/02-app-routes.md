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
| `src/app/(landing)/layout.tsx` | لایوت گروه لندینگ | رندر مودال حساب کاربری (`UserAccount`)، `Header`، `BackendConnectionGate` (همراه `BottomBar` و `Footer`) و قرار دادن محتوای صفحه داخل ظرف اصلی. همچنین `metadata.title.template` روی `%s` تنظیم شده تا نام برند تکراری تولید نشود. | برای افزودن المان سراسری در همه صفحات عمومی (به جز داشبورد و docs) از این فایل استفاده کنید. |
| `src/app/(landing)/page.tsx` | `/` | صفحه اصلی سایت: تعریف متادیتا با کلیدواژه‌های اصلی ایران، تولید اسکیما `FAQPage` از `HOTEL_FAQS`، رندر `h1`، نوار جستجوی چسبان (`StickyArea`) و ماژول‌های `HeroSection`، `HomeConnectionFallback`، `AdvertisingBanners`، `AmazingHotels`، `MostVisitedCities`، `SuggestedHotels`، `Features`، `HotelGroups` و `FAQ`. | ترتیب یا فعال/غیرفعال کردن بخش‌های صفحه اصلی از داخل `<main>` همین فایل انجام می‌شود. |
| `src/app/(landing)/hotel/page.tsx` | `/hotel` | صفحه لیست کل هتل‌ها: واکشی `fetchAllCitiesForSeo`، `fetchCitySeoFromBackend` و لیست هتل‌ها سمت سرور؛ تولید داینامیک متادیتا بر اساس پارامترهای `city`، `last-minute`، `amazing-hotels` و `star`؛ تزریق گراف JSON-LD (`CollectionPage`, `BreadcrumbList`, `ItemList`, `FAQPage`)؛ نمایش Breadcrumb، تگ `h1` با کلاس `sr-only` (حفظ سئو بدون شلوغی بصری)، نوار `Filters` و لیست `HotelList` داخل `Suspense` به جای متن «در حال بارگذاری...»، به همراه `CitySeoDirectory`. | اسکلتون `Suspense` اینجا رندر می‌شود؛ فیلترها در کلاینت از طریق `nuqs` مدیریت می‌شوند. |
| `src/app/(landing)/hotel/[city]/page.tsx` | `/hotel/tehran` | صفحه اختصاصی شهرها: بررسی اسلاگ شهر با `resolveCitySeoData`؛ **اگر شهر نباشد** با `fetchHotelIntroductionBySlug` بررسی می‌شود که آیا اسلاگ یک هتل است (در صورت تطابق ریدایرکت دائم **۳۰۸** به `/hotel/{city_slug}/{hotel}` انجام می‌شود و در غیر این صورت `notFound()` می‌زند). همچنین آدرس‌های فارسی یا حروف بزرگ (`/hotel/تهران`) به اسلاگ انگلیسی استاندارد ۳۰۸ می‌شوند. خروجی شامل JSON-LD، Breadcrumb، `h1`، فیلترها، `HotelList` و `CitySeoDirectory` است. | اگر شهر جدیدی اضافه شد و در بک‌اند اطلاعات `/hotel/cities/{slug}/seo/` دارد، خودکار بدون نیاز به تغییر کد رندر و ایندکس می‌شود. |
| `src/app/(landing)/hotel/[city]/[hotel]/page.tsx` | `/hotel/tehran/espinas-palace` | صفحه کامل هتل: واکشی موازی ۱۳ اندپوینت بک‌اند سمت سرور (`seo`, `introduction`, `description`, `images`, `all-facilities`, `faq`, `comments`, `points-summary`, `tags`, `rules`, `nearby-places`, `further-description`, `rooms`) با `cache()`؛ ریدایرکت **۳۰۸** در صورت عدم تطابق `city` با `city_slug` واقعی هتل؛ بازگشت `<ConnectionFallbackCard />` در زمان قطعی بک‌اند یا `notFound()` برای هتل ناموجود؛ **Hydration** کامل کش `QueryClient` با `HydrationBoundary`؛ ساخت JSON-LD کامل (`Hotel` + `ReserveAction` + `AggregateRating` + `Review` + `AggregateOffer` به ریال + `BreadcrumbList` + `FAQPage`)؛ رندر `h1` فارسی، گالری تصاویر، لینک پرش بخش‌ها (`sectionLinks`)، مشخصات، اتاق‌ها و دیدگاه‌ها. | نام‌های `queryKey` داخل `queryClient.setQueryData` باید دقیقاً با کلیدهای `useQuery` در کامپوننت‌های کلاینت ماژول `hotel` هم‌خوانی داشته باشد. |
| `src/app/(landing)/blog/page.tsx` | `/blog` | صفحه فهرست مقالات مجله گردشگری با متادیتا و اسکیما `Blog`. | برای فیلتر دسته‌بندی یا صفحه‌بندی مقالات این فایل و کامپوننت مرتبط بررسی شود. |
| `src/app/(landing)/blog/[slug]/page.tsx` | `/blog/[slug]` | صفحه نمایش جزئیات مقاله گردشگری بر اساس `slug` همراه با متادیتای مقاله. | نکات سئو و تاریخ انتشار مقاله از پاسخ API خوانده می‌شود. |
| `src/app/(landing)/about-us/page.tsx` | `/about-us` | صفحه درباره ما با رندر ماژول‌های `about-us` (`OurStory`, `ReasonOfSelection`, `LookingAtServices`, `Gallery`, `FrequentlyQuestions`). | متن‌ها از `src/constants/landing/about-us.ts` خوانده می‌شوند. |
| `src/app/(landing)/contact-us/page.tsx` | `/contact-us` | صفحه تماس با ما شامل راه‌های ارتباطی، نقشه و فرم ارسال پیام (`SendTicket`). | شماره تماس و آدرس در `src/constants/landing/contact-us.tsx` تعریف شده است. |
| `src/app/(landing)/rules/page.tsx` | `/rules` | صفحه قوانین و مقررات رزرو و استرداد با نوار ناوبری داخلی و سوالات متداول بخش قوانین. | متن بندهای قانونی در `src/constants/landing/rules.ts` قرار دارد. |
| `src/app/(landing)/privacypolicy/page.tsx` | `/privacypolicy` | صفحه حریم خصوصی و حفاظت از اطلاعات کاربران. | در `pages-sitemap.xml` ثبت شده است. |
| `src/app/(landing)/review/[trackingCode]/page.tsx` | `/review/[trackingCode]` | صفحه اختصاصی ثبت نظر مسافر پس از اتمام اقامت با استفاده از کد پیگیری رزرو؛ دارای `noindex`. | نباید در موتورهای جستجو ایندکس شود. |
| `src/app/(landing)/tourism-magazine/page.tsx` و `[slug]/page.tsx` | `/tourism-magazine` | صفحات مجله و استوری‌های گردشگری (`MagazineView` و `StoryModal`). | در `robots.ts` از ایندکس خارج شده تا محتوای تکراری با `/blog` ایجاد نکند. |
| `src/app/(landing)/admin-review/page.tsx` | `/admin-review` | صفحه ثبت و بررسی نظر از پنل ادمین (دارای `noindex`). | فقط برای کاربری داخلی ادمین استفاده می‌شود. |

## Route Handlerهای مدیا و کالبک خارج از `(landing)`

- `src/app/media/[...path]/route.ts` — درخواست‌های `/media/...` را با ریدایرکت ۳۰۰۷ به `https://cps.zarvantrip.com/media/...` هدایت می‌کند تا آدرس‌های نسبی مدیای بک‌اند بدون خطا بارگذاری شوند.
- `src/app/payment/callback/route.ts` — مسیر کالبک بازگشت از درگاه پرداخت بانکی و هدایت به وضعیت نهایی رزرو.
