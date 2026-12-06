---
title: تشریح بخش‌به‌بخش کد src/components/landing/modules/home/hotel-groups.tsx
summary: توضیح شبکه لوگوهای هتل‌های برتر صفحه اصلی، باگ رفع‌شده null.replace و اصلاح alt تصاویر برای سئو.
---

# تشریح خط‌به‌خط فایل `src/components/landing/modules/home/hotel-groups.tsx`

این کامپوننت شبکه لوگوهای برترین هتل‌ها و گروه‌های هتلداری را در صفحه اصلی نمایش می‌دهد.

## بخش ۱: دریافت لیست و دکمه «مشاهده بیشتر» (`useQuery` و `useShowMore`)

- با `queryKey: ['best-hotels']` از اندپوینت عمومی `generalInstance('/hotel/hotels/')` لیست لوگوها را دریافت می‌کند.
- با هوک `useShowMore` (`src/hooks/use-show-more.ts`) ابتدا ۱۸ لوگو را نمایش می‌دهد و با کلیک روی «مشاهده بیشتر» تا ۱۰۰ مورد بعدی را باز می‌کند.
- در وضعیت `pending` ۱۸ کارت اسکلتون مربعی نمایش داده می‌شود.

## بخش ۲: ساخت امن لینک و `alt` سئو (رفع باگ Runtime `null.replace`)

- در نسخه‌های قبلی API ممکن بود برای بعضی آیتم‌ها `hotel.hotel_slug` برابر `null` برگردد و اجرای `hotel.hotel_slug.replace(/-/g, ' ')` کل صفحه اصلی را با خطای `TypeError: Cannot read properties of null (reading 'replace')` کرش کند.
- **اصلاح انجام‌شده:**
  1. ابتدا بررسی ایمن نوع رشته: `const hotelSlug = typeof hotel?.hotel_slug === 'string' ? hotel.hotel_slug.trim() : '';`
  2. ساخت لینک ایمن: اگر `hotelSlug` خالی بود به `/hotel` لینک می‌شود و در غیر این صورت به `/hotel/{citySlug}/{hotelSlug}` می‌رود (با پیش‌فرض `'tehran'` در نبود `city_slug`).
  3. ساخت `alt` فارسی و خوانا برای سئو: به‌جای متن انگلیسی قبلی، متن `لوگوی رزرو هتل {نام اسلاگ}` قرار می‌گیرد و برای حالت بدون اسلاگ به `لوگوی رزرو هتل در زروان تریپ` برمی‌گردد.
