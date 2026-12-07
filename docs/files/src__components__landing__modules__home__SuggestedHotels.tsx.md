---
title: تشریح خط‌به‌خط کد src/components/landing/modules/home/SuggestedHotels.tsx
summary: توضیح کاروسل هتل‌های پیشنهادی صفحه اصلی، همگام‌سازی شهر فعال از سرور و مکانیزم Fallback شبکه.
---

# تشریح خط‌به‌خط فایل `src/components/landing/modules/home/SuggestedHotels.tsx`

این کامپوننت بخش **هتل‌های پیشنهادی** (`special_offer`) را در صفحه اصلی رندر می‌کند.

## بررسی خط‌به‌خط و ساختار کد

- **مدیریت Stateها:**
  - `selectedCity`: پیش‌فرض رشته خالی (`''`) است تا در بارگذاری اولیه پارامتر `city` اجباری به سرور ارسال نشود و `active_city` بر اساس اولویت شهرهای بک‌اند انتخاب گردد.
  - `cities` و `activeCity`: لیست شهرهای دارای پیشنهاد و شهر فعال حال حاضر.
  - `hotelsList`: آرایه هتل‌های پیشنهادی برای نمایش در کاروسل.
- **کوئری شبکه (`useQuery`):**
  - با کلید `['suggested-hotels-by-city', selectedCity]` اندپوینت `/hotels/recommended-hotels/?type=special_offer` را فراخوانی می‌کند و فقط زمانی `&city=...` اضافه می‌شود که کاربر شهر خاصی را انتخاب کرده باشد.
  - در صورت خطای شبکه، به `/hotel/hotels/suggested-hotels` برمی‌گردد.
  - طبق منطق `HotelCardsCollectionAPIView`، در حالت `special_offer` قیمت خالص بدون بج تخفیف و قیمت خط‌خورده نمایش داده می‌شود.
- **استفاده از Swiper:**
  - کاروسل در موبایل با `slidesPerView: 'auto'` و در دسکتاپ با ۴ ستون رندر می‌شود و کارت‌ها از `HotelCardTypeA` استفاده می‌کنند.
