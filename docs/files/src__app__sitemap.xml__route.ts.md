---
title: تشریح بخش‌به‌بخش کد src/app/sitemap.xml/route.ts
summary: توضیح فایل مادر Sitemap Index که سه سایت‌مپ صفحات ثابت، شهرها و هتل‌ها را به موتورهای جستجو معرفی می‌کند.
---

# تشریح خط‌به‌خط فایل `src/app/sitemap.xml/route.ts`

این فایل نقطه ورود اصلی سئو در آدرس `/sitemap.xml` است و به‌جای ریختن همه آدرس‌ها در یک فایل شلوغ، از استاندارد `<sitemapindex>` استفاده می‌کند.

## بخش ۱: معرفی زیرسایت‌مپ‌ها (`buildSitemapIndexXml`)

در تابع `GET()` با تاریخ روز (`lastmod`) سه فایل سایت‌مپ زیر معرفی می‌شوند:

1. `src/app/pages-sitemap.xml/route.ts` (`/pages-sitemap.xml`) — صفحات ثابت برند و راهنما.
2. `src/app/city-sitemap.xml/route.ts` (`/city-sitemap.xml`) — تمام صفحات شهرها (`/hotel/{city}`).
3. `src/app/hotels-sitemap.xml/route.ts` (`/hotels-sitemap.xml`) — تمام صفحات اختصاصی هتل‌ها (`/hotel/{city}/{hotel}`).

## بخش ۲: دلیل معماری ماژولار و نکات توسعه

- تفکیک سایت‌مپ باعث می‌شود در Google Search Console بتوانید وضعیت ایندکس شدن «شهرها» را جدا از «هتل‌ها» رصد کنید و خطاهای احتمالی سریع‌تر پیدا شوند.
- اگر در آینده بخش جدیدی مثل `/blog-sitemap.xml` اضافه کردید، کافیست یک Route Handler برای آن بسازید و آدرسش را به آرایه داخل `buildSitemapIndexXml` در همین فایل و لیست `allow` در `src/app/robots.ts` اضافه کنید.
