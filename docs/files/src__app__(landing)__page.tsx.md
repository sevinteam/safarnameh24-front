---
title: تشریح بخش‌به‌بخش کد src/app/(landing)/page.tsx
summary: توضیح کامل متادیتای صفحه اصلی، تولید اسکیما FAQPage از سوالات متداول، تگ h1 سئو و ترتیب ماژول‌های صفحه اول.
---

# تشریح خط‌به‌خط فایل `src/app/(landing)/page.tsx`

این فایل روت اصلی سایت (`https://safarnameh24.com/`) را رندر می‌کند و نقطه شروع تجربه کاربر و خزنده گوگل است.

## بخش ۱: متادیتای اختصاصی صفحه اصلی (`export const metadata`)

- `title` و `description` — هدفمند روی عبارت‌های پرترافیک «رزرو آنلاین هتل تهران، مشهد، شیراز، اصفهان، کیش و سراسر ایران».
- `keywords` — شامل کلیدواژه‌های برند (`سفرنامه ۲۴`, `safarnameh24`)، شهرهای اصلی و عبارت‌های هدف‌گذاری‌شده مثل `رزرو هتل اسپیناس پالاس در تهران`.
- `alternates.canonical: SITE_URL` — آدرس کانونیکال صریح را روی دامنه اصلی قفل می‌کند تا پارامترهای تبلیغاتی (مثل `utm_source`) صفحه تکراری نسازند.
- `openGraph` و `twitter` — تنظیم کارت اشتراک‌گذاری با تصویر پیش‌فرض لوگو (`DEFAULT_OG_IMAGE`).

## بخش ۲: تولید اسکیما سوالات متداول (`faqJsonLd`)

- درون تابع `Home()` آرایه `HOTEL_FAQS` از `src/components/landing/modules/home/faq/constants.ts` خوانده می‌شود و به ساختار استاندارد `FAQPage` (`Schema.org`) تبدیل می‌گردد.
- این JSON-LD در `<script type="application/ld+json">` تزریق می‌شود تا گوگل سوالات متداول صفحه اصلی را به‌عنوان Rich Snippet بشناسد.
- **نکته مهم:** داده‌های اسکیما و کامپوننت `<FAQ />` هر دو از همان `HOTEL_FAQS` می‌خوانند؛ پس با ویرایش `constants.ts` هر دو هم‌زمان به‌روز می‌شوند.

## بخش ۳: تیتر اصلی صفحه (`<h1>`) و نوار جستجوی چسبان (`StickyArea`)

- تگ `<h1>` حاوی کلیدواژه اصلی صفحه اول است.
- `<StickyArea>` با دو حالت `static` و `fixed` کادر جستجوی بالای صفحه را هنگام اسکرول به پایین در بالای مرورگر ثابت نگه می‌دارد.

## بخش ۴: ترتیب ماژول‌های بدنه صفحه (`<main>`)

بخش‌های صفحه اصلی به ترتیب زیر رندر می‌شوند:

1. `HeroSection` (`src/components/landing/modules/home/HeroSection.tsx`) — بنر دسکتاپ + کادر جستجوی اصلی.
2. `HomeConnectionFallback` (`src/components/landing/modules/home/HomeConnectionFallback.tsx`) — فقط در زمان خطای اتصال بک‌اند ظاهر می‌شود.
3. `AdvertisingBanners` (`src/components/landing/modules/home/AdvertisingBanners.tsx`) — بنرهای تبلیغاتی.
4. `AmazingHotels` (`src/components/landing/modules/home/AmazingHotels.tsx`) — هتل‌های دارای تخفیف شگفت‌انگیز.
5. `MostVisitedCities` (`src/components/landing/modules/home/MostVisitedCities.tsx`) — شهرهای پربازدید با لینک به `/hotel/{slug}`.
6. `SuggestedHotels` (`src/components/landing/modules/home/SuggestedHotels.tsx`) — هتل‌های پیشنهادی.
7. `Features` (`src/components/landing/modules/home/features/features.tsx`) — کارت‌های مزیت رقابتی.
8. `HotelGroups` (`src/components/landing/modules/home/hotel-groups.tsx`) — لوگوهای هتل‌ها و گروه‌های هتلداری با لینک به صفحه هر هتل.
9. `HomeSeoGuide` (`src/components/landing/modules/home/seo-guide/HomeSeoGuide.tsx`) — راهنمای جامع و تب‌بندی‌شده رزرو آنلاین هتل در ۶ تب برای تقویت سئو بدون افزایش اسکرول.
10. `FAQ` (`src/components/landing/modules/home/faq/faq.tsx`) — آکاردئون ۲۲ سوال متداول.

- سه ماژول `RecommendedHotels`، `BestSellingHotels` و `CustomerReviews` به صورت کامنت‌شده نگه داشته شده‌اند تا در صورت نیاز به‌سرعت دوباره فعال شوند.
