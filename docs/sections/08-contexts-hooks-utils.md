---
title: کانتکست‌ها، هوک‌ها، سرویس‌ها و ابزارهای پایه
category: هسته و منطق
order: 8
summary: مستندسازی کامل فایل‌به‌فایل src/context، src/hooks، src/services، src/utils، src/constants و src/types.
---

# هسته منطقی فرانت‌اند (`context` / `hooks` / `services` / `utils`)

## ۱. کانتکست‌های سراسری (`src/context/`)

| مسیر فایل | وضعیت نگهداری‌شده و کاربرد |
| --- | --- |
| `src/context/index.ts` | اکسپورت متمرکز تمام Providerها و هوک‌های کانتکست. |
| `src/context/searchContextUtils.ts` | توابع کمکی همگام‌سازی پارامترهای جستجو بین URL و State کانتکست‌ها. |
| `src/context/DatePickerContext.tsx` | نگهداری تاریخ ورود و خروج انتخابی (`value` و `confirmedValue`) با پشتیبانی تقویم شمسی و میلادی. |
| `src/context/HotelOrCityContext.tsx` | نگهداری شهر یا هتل انتخاب‌شده در کادر جستجو و اتصال به `resolveCityNameAndSlug` برای نگاشت صحیح نام و اسلاگ شهر. |
| `src/context/PassengersContext.tsx` | مدیریت لیست اتاق‌ها، تعداد بزرگسالان و کودکان (`rooms` و `confirmedPassengers`). |
| `src/context/HotelListQueryContext.tsx` | اشتراک‌گذاری وضعیت در حال بارگذاری (`isPending`) و تعداد هتل‌های پیدا شده بین `HotelList` و `Setting`. |
| `src/context/SearchSettingContext.tsx` | کنترل وضعیت باز و بسته بودن پنل جستجو در موبایل و دسکتاپ. |
| `src/context/UserAccountContext.tsx` | کنترل مودال ورود/ثبت‌نام، شماره تلفن و مرحله احراز هویت کاربر در صفحات لندینگ. |
| `src/context/HotelActiveSectionContext.tsx` | ذخیره ID بخش فعال فعلی در صفحه جزئیات هتل هنگام اسکرول کاربر. |
| `src/context/AddCommentContext.tsx` | کنترل باز/بسته بودن و وضعیت فرم ثبت دیدگاه مسافر در صفحه هتل. |
| `src/context/PaymentInvoiceContext.tsx` | نگهداری اطلاعات پیش‌فاکتور رزرو، کد تخفیف و کسر کیف پول در مراحل پرداخت. |
| `src/context/PaymentLoadingContext.tsx` | مدیریت وضعیت لودینگ سراسری بین گام‌های پرداخت. |
| `src/context/ReservationStatusContext.tsx` | نگهداری وضعیت تایید ظرفیت و داده‌های رزرو فعال در `/payment`. |

## ۲. هوک‌های سفارشی (`src/hooks/`)

| مسیر فایل | عملکرد دقیق |
| --- | --- |
| `src/hooks/useCheckAuth.tsx` | بررسی وضعیت لاگین کاربر، همگام‌سازی کوکی‌ها و وضعیت تایید حساب. |
| `src/hooks/useDebounce.ts` | تاخیر انداختن در ارسال کوئری تایپ کاربر هنگام جستجوی شهر و هتل. |
| `src/hooks/useNumberOfNights.ts` | محاسبه تعداد شب‌های اقامت بر اساس تاریخ‌های انتخابی کاربر. |
| `src/hooks/useMediaQuery.ts` و `useWindowSize.ts` | تشخیص ابعاد صفحه نمایش در کامپوننت‌های کلاینت. |
| `src/hooks/useScrollPosition.ts` و `useScrollToBottom.ts` | تشخیص موقعیت اسکرول (برای `StickyArea` و چسباندن هدر) و رسیدن به انتهای ظرف. |
| `src/hooks/useControlBodyOverflow.ts` | قفل کردن اسکرول `body` هنگام باز بودن دراورها یا مودال‌های تمام‌صفحه. |
| `src/hooks/use-show-more.ts` | کنترل نمایش تدریجی لیست‌ها با `initialCount` و `step` (استفاده در `HotelGroups` و لیست‌ها). |
| `src/hooks/dashboard/` (`useApiQuery.tsx`, `useApiMutation.tsx`, `useUserInfo.tsx`, `useUserLegalInfo.tsx`, `useUserWalletBalance.tsx`, `useCustomerClubPoints.ts`, `useNotifications.ts`, `useLogout.tsx`) | هوک‌های آماده React Query برای تمام بخش‌های پنل کاربری داشبورد. |

## ۳. سرویس‌ها، ابزارهای شبکه و توابع کمکی (`src/services/`, `src/utils/`, `src/lib/`)

| مسیر فایل | کاری که در فایل انجام شده است | نکات مهم توسعه |
| --- | --- | --- |
| `src/utils/axios.ts` | ساخت `axiosInstance` با تزریق خودکار توکن Access/Refresh از کوکی، تبدیل خودکار مسیر به `/api/v1/...` در کلاینت، افزودن Trailing Slash برای Django، رفرش خودکار توکن روی ۴۰۱ و Fallback مستقیم در صورت `isProxyUnreachable()`. | تمام درخواست‌های نیازمند احراز هویت باید از `axiosInstance` بروند. |
| `src/utils/services.ts` | ساخت `generalInstance` برای درخواست‌های عمومی بدون نیاز به توکن کاربر همراه با گزارش سلامت به `backendStatus` و تابع `isEmptyOrInvalid`. | برای لیست‌های عمومی لندینگ استفاده می‌شود. |
| `src/utils/proxyFallback.ts` | مدیریت وضعیت موقت قطعی پراکسی (`__zarvanProxyUnreachableUntil` به مدت ۶۰ ثانیه) و تابع `ensureTrailingSlash`. | فقط روی دامنه `safarnameh24.com` Fallback مستقیم انجام می‌دهد تا در لوکال CORS رخ ندهد. |
| `src/utils/backendStatus.ts` | ثبت تعداد خطاهای متوالی اندپوینت‌های حیاتی و اطلاع‌رسانی به `HomeConnectionFallback` و `BackendConnectionGate` از طریق الگوی Subscribe. | در صورت بازگشت حتی یک پاسخ موفق، وضعیت قطع ریست می‌شود. |
| `src/utils/authCookies.ts` | خواندن، ذخیره و پاک‌سازی امن توکن‌های احراز هویت در کوکی مرورگر. | برای تغییر نام کلیدهای کوکی فقط اینجا را ویرایش کنید. |
| `src/utils/date.ts`, `numberSeparation.ts`, `convertToEnglishDigits.ts`, `string.ts`, `utils.ts` | تبدیل تاریخ شمسی/میلادی، جداسازی سه‌رقمی ارقام قیمت، تبدیل ارقام فارسی/عربی به انگلیسی، و تابع `cn()` برای ترکیب کلاس‌های Tailwind. | همیشه قبل از ارسال عدد موبایل یا کد به API از `convertToEnglishDigits` استفاده کنید. |
| `src/services/apiClient.ts`, `dashboardService.ts`, `siteService.ts` | لایه سرویس تایپ‌شده Axios با تزریق اسلش پایانی و توکن برای بخش‌های جدید. | برای افزودن متدهای API جدید بدون تکرار کد مناسب است. |
| `src/lib/publicApiCache.ts` | کش سرور Stale-While-Revalidate در حافظه + Retry خودکار روی خطاهای گذرای شبکه (`EAI_AGAIN`, `ETIMEDOUT`) برای مسیرهای عمومی کاتالوگ و کانفیگ (`fetchCachedPublicJson`). | هر اندپوینت عمومی جدید که در صفحه اول یا لندینگ لود می‌شود می‌تواند به لیست کش اینجا اضافه شود. |
| `src/lib/landingPrefetch.ts` | واکشی موازی داده‌های هدر/فوتر (`prefetchLandingChrome`) و کل بخش‌های صفحه اصلی (`prefetchLandingHome`) سمت سرور و تزریق به `QueryClient` قبل از ارسال HTML. | برای همگام‌سازی SSR بدون چشمک لودینگ، کلیدهای React Query را اینجا با کامپوننت‌های کلاینت هماهنگ نگه دارید. |
| `src/lib/seoAuditEngine.ts` | موتور آنالیز زنده سئو برای `/seoadmins`: بررسی هدرهای `dev.safarnameh24.com` در برابر `safarnameh24.com`، تست ریدایرکت اسلاگ‌های انگلیسی، بررسی پوشش `/seo/` شهرها و هتل‌ها و تولید آمار نمودارها. | از تایپ‌های `src/types/seoadmins.ts` استفاده می‌کند. |
| `src/lib/imageLoader.ts` | لودر اختصاصی `next/image`: تبدیل پروتکل `http://` دامنه‌های `safarnameh24.com` به `https://` و افزودن پارامتر عرض بدون شکستن آدرس‌های `data:` و `blob:`. | از شکستن تصاویر در Mixed Content جلوگیری می‌کند. |
| `src/constants/landing/*.ts` و `src/constants/base-url.ts` | مقادیر ثابت متنی، آدرس پایه API، اطلاعات درباره ما، تماس با ما، قوانین، فوتر و پیکربندی جستجو. | ویرایش متون ثابت صفحات عمومی در این پوشه انجام می‌شود. |
| `src/schema/*.ts` و `src/types/**/*.ts` | اسکیماهای اعتبارسنجی فرم‌ها و تمام تایپ‌های TypeScript هتل، اتاق، فاکتور، نظرات، داشبورد و گزارش سئو (`seoadmins.ts`). | با تغییر فیلدهای پاسخ بک‌اند، اینترفیس‌های اینجا را به‌روز نگه دارید. |
