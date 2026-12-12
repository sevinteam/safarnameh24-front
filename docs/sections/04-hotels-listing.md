---
title: لیست هتل‌ها، فیلترها و جستجو
category: کامپوننت‌های لندینگ
order: 4
summary: تشریح فایل‌به‌فایل ماژول src/components/landing/modules/hotels شامل اسکرول بی‌نهایت، مرتب‌سازی، فیلترها و کارت‌های هتل.
---

# ماژول لیست هتل‌ها (`src/components/landing/modules/hotels/`)

این ماژول در هر دو مسیر `/hotel` و `/hotel/[city]` رندر می‌شود و تمام فیلترها را با URL از طریق `nuqs` همگام‌سازی می‌کند. برای مشاهده تشریح خط‌به‌خط هر فایل روی مسیر آن کلیک کنید.

## ۱. فایل‌های هسته لیست، مرتب‌سازی و پارامترها

| مسیر فایل | کاری که در فایل انجام شده است | نکات ادامه توسعه |
| --- | --- | --- |
| `src/components/landing/modules/hotels/index.ts` | اکسپورت متمرکز ماژول (`HotelList`, `Filters`, `Setting`, `SuggestedHotels`, `AmazingHotels`, `Pagination`). | برای استفاده در صفحات دیگر از همین فایل ایمپورت کنید. |
| `src/components/landing/modules/hotels/helpers/hotel-list.ts` | تعریف پارسرهای `nuqs` (`parseAsHotelSort`, `parseAsShowToggle`)، انواع پاسخ API (`ApiResponse`) و تابع `getDates` برای تبدیل بازه تاریخ. | گزینه‌های جدید مرتب‌سازی (`HotelSortOption`) باید ابتدا اینجا اضافه شوند. |
| `src/components/landing/modules/hotels/HotelList.tsx` | موتور اصلی لیست هتل‌ها با `useInfiniteQuery` روی `/hotel/hotels/best-filter/` و اسکرول بی‌نهایت با `IntersectionObserver` (`rootMargin: '200px'`). متن قدیمی لودینگ حذف و اصلاح شده است. | همگام‌سازی خودکار با کانتکست‌های تاریخ، شهر و مسافران دارد. |
| `src/components/landing/modules/hotels/HotelListContent.tsx` | رابط کاربری لیست هتل‌ها: نوار مرتب‌سازی، سوییچ نمای «لیستی» و «کنار هم» در دسکتاپ، نشان متحرک لحظه آخری، اسکلتون بارگذاری و کارت خطا. | لینک کارت‌ها پارامترهای تاریخ و مسافر را حفظ می‌کند. |
| `src/components/landing/modules/hotels/Setting.tsx` | نوار خلاصه تنظیمات فعال جستجو (تاریخ، شهر، تعداد مسافر، نتیجه یافت‌شده) و دسترسی سریع به تغییر جستجو. | از `src/context/HotelListQueryContext.tsx` تعداد نتایج را می‌خواند. |
| `src/components/landing/modules/hotels/Pagination.tsx` | کامپوننت صفحه‌بندی (فعلاً با `totalPages={0}` غیرفعال است چون اسکرول بی‌نهایت فعال است). | برای بازگشت به صفحه‌بندی عددی آماده استفاده است. |
| `src/components/landing/modules/hotels/SuggestedHotels.tsx` | ردیف ویژه بالای لیست برای حالت `suggested-hotels=show`. | با فیلترهای `SwitchCase` در سایدبار در ارتباط است. |
| `src/components/landing/modules/hotels/AmazingHotels.tsx` | ردیف ویژه بالای لیست برای حالت `amazing-hotels=show`. | با فیلترهای `SwitchCase` در سایدبار در ارتباط است. |

## ۲. فیلترهای جانبی (`molecules/filters/`)

| مسیر فایل | عملکرد دقیق |
| --- | --- |
| `src/components/landing/modules/hotels/Filters.tsx` | ظرف اصلی فیلترها در سایدبار دسکتاپ و باکس فیلتر بالای صفحه. |
| `src/components/landing/modules/hotels/molecules/filters/ClearFilters.tsx` | دکمه پاک‌سازی یکجای تمام فیلترهای URL. |
| `src/components/landing/modules/hotels/molecules/filters/PriceRange.tsx` | اسلایدر انتخاب حداقل و حداکثر قیمت شبانه با همگام‌سازی `min-price` و `max-price`. |
| `src/components/landing/modules/hotels/molecules/filters/Star.tsx` | فیلتر چندانتخابی تعداد ستاره‌های هتل (`1` تا `5` ستاره). |
| `src/components/landing/modules/hotels/molecules/filters/residence-type/ResidenceType.tsx` | فیلتر نوع اقامتگاه (هتل، هتل‌آپارتمان، بوم‌گردی، بوتیک‌هتل). |
| `src/components/landing/modules/hotels/molecules/filters/facilities/HotelFacilities.tsx` | فیلتر امکانات کلی هتل. |
| `src/components/landing/modules/hotels/molecules/filters/facilities/RoomFacilities.tsx` | فیلتر امکانات داخل اتاق‌ها. |
| `src/components/landing/modules/hotels/molecules/filters/other-filters/OtherFilters.tsx` | تاگل‌های وضعیت ویژه (فقط تخفیف شگفت‌انگیز، فقط پیشنهادی، فقط لحظه آخری). |

## ۳. کارت‌های هتل و وضعیت‌ها

| مسیر فایل | عملکرد دقیق |
| --- | --- |
| `src/components/landing/modules/hotels/molecules/hotel-card/DHotelCard.tsx` | کارت افقی دسکتاپ شامل تصویر، امتیاز، نظرات، تخفیف، قیمت و لینک مستقیم `/hotel/{citySlug}/{slug}`. |
| `src/components/landing/modules/hotels/molecules/hotel-card/MHotelCard.tsx` | کارت واکنش‌گرا برای موبایل و تبلت با حفظ پارامترهای تاریخ و مسافر. |
| `src/components/landing/modules/hotels/molecules/hotel-card/Tags.tsx` | نمایش برچسب‌ها و ویژگی‌های کلیدی هتل روی کارت. |
| `src/components/landing/modules/hotels/molecules/hotel-not-found.tsx` | پیام راهنما و پیشنهاد تغییر فیلترها در صورت نبود نتیجه. |
| `src/components/landing/modules/hotels/molecules/Favorite-hotel/FavoriteButton.tsx` | دکمه علاقه‌مندی روی کارت هتل و گارد ورود کاربر مهمان. |
