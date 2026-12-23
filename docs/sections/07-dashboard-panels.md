---
title: داشبورد کاربر، پنل‌های ادمین و Route Handlerهای API
category: پنل‌ها و داشبورد
order: 7
summary: مستندسازی فایل‌به‌فایل صفحات /dashboard، پنل‌های /admin و /admins، و مسیرهای Proxy در src/app/api/.
---

# داشبورد کاربر، پنل‌های مدیریت و لایه API

تمامی صفحات داشبورد و مدیریت دارای متادیتای `noindex, nofollow` هستند و در `src/app/robots.ts` نیز برای کراولرها مسدود شده‌اند.

## ۱. صفحات داشبورد مسافران (`src/app/dashboard/`)

| مسیر فایل صفحه | کامپوننت‌های مرتبط در `src/components/dashboard/` | عملکرد |
| --- | --- | --- |
| `src/app/dashboard/layout.tsx` | `header/` (`navBar.tsx`, `topSide.tsx`, `notification.tsx`, `profileDropdown.tsx`), `mobileNav.tsx`, `mobileNotification.tsx`, `mobileProfile.tsx`, `notification.tsx` | لایوت مشترک داشبورد شامل منوی کناری/بالا، اعلان‌ها و گارد ورود کاربر. |
| `src/app/dashboard/page.tsx` | `home/` (`userStatus.tsx`, `userStatusInfo.tsx`, `userInfoBarCharts.tsx`, `latestReservationsTable.tsx`, `latestTicketsTable.tsx`, `filter.tsx`) و `page.tsx` | نمای کلی حساب کاربری: نمودار آمار رزروها، آخرین رزروها و آخرین تیکت‌ها. |
| `src/app/dashboard/reservations/page.tsx` | `reservation/` (`filter.tsx`, `allFactorsTable.tsx`, `canclationErrorDrawer.tsx`, `dialog/*`) | لیست کل رزروها، فیلتر وضعیت و مودال‌های ثبت درخواست کنسلی و دلیل کنسلی. |
| `src/app/dashboard/reservations/[id]/page.tsx` | `reservationFactor/` (`header.tsx`, `hotelAcceptSection.tsx`, `roomsSection.tsx`, `rulesSection.tsx`) | جزئیات فاکتور هر رزرو، وضعیت تایید هتل، اتاق‌های رزروشده و چاپ واچر. |
| `src/app/dashboard/financial/page.tsx` | `financial/` (`introduction.tsx`, `invoice.tsx`, `customCharge.tsx`, `iconedPrice.tsx`, `dialog/*`) | نمای اصلی بخش مالی و انتخاب مبلغ شارژ کیف پول با دیالوگ‌های نتیجه پرداخت. |
| `src/app/dashboard/financial/wallet/page.tsx` | `financial/` و `financialCartToCart/` | مدیریت تراکنش‌های کیف پول. |
| `src/app/dashboard/financial/cart-to-cart/page.tsx` | `financialCartToCart/` (`userCreditCard.tsx`, `cardNumberInputs.tsx`, `emergencieForm.tsx`, `selectMode.tsx`, `dialog/*`) | ثبت فیش کارت‌به‌کارت، کارت‌های بانکی کاربر و آپلود رسید واریزی. |
| `src/app/dashboard/financial/detailed-report/page.tsx` | `financialDetailedReport/` (`search.tsx`, `table.tsx`) | گزارش ریز تراکنش‌های مالی همراه با جستجو و فیلتر. |
| `src/app/dashboard/financial/subscription/page.tsx` | `financialSubscription/` (`subscriptionPicker.tsx`, `subscriptionsDetails.tsx`, `table.tsx`, `dialog/buySubscriptionDialog.tsx`) و `financialCartToCart/subscription/*` | مشاهده وضعیت اشتراک‌های مالی، نمودار مصرف و خرید یا تمدید اشتراک. |
| `src/app/dashboard/passengers/page.tsx` | `passengers/` (`filter.tsx`, `table.tsx`, `dialogInput.tsx`, `dialog/*`) | دفترچه مسافران پرکاربرد: افزودن، ویرایش و حذف مسافر برای پرکردن سریع فرم رزرو. |
| `src/app/dashboard/profile/page.tsx` | `profile/` (`personalInfoForm.tsx`, `bankInfoForm.tsx`, `creditCardDropdown.tsx`, `profileToggler.tsx`, `legal/legalInfoForm.tsx`, `legal/legalBankInfo.tsx`, `dialog/*`) | ویرایش اطلاعات هویتی حقیقی، حساب حقوقی شرکت‌ها برای صدور فاکتور رسمی و شماره کارت بانکی. |
| `src/app/dashboard/favorites/page.tsx` و `[id]/page.tsx` | `favorites/` (`index.tsx` و جزئیات کلکسیون) | مدیریت پوشه‌ها/کلکسیون‌های هتل‌های نشان‌شده توسط کاربر. |
| `src/app/dashboard/tickets/page.tsx` | `ticket/` (`ticketsContext.tsx`, `ticketsNavBar.tsx`, `ticketItem.tsx`, `messageItem.tsx`, `sendMessage.tsx`, `voiceRecorder.tsx`, `audioWave.tsx`, `fileItem.tsx`, `dialog/*`) و `upload/*` | سیستم تیکتینگ پشتیبانی با ارسال فایل و ضبط پیام صوتی (`voiceRecorder.tsx` + `audioWave.tsx`). |
| `src/app/dashboard/customer-club/` (`page.tsx`, `list/page.tsx`, `gifts/page.tsx`) | `customerClub/` (`clubSlider.tsx`, `clubList.tsx`, `gifts.tsx`, `rules.tsx`, `tickets.tsx`, `dialog/*`) | باشگاه مشتریان زروان تریپ: امتیازها، جوایز، قوانین باشگاه و تاریخچه امتیازات. |
| `src/components/dashboard/ui/*` | `bankIcon.tsx`, `circluarTimer.tsx`, `customPagination.tsx`, `customSonner/*`, `datePicker.tsx`, `iconInput.tsx`, `loading.tsx`, `sheet.tsx`, `toggleButtons.tsx` | کیت UI اختصاصی داشبورد. |

## ۲. پنل‌های ادمین و تحلیل سئو (`src/app/admin/`, `src/app/admins/`, `src/app/seoadmins/` و `src/lib/adminSession.ts`)

| مسیر فایل | وظیفه و پیاده‌سازی |
| --- | --- |
| `src/lib/adminSession.ts` | بررسی اعتبار نشست ادمین از کوکی/توکن و همگام‌سازی وضعیت دسترسی تیکتینگ (`AdminSessionResult`). |
| `src/app/api/admins/session/route.ts` | Route Handler سمت سرور برای Probe کردن دسترسی ادمین روی `https://cps.safarnameh24.com/api/v1` با هدرهای امنیتی `no-store` و `X-Robots-Tag: noindex, nofollow`. |
| `src/app/admins/ticketings/layout.tsx`, `page.tsx`, `login/page.tsx` | میز کار تیکتینگ ادمین با صفحه لاگین اختصاصی و بررسی نشست سمت سرور. |
| `src/app/admin/tickets/layout.tsx`, `page.tsx` | صفحه مدیریت تیکت‌های ادمین. |
| `src/components/admin/` | کامپوننت‌های رابط کاربری پنل مدیریت و پاسخگویی تیکت‌ها. |
| `src/app/seoadmins/layout.tsx` و `page.tsx` | داشبورد آنالیز و عیب‌یابی سئو (دارای `noindex, nofollow` در متادیتا، `next.config.ts`, `proxy.ts` و `robots.ts`). |
| `src/components/seoadmins/*` | کامپوننت‌های ماژولار داشبورد سئو: `SeoAdminsDashboard` (تغییر نمای کارفرما/برنامه‌نویس و ۴ تب اصلی)، `DeveloperGateModal` (رمز ورود بخش برنامه‌نویس `alirezazzz9419@`)، `SeoKpiCards`، `SeoAnalyticsCharts` (۴ نمودار تعاملی Recharts)، `SeoIssuesPanel` (چک‌لیست مشکلات دوحالته + جدول پروب اسلاگ‌ها)، `SeoGapsPanel` (ماتریس ۱۰ کمبود سئو با فیلتر و کد آماده)، `SeoCoverageTables` (جدول پوشش شهرها و هتل‌ها)، `LiveUrlInspector` (تست زنده مقایسه `safarnameh24.com` و `dev.safarnameh24.com`)، `DeveloperToolsHub` (شبیه‌ساز `robots.txt`، استخراج‌کننده خام `JSON-LD` و خروجی JSON/Markdown) و `formatters.ts`. |
| `src/app/api/seoadmins/audit/route.ts` | دریافت گزارش زنده سئو از `src/lib/seoAuditEngine.ts` با قابلیت بروزرسانی (`?refresh=1`). |
| `src/app/api/seoadmins/probe/route.ts` | تست زنده یک مسیر روی `safarnameh24.com` یا `dev.safarnameh24.com` شامل بررسی HTTP Status، ریدایرکت، `X-Robots-Tag`، `canonical`، `hreflang` و `JSON-LD`. |

## ۳. هسته پراکسی API (`src/app/api/v1/[...path]/route.ts`)

- تمامی درخواست‌های کلاینت با پیشوند `/api/v1/...` از این Route Handler عبور کرده و به `https://cps.safarnameh24.com/api/v1/...` پروکسی می‌شوند.
- به‌صورت خودکار اسلش پایانی (`/`) مورد نیاز Django را روی مسیرهای غیرفایلی تنظیم می‌کند.
- دارای مکانیزم `UPSTREAM_COOLDOWN_MS` برای جلوگیری از فریز شدن صفحه در زمان قطعی لحظه‌ای بک‌اند (بازگرداندن ۵۰۴ سریع در Cooldown کوتاه روی متدهای GET/HEAD).
- هدرهای حساس مثل `host`, `origin`, `referer`, `x-forwarded-*` را فیلتر و استانداردسازی می‌کند تا درخواست‌ها در سرور اصلی با خطای CORS یا CSRF مواجه نشوند.
