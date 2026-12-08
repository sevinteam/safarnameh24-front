---
title: صفحه اختصاصی هتل، اتاق‌ها و امکانات
category: کامپوننت‌های لندینگ
order: 5
summary: مستندسازی کامل فایل‌به‌فایل ماژول src/components/landing/modules/hotel برای صفحه جزئیات هتل.
---

# ماژول جزئیات هتل (`src/components/landing/modules/hotel/`)

تمامی داده‌های اولیه این بخش در فایل سرور `src/app/(landing)/hotel/[city]/[hotel]/page.tsx` از بک‌اند گرفته شده و از طریق `HydrationBoundary` به هوک‌های `useQuery` در کامپوننت‌های زیر تحویل داده می‌شوند. روی هر مسیر کلیک کنید تا کد و توضیحات بخش‌به‌بخش آن باز شود.

## ۱. فایل‌های ریشه، ناوبری و مشخصات هتل

| مسیر فایل | کاری که در فایل انجام شده است | نکات ادامه توسعه |
| --- | --- | --- |
| `src/components/landing/modules/hotel/index.ts` | اکسپورت متمرکز کامپوننت‌های اصلی صفحه هتل. | در صورت افزودن بخش جدید، از اینجا اکسپورت شود. |
| `src/components/landing/modules/hotel/molecules/HotelWrapper.tsx` | رپر کلاینت صفحه با `HotelActiveSectionProvider` و `AddCommentProvider` برای ردیابی بخش فعال و فرم دیدگاه. | هر دو کانتکست داخلی صفحه هتل اینجا تامین می‌شوند. |
| `src/components/landing/modules/hotel/molecules/Section.tsx` | کامپوننت استاندارد هر بخش با `sectionID` برای تشخیص بخش فعال هنگام اسکرول. | هنگام افزودن بخش جدید حتماً از این رپر استفاده کنید. |
| `src/components/landing/modules/hotel/SectionLinks.tsx` | نوار تب‌های پرش سریع بین بخش‌های صفحه بر اساس `sectionList` پویا. | لیست لینک‌ها در صفحه هتل محاسبه و پاس داده می‌شود. |
| `src/components/landing/modules/hotel/Configs.tsx` | دکمه‌های اشتراک‌گذاری، علاقه‌مندی و دسترسی سریع به گالری در نمای دسکتاپ. | به `Sharing` و `FavoriteButton` متصل است. |
| `src/components/landing/modules/hotel/Description.tsx` | نمایش توضیحات معرفی هتل از `['hotel-description', hotelSlug]` همراه با محاسبه هوشمند ارتفاع باکس مجاور و دکمه «مشاهده بیشتر / بستن». | از `ResizeObserver` و انیمیشن Framer Motion استفاده می‌کند. |
| `src/components/landing/modules/hotel/InitialInformation.tsx` | کارت مشخصات پایه هتل (لوگو، آدرس، تعداد اتاق و طبقات، ساعت ورود/خروج) همراه با نقشه `src/components/landing/modules/hotel/molecules/HotelMap.tsx`. | اگر مختصات جغرافیایی نامعتبر باشد نقشه کرش نمی‌کند. |
| `src/components/landing/modules/hotel/AdditionalDetails.tsx` | رندر توضیحات تکمیلی هتل (`['hotel-further-description', hotelSlug]`) در صورت وجود محتوا. | اگر فیلد خالی باشد رندر نمی‌شود. |
| `src/components/landing/modules/hotel/RulesAndRegulations.tsx` | نمایش قوانین پذیرش و کنسلی هتل از کوئری `['hotel-rules', hotelSlug]`. | فقط در صورت وجود متن قوانین نمایش داده می‌شود. |
| `src/components/landing/modules/hotel/EssentialTips.tsx` | نمایش نکات ضروری اقامت مسافر از کوئری قوانین. | در کنار `RulesAndRegulations` در ستون دوگانه قرار دارد. |
| `src/components/landing/modules/hotel/Facilities.tsx` | دسته‌بندی امکانات هتل و اتاق‌ها با استفاده از `src/components/landing/modules/hotel/molecules/facilities/DFacilities.tsx` و `src/components/landing/modules/hotel/molecules/facilities/MFacilities.tsx`. | داده از `['hotel-services', hotelSlug]` خوانده می‌شود. |
| `src/components/landing/modules/hotel/ImportantPlaces.tsx` | فاصله هتل تا اماکن مهم، فرودگاه و جاذبه‌های شهر با نقشه تعاملی (`src/components/landing/modules/hotel/molecules/important-places/ImportantPlaceMap.tsx`). | داده از `['hotel-nearby-places', hotelSlug]` تامین می‌شود. |
| `src/components/landing/modules/hotel/FrequentlyQuestions.tsx` | آکاردئون پرسش‌های متداول اختصاصی همان هتل از `['hotel-faqs', hotelSlug]`. | با اسکیما `FAQPage` هماهنگ است. |
| `src/components/landing/modules/hotel/Tags.tsx` | نمایش تگ‌های مرتبط هتل از `['hotel-tags', hotelSlug]`. | به تقویت ساختار موضوعی صفحه کمک می‌کند. |
| `src/components/landing/modules/hotel/SuggestedHotels.tsx` | اسلایدر هتل‌های مشابه و پیشنهادی در انتهای صفحه هتل. | برای افزایش نرخ ماندگاری کاربر کاربرد دارد. |

## ۲. گالری تصاویر و اتاق‌ها

- `src/components/landing/modules/hotel/organisms/Pictures.tsx` — دریافت تصاویر از `['hotel-pictures', hotelSlug]` و رندر نمای دسکتاپ (`src/components/landing/modules/hotel/molecules/pictures/LSPictures.tsx`) و موبایل (`src/components/landing/modules/hotel/molecules/pictures/SSPictures.tsx`) + مودال گالری (`src/components/landing/modules/hotel/molecules/pictures-gallery/LSPicturesGallery.tsx`).
- `src/components/landing/modules/hotel/Rooms.tsx` — کانتینر بخش اتاق‌ها با همگام‌سازی تاریخ شمسی با URL و ارسال درخواست دریافت اتاق‌ها.
- `src/components/landing/modules/hotel/molecules/rooms/RoomsContent.tsx` و `src/components/landing/modules/hotel/molecules/rooms/RoomsArea.tsx` — مرتب‌سازی اولویت‌دار اتاق‌ها (`getRoomPriorityRank`: ابتدا اتاق‌های تخفیف لحظه‌آخری قابل رزرو، سپس اتاق‌های عادی قابل رزرو و در انتها ظرفیت تکمیل)، مدیریت تب اتاق عادی (`NormalRoom.tsx`) و پکیج (`PackedRoom.tsx`) با کلید پایدار `room.id` و تقویم نرخ (`src/components/landing/modules/hotel/molecules/rooms/price-calendar/PriceCalendar.tsx`).

## ۳. دیدگاه مسافران، علاقه‌مندی و اشتراک‌گذاری

- `src/components/landing/modules/hotel/CustomerReviews.tsx` — میانگین امتیاز معیارها (`src/components/landing/modules/hotel/molecules/customer-reviews/ReviewsAverage.tsx`)، لیست نظرات (`src/components/landing/modules/hotel/molecules/customer-reviews/Reviews.tsx`) و فرم ثبت دیدگاه (`src/components/landing/modules/hotel/molecules/customer-review/AddCommentWrapper.tsx`).
- `src/components/landing/modules/hotel/molecules/favorite-button/FavoriteButton.tsx` — افزودن یا حذف هتل از کلکسیون‌های علاقه‌مندی کاربر.
- `src/components/landing/modules/hotel/molecules/sharing/Sharing.tsx` — منوی اشتراک‌گذاری لینک صفحه هتل و کپی لینک.
