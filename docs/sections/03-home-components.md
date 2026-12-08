---
title: کامپوننت‌های صفحه اصلی و لایه اشتراکی
category: کامپوننت‌های لندینگ
order: 3
summary: شرح فایل‌به‌فایل کامپوننت‌های home، صفحات ثابت (about-us, contact-us, rules, tourism-magazine) و اجزای مشترک shared.
---

# کامپوننت‌های صفحه اصلی و ماژول‌های عمومی

## ۱. ماژول صفحه اصلی (`src/components/landing/modules/home/`)

تمامی این کامپوننت‌ها از `src/components/landing/modules/home/index.ts` اکسپورت می‌شوند. برای مشاهده توضیحات خط‌به‌خط و کد هر فایل روی نام آن کلیک کنید:

| مسیر فایل | کاری که در فایل انجام شده است | نکات فنی و ادامه توسعه |
| --- | --- | --- |
| `src/components/landing/modules/home/HeroSection.tsx` | نمایش تصویر بنر دسکتاپ بالای صفحه (`hero-section.svg`) همراه با کادر جستجوی `src/components/landing/modules/home/molecules/SearchAndFilter.tsx`. مقدار `alt` تصویر به متن سئو‌شده فارسی تغییر داده شده است. | فقط در `lg:block` نمایش داده می‌شود؛ در موبایل جستجو از طریق `StickyArea` رندر می‌گردد. |
| `src/components/landing/modules/home/molecules/SearchAndFilter.tsx` | فرم جستجوی صفحه اصلی شامل انتخاب شهر/هتل، تاریخ ورود و خروج، تعداد مسافران و دکمه ثبت جستجو. | به کانتکست‌های `src/context/DatePickerContext.tsx`، `src/context/HotelOrCityContext.tsx` و `src/context/PassengersContext.tsx` متصل است. |
| `src/components/landing/modules/home/HomeConnectionFallback.tsx` | کامپوننت `HomeConnectionFallback` و `ConnectionFallbackCard`: مانیتور کردن وضعیت اتصال بک‌اند با `useSyncExternalStore` روی `src/utils/backendStatus.ts` و دکمه «تلاش مجدد». | با کلیک روی «تلاش مجدد»، هم `clearProxyUnreachable()` و هم `resetBackendDownStatus()` فراخوانی می‌شوند. |
| `src/components/landing/modules/home/HomeDeferredSections.tsx` | رپر کمکی برای مدیریت بارگذاری تاخیری یا شرطی بخش‌های پایین صفحه اصلی. | برای بهبود عملکرد رندر اولیه صفحه اصلی کاربرد دارد. |
| `src/components/landing/modules/home/AdvertisingBanners.tsx` | اسلایدر بنرهای تبلیغاتی و کمپین‌های فصلی صفحه اصلی با دریافت داده از API پیکربندی. | از `swiper/react` برای کاروسل استفاده می‌کند. |
| `src/components/landing/modules/home/AmazingHotels.tsx` | نمایش کاروسل هتل‌های شگفت‌انگیز (`type=flash_sale`) با محاسبه همزمان `useMemo` و Fallback به `/hotel/hotels/amazing-hotels/` + `enrichHotelsWithMaxDiscountRoom` برای استخراج اتاق دارای بیشترین تخفیف؛ هتل‌های بدون تخفیف حذف شده و در صورت نبود هتل تخفیف‌دار بخش مخفی می‌شود. | از `watchOverflow`، کلید پویا و کارت‌های هم‌ارتفاع در RTL Swiper استفاده می‌کند و به `src/components/landing/shared/hotel-card/hotel-card.type-a.tsx` متصل است. |
| `src/components/landing/modules/home/SuggestedHotels.tsx` | نمایش کاروسل هتل‌های پیشنهادی (`type=special_offer`) با تب انتخاب شهر؛ بدون انتخاب دستی شهر، پارامتر `city` ارسال نمی‌شود تا `active_city` از سرور انتخاب شود و در صورت خطا به `/hotel/hotels/suggested-hotels` برمی‌گردد. | طبق API جدید فقط قیمت خالص (بدون بج تخفیف) نمایش داده می‌شود و با `AmazingHotels.tsx` هماهنگ است. |
| `src/components/landing/modules/home/MostVisitedCities.tsx` | کاروسل شهرهای پربازدید ایران از `/hotel/cities/homepage/` همراه با کارت `src/components/landing/modules/home/molecules/MostVisitedCity.tsx`، عرض کامل `w-full` روی Swiper و لینک مستقیم سئو به `/hotel/{city.slug}`. | اگر داده خالی باشد بخش رندر نمی‌شود. |
| `src/components/landing/modules/home/hotel-groups.tsx` | شبکه لوگوهای برترین هتل‌ها و گروه‌های هتلداری از `/hotel/hotels/` همراه با دکمه «مشاهده بیشتر». باگ `null.replace` در این فایل برطرف شده و `alt` لوگوها به فارسی اصلاح شده است. | همیشه قبل از صدا زدن `.replace` یا `.trim` روی فیلدهای اسلاگ بک‌اند نوع رشته را بررسی کنید. |
| `src/components/landing/modules/home/features/features.tsx` | نمایش کارت‌های مزایای زروان تریپ با داده‌های `src/components/landing/modules/home/features/constants.ts`. | محتوای کارت‌ها در فایل ثابت‌ها قابل ویرایش است. |
| `src/components/landing/modules/home/faq/faq.tsx` | آکاردئون ۲۲ پرسش متداول رزرو هتل. داده‌های `src/components/landing/modules/home/faq/constants.ts` هم‌زمان برای اسکیما `FAQPage` در `src/app/(landing)/page.tsx` استفاده می‌شوند. | تغییر متن سوالات در `constants.ts` خودکار اسکیما گوگل صفحه اصلی را هم به‌روزرسانی می‌کند. |
| `src/components/landing/modules/home/seo-guide/HomeSeoGuide.tsx` | کامپوننت تب‌بندی‌شده راهنمای جامع رزرو آنلاین هتل در ۶ تب با متون اختصاصی زروان تریپ، ارتفاع ثابت با اسکرول داخلی `.custom-scrollbar` و فاصله مناسب از متن (`pl-5 sm:pl-6`)، بازگشت خودکار اسکرول با تغییر تب، مخفی‌بودن دکمه «بخش قبلی» در استپ اول و رندر کامل SSR تمام پنل‌ها در DOM. | داده‌های متنی و جداول در `src/components/landing/modules/home/seo-guide/constants.ts` نگهداری می‌شوند تا بدون کش‌آمدن صفحه اصلی، لینک‌سازی داخلی و سئو گوگل تقویت شود. |

## ۲. لایه اشتراکی لندینگ (`src/components/landing/shared/`)

| مسیر | وظیفه و پیاده‌سازی |
| --- | --- |
| `src/components/landing/shared/MainWrapper.tsx` | تزریق Providerهای سراسری برنامه (`QueryClientProvider`, `NuqsAdapter`, کانتکست‌های جستجو و کاربر) و بررسی وضعیت `coming-soon`. |
| `src/components/landing/shared/BackendConnectionGate.tsx` | کنترل نمایش `Footer` و `BottomBar` بر اساس وضعیت سلامت بک‌اند. |
| `src/components/landing/shared/CitySeoDirectory.tsx` | رندر کادر راهنمای سئو شهر در `/hotel` و `/hotel/[city]` با اولویت داده‌های بک‌اند و نمایش قابل مشاهده بدون `sr-only`. |
| `src/components/landing/shared/header/DesktopHeader.tsx` | هدر دسکتاپ همراه با منوی ناوبری (`src/components/landing/shared/header/NavLinks.tsx`) و بخش استاتیک لوگو (`src/components/landing/shared/header/DHeaderStatics.tsx`). |
| `src/components/landing/shared/header/MobileHeader.tsx` | هدر اختصاصی موبایل و دکمه ورود/حساب کاربری. |
| `src/components/landing/shared/footer/Footer.tsx` | فوتر کامل موبایل و دسکتاپ شامل دسترسی سریع (`src/components/landing/shared/footer/QuickAccess.tsx`)، راه‌های ارتباطی و نمادهای اعتماد (`src/components/landing/shared/footer/IdentityBadges.tsx`). |
| `src/components/landing/shared/bottom-bar/BottomBar.tsx` | نوار ناوبری ثابت پایین صفحه در موبایل. |
| `src/components/landing/shared/StickyArea.tsx` | مدیریت کادر جستجوی چسبان هنگام اسکرول کاربر. |
| `src/components/landing/shared/search/SearchBar.tsx` | هسته نوار جستجو شامل انتخاب شهر/هتل (`src/components/landing/shared/search/city-hotel/CityOrHotel.tsx`)، تقویم دسکتاپ (`src/components/landing/shared/search/date-picker/DDatePicker.tsx`) و مسافران (`src/components/landing/shared/search/passengers/Passengers.tsx`). |
| `src/components/landing/shared/auth/UserAccount.tsx` | جریان ورود/ثبت‌نام با شماره موبایل و کد تایید OTP (`src/components/landing/shared/auth/molecules/user-account/OTPVerification.tsx`). |
| `src/components/landing/shared/hotel-card/hotel-card.type-a.tsx` | کارت استاندارد هتل در صفحه اصلی و پیشنهادها شامل تصویر، بج امتیاز، تعداد واقعی دیدگاه‌ها (`reviewCount`)، ستاره‌های شرطی (`stars > 0`)، درصد تخفیف و قیمت قبل/بعد تخفیف. |
| `src/components/landing/shared/hotel-card/get-ranking-tier.ts` | تعیین برچسب کیفی امتیاز («فوق‌العاده»، «عالی»، «خیلی خوب» و...) همراه با کلاس رنگی بج نیمه‌شفاف (`bg-*-500/10 text-*-500`). |
