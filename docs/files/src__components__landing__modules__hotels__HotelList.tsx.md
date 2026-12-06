---
title: تشریح بخش‌به‌بخش کد src/components/landing/modules/hotels/HotelList.tsx
summary: توضیح اتصال فیلترهای nuqs و کانتکست‌ها، صفحه‌بندی نامحدود با useInfiniteQuery و IntersectionObserver، و رفع متن لودینگ سئو.
---

# تشریح خط‌به‌خط فایل `src/components/landing/modules/hotels/HotelList.tsx`

این کامپوننت هسته دریافت و صفحه‌بندی لیست هتل‌ها در صفحه `/hotel` و صفحات شهرها است.

## بخش ۱: خواندن فیلترها از URL با `nuqs` (خطوط ۲۸ تا ۳۸)

- پارامترهای `star`, `amazing-hotels`, `suggested-hotels`, `last-minute`, `min-price`, `max-price`, `residence-type`, `hotel-facilities`, `room-facilities` و `sort` مستقیماً از Query String آدرس خوانده می‌شوند.
- از پارسرهای سفارشی `parseAsHotelSort` و `parseAsShowToggle` در `src/components/landing/modules/hotels/helpers/hotel-list.ts` استفاده می‌کند.

## بخش ۲: اتصال به کانتکست‌های جستجو و ساخت `queryStringWithoutPage` (خطوط ۴۰ تا ۹۶)

- مقادیر تاریخ (`useDatePickerContext`)، شهر/استان (`useHotelOrCityContext`) و تعداد مسافران (`usePassengersContext`) به‌صورت مقادیر Primitive استخراج می‌شوند تا تغییر رفرنس آبجکت باعث Re-fetch اضافه نشود.
- در `useMemo` کل پارامترها (به جز `page`) تبدیل به یک رشته کوئری پایدار می‌شوند.

## بخش ۳: واکشی صفحه‌بندی نامحدود با `useInfiniteQuery` (خطوط ۹۸ تا ۱۳۴)

- `queryKey: ['hotel-list', queryStringWithoutPage]` تضمین می‌کند با تغییر هر فیلتر، کش صفحه ۱ همان ترکیب فیلتر جداگانه ذخیره شود.
- `placeholderData: (previousData) => previousData` باعث می‌شود هنگام تغییر فیلتر یا مرتب‌سازی، صفحه یک‌باره خالی و پرش‌دار نشود.
- `getNextPageParam`: با بررسی `lastPage.data.total_pages` تا آخرین صفحه موجود ادامه می‌دهد.
- آرایه `hotels` با `flatMap` تمام صفحات لودشده را یکپارچه به `HotelListContent` پاس می‌دهد.

## بخش ۴: اسکرول بی‌نهایت با `IntersectionObserver` (خطوط ۱۴۵ تا ۱۶۶)

- یک المنت `div` با `ref={loadMoreRef}` در انتهای لیست قرار دارد و با `rootMargin: '200px'` قبل از رسیدن کامل کاربر به انتهای صفحه، `fetchNextPage()` را اجرا می‌کند.
- **نکته تغییر سئو:** متن `"در حال بارگذاری..."` قبلاً در خروجی اسنیپت گوگل می‌افتاد؛ به همین دلیل به `"نمایش هتل‌های بیشتر..."` / `"ادامه فهرست هتل‌ها"` و فقط در زمان `hasNextPage` تغییر داده شده است.
- عدد `totalPages={0}` به `HotelListContent` داده شده تا دکمه‌های صفحه‌بندی سنتی در پایین مخفی بمانند.
