---
title: تشریح خط‌به‌خط کد src/components/landing/modules/home/AmazingHotels.tsx
summary: توضیح کامل کاروسل هتل‌های شگفت‌انگیز، انتخاب شهر، کوئری React Query و ساختار Swiper.
---

# تشریح خط‌به‌خط فایل `src/components/landing/modules/home/AmazingHotels.tsx`

این کامپوننت کاروسل هتل‌های دارای تخفیف شگفت‌انگیز (Flash Sale) را در صفحه اصلی نمایش می‌دهد.

## بررسی خط‌به‌خط و ساختار کد

- **ایمپورت‌ها و استایل‌ها:**
  - استایل‌های Swiper (`swiper/css` و `swiper/css/pagination`) برای اسلایدر لمسی و واکنش‌گرا ایمپورت شده‌اند.
  - از `useQuery` از TanStack React Query برای دریافت داده‌ها با کش ۵ دقیقه‌ای (`staleTime`) استفاده شده است.
- **منطق دریافت داده (`useQuery`):**
  - در کوئری `amazing-hotels-by-city`: ابتدا تلاش می‌کند آدرس `/hotels/recommended-hotels/?type=flash_sale&city=...` را فراخوانی کند؛ اگر این اندپوینت خطایی بدهد (Catch)، به عنوان Fallback به `/hotel/hotels/amazing-hotels/` متصل می‌شود تا هیچ‌وقت کاروسل خالی یا خراب نشود.
- **کنترل ناوبری و اسلایدر:**
  - `swiperRef` برای کنترل دستی حرکت اسلایدر به جلو و عقب در دسکتاپ تعبیه شده است.
  - ماژول‌های `Navigation` و `Autoplay` برای چرخش خودکار و کلیدهای کنترل فعال هستند.
- **نمایش کارت‌ها:**
  - در حالت `status === 'pending'` (در حال لود)، کارت‌های اسکِلِتون (`Skeleton`) جایگزین می‌شوند تا از پرش چیدمان (CLS) جلوگیری شود.
  - در حالت موفق، کارت‌ها با `HotelCardTypeA` و پیکربندی `HotelCard` رندر می‌شوند.
