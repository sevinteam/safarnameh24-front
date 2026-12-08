---
title: تشریح خط‌به‌خط کد src/components/landing/modules/home/AmazingHotels.tsx
summary: توضیح کامل کاروسل هتل‌های شگفت‌انگیز، استخراج اتاق دارای بیشترین تخفیف، حذف هتل‌های بدون تخفیف و ساختار RTL Swiper.
---

# تشریح خط‌به‌خط فایل `src/components/landing/modules/home/AmazingHotels.tsx`

این کامپوننت بخش **هتل‌های شگفت‌انگیز** (`Flash Sale`) صفحه اصلی را رندر می‌کند و فقط هتل‌هایی را نمایش می‌دهد که حداقل یک اتاق تخفیف‌دار فعال داشته باشند.

## بررسی خط‌به‌خط و ساختار کد

- **نرمال‌سازی داده‌ها (`normalizeHotelToCard`):**
  - فیلدهای دریافتی از بک‌اند جدید و قدیمی (`price`, `originalPrice`, `discountPercentage`, `reviewCount`, `stars`, `city`, `hotel_slug`) را به ساختار یکدست `HotelCard` تبدیل می‌کند.
  - تعداد دیدگاه‌ها از `reviewCount ?? comment_count ?? comments_count ?? 0` خوانده می‌شود.
- **منطق دریافت داده (`useQuery` با کلید `['amazing-hotels-by-city', selectedCity]`):**
  1. ابتدا از اندپوینت `/hotels/recommended-hotels/?type=flash_sale` (و در صورت انتخاب شهر با `&city=...`) داده می‌گیرد.
  2. اگر اندپوینت اول خالی باشد یا خطا بدهد، به `/hotel/hotels/amazing-hotels/` سوییچ کرده و با تابع `enrichHotelsWithMaxDiscountRoom` از اندپوینت `/hotel/hotels/{slug}/rooms` (برای تاریخ امروز و فردا) اتاق قابل رزروی که **بیشترین درصد تخفیف** را دارد استخراج می‌کند.
  3. هتل‌هایی که هیچ اتاق تخفیف‌دار فعالی ندارند حذف می‌شوند تا کارد بدون تخفیف در لیست شگفت‌انگیز نمایش داده نشود.
- **محاسبه هم‌زمان با `useMemo` و کنترل نمایش:**
  - `cities`، `activeCity` و `hotelsList` مستقیماً از `queryData` و با فیلتر `discountPercentage > 0` ساخته می‌شوند تا پرش اولیه کارت‌های آزمایشی (`MOCK_HOTELS`) رخ ندهد.
  - اگر درخواست موفق باشد و هیچ هتل تخفیف‌داری وجود نداشته باشد، کل بخش `null` برمی‌گرداند.
- **ساختار RTL Swiper و هم‌ارتفاعی کارت‌ها:**
  - از `-ml-5 xl:ml-0`، `watchOverflow`، `observer`، `observeParents` و کلید پویا روی `<Swiper>` استفاده شده است تا در چیدمان راست‌به‌چپ تراز اسلایدها دقیق بماند.
  - روی `SwiperSlide` کلاس‌های `!flex !h-auto max-w-72 flex-col xl:max-w-full` و روی `HotelCardTypeA` کلاس `w-full flex-1` قرار گرفته تا تمام کارت‌های ردیف هم‌ارتفاع باشند.
