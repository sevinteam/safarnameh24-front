---
title: تشریح بخش‌به‌بخش کد src/app/hotels-sitemap.xml/route.ts
summary: توضیح نحوه تولید داینامیک سایت‌مپ هتل‌ها، تگ‌های image:image گوگل، اولویت‌بندی و کش ساعتی.
---

# تشریح خط‌به‌خط فایل `src/app/hotels-sitemap.xml/route.ts`

این Route Handler پاسخ XML فایل `/hotels-sitemap.xml` را می‌سازد تا تمام هتل‌های فعال سایت به گوگل معرفی شوند.

## بخش ۱: کش مسیر (`export const revalidate = 3600`)

- خروجی این مسیر به مدت ۱ ساعت (`3600` ثانیه) کش می‌شود تا با هر بار بازدید ربات‌های گوگل فشار مجدد روی API نیاید و هم‌زمان هتل‌های جدید حداکثر تا یک ساعت بعد وارد سایت‌مپ شوند.

## بخش ۲: ساخت ورودی‌های سایت‌مپ در تابع `GET()`

1. `fetchAllHotelsForSitemap()` از `src/lib/seo.ts` لیست کامل و یکتای هتل‌ها (از الفبای فارسی + تا ۱۰۰ صفحه `best-filter`) را می‌گیرد.
2. فیلتر ایمن: فقط هتل‌هایی که هم `slug` و هم `city.slug` معتبر داشته باشند وارد XML می‌شوند تا آدرس ناقص تولید نشود.
3. ساخت عنوان تصویر سئو‌شده: `رزرو هتل {نام هتل} در {نام شهر}` برای تگ `<image:title>`.
4. فرمت آدرس هر هتل: `${SITE_URL}/hotel/${encodeURIComponent(hotel.city.slug)}/${encodeURIComponent(hotel.slug)}` با `changefreq: 'daily'` و `priority: 0.9`.
5. اگر `main_image` وجود داشت با `toHttpsUrl()` به `https://` تبدیل و داخل تگ `<image:image>` قرار می‌گیرد.

## بخش ۳: تولید XML و هدرهای پاسخ

- `buildUrlSetXml(entries)` کل آرایه را به XML استاندارد تبدیل می‌کند.
- هدر `Content-Type: application/xml; charset=utf-8` و `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400` روی پاسخ قرار می‌گیرند.
- برای مشاهده فایل مادر ارجاع‌دهنده، به `src/app/sitemap.xml/route.ts` مراجعه کنید.
