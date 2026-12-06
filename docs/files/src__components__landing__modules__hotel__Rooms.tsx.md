---
title: تشریح بخش‌به‌بخش کد src/components/landing/modules/hotel/Rooms.tsx
summary: توضیح همگام‌سازی تقویم شمسی با URL، واکشی اتاق‌های قابل رزرو هتل و دلیل ارسال passengers=0.
---

# تشریح خط‌به‌خط فایل `src/components/landing/modules/hotel/Rooms.tsx`

این کامپوننت لیست اتاق‌های قابل رزرو هر هتل را در صفحه `/hotel/[city]/[hotel]` مدیریت و به `RoomsContent` ارسال می‌کند.

## بخش ۱: تبدیل تاریخ شمسی و همگام‌سازی با URL (`useEffect` خطوط ۵۶ تا ۸۲)

- تاریخ‌های انتخاب‌شده کاربر از `useDatePickerContext()` گرفته شده و با کتابخانه `react-date-object` (`persianCalendar` + `persianLanguage`) به فرمت `YYYY-MM-DD` تبدیل می‌شوند.
- اگر کاربر تاریخی انتخاب نکرده باشد، به‌صورت پیش‌فرض **امروز تا فردا** (۱ شب) محاسبه می‌شود.
- با `router.replace(\`${pathname}?start-date=${startDate}&end-date=${endDate}\`, { scroll: false })` آدرس فعلی صفحه هتل بدون اسکرول ناگهانی و با حفظ شهر و اسلاگ هتل آپدیت می‌شود.

## بخش ۲: کوئری دریافت اتاق‌ها (`useQuery`)

- با `queryKey: ['hotel-rooms', hotelSlug, queryString]` فقط زمانی فعال می‌شود (`enabled`) که هر دو تاریخ شروع و پایان آماده باشند.
- **نکته مهم منطقی:** پارامتر `passengers` در این کامپوننت عمداً `'0'` ارسال می‌شود تا فیلتر ظرفیت اتاق‌ها مخفی نشود و کاربر بتواند تمام انواع اتاق‌های هتل را ببیند و خودش تعداد اتاق انتخاب کند.
