---
title: تشریح خط‌به‌خط کد src/components/landing/shared/hotel-card/hotel-card.type-a.tsx
summary: توضیح کامپوننت کارت استاندارد هتل در صفحه اصلی، نمایش امتیاز، تعداد دیدگاه واقعی، ستاره‌ها و بج تخفیف.
---

# تشریح خط‌به‌خط فایل `src/components/landing/shared/hotel-card/hotel-card.type-a.tsx`

این کامپوننت کارت عمودی نمایش هتل‌ها در بخش‌های `AmazingHotels`، `SuggestedHotels` و `RecommendedHotels` است.

## بررسی خط‌به‌خط و ساختار کد

- **استخراج امن فیلدهای قیمت و متا:**
  - فیلدهای قیمت (`price`, `originalPrice`, `discountPercentage`) را هم از فرمت آبجکت جدید و هم از `price_info` پشتیبانی می‌کند تا خطای `ReferenceError` یا مغایرت داده رخ ندهد.
  - تعداد دیدگاه‌ها از `raw.reviewCount ?? raw.comment_count ?? raw.comments_count ?? 0` خوانده می‌شود (جایگزین مقدار ثابت قبلی `568`) و در صورت صفر بودن نمایش داده نمی‌شود.
  - تعداد ستاره (`stars`) فقط در صورتی که `stars > 0` باشد رندر می‌شود.
- **نشان کیفی امتیاز و تخفیف:**
  - برچسب و رنگ امتیاز از `getRatingTier(rating)` در `src/components/landing/shared/hotel-card/get-ranking-tier.ts` گرفته می‌شود.
  - در صورت وجود تخفیف فعال (`discountPercentage > 0`)، نشان «تخفیف» روی تصویر و بج درصد به‌همراه قیمت خط‌خورده قبل از تخفیف در پایین کارت نمایش داده می‌شوند.
- **لینک‌سازی سئومحور:**
  - کل کارت با `<Link>` به مسیر `/hotel/{citySlug}/{hotelSlug}` متصل است.
