---
title: تشریح بخش‌به‌بخش کد src/lib/seo-cities.ts
summary: توضیح بانک اطلاعات سئوی ۲۰ شهر پرطرفدار ایران، توابع پاک‌سازی نیم‌فاصله و نگاشت نام فارسی به اسلاگ استاندارد.
---

# تشریح خط‌به‌خط فایل `src/lib/seo-cities.ts`

این فایل منبع پشتیبان داده‌های سئوی شهرهای مهم ایران است و زمانی که بک‌اند اطلاعات اختصاصی `/hotel/cities/{slug}/seo/` نداشته باشد استفاده می‌شود.

## بخش ۱: ساختار داده `POPULAR_IRANIAN_CITIES`

- آرایه‌ای از ۲۰ شهر پرجستجو (`tehran`, `mashhad`, `shiraz`, `isfahan`, `kish`, `qeshm`, `tabriz`, `karaj`, `rasht`, `ramsar`, `yazd`, `ahvaz`, `kerman`, `bandar-abbas`, `hamadan`, `ardabil`, `sari`, `urmia`, `chabahar`, `qom`).
- هر شهر شامل `slug`، `name`، `province`، `shortTagline`، `description`، `highlights` و `faqs` اختصاصی است (برای تهران سوالات و توضیحات مربوط به هتل‌های شاخص مثل اسپیناس پالاس لحاظ شده است).

## بخش ۲: توابع نرمال‌سازی و جستجوی شهر

1. `normalizeCityInput(value)`:
   - ورودی را URL-decode می‌کند، فاصله‌های ابتدا و انتها را می‌گیرد، نیم‌فاصله فارسی (`\u200c`) را به فاصله استاندارد تبدیل و فاصله‌های متعدد را یکی می‌کند.
2. `findPopularCity(cityParamOrSlug)`:
   - هم اسلاگ انگلیسی (مثل `bandar-abbas`) و هم نام فارسی (مثل `بندرعباس` یا `بندر عباس`) را در لیست جستجو و مطابقت می‌دهد.
3. `resolveCityNameAndSlug(cityParamOrSlug)`:
   - در کانتکست `src/context/HotelOrCityContext.tsx` و کادر جستجو برای تبدیل نام شهر به اسلاگ استاندارد URL استفاده می‌شود.
