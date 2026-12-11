---
title: فرایند رزرو، مسافرها و پرداخت
category: رزرو و پرداخت
order: 6
summary: شرح فایل‌به‌فایل صفحات payment، کالبک‌های بانکی، وب‌سوکت استعلام ظرفیت، فرم مسافر و تسویه کیف پول.
---

# ماژول پرداخت و تکمیل رزرو (`src/app/(landing)/payment/` و `src/components/landing/modules/payment/`)

مسیر `/payment` شامل ۴ گام متوالی است و نباید در موتورهای جستجو ایندکس شود (`src/app/robots.ts` آن را مسدود کرده است). وضعیت مراحل از طریق کانتکست‌های `src/context/PaymentInvoiceContext.tsx`، `src/context/PaymentLoadingContext.tsx` و `src/context/ReservationStatusContext.tsx` مدیریت می‌شود. روی هر فایل کلیک کنید تا تشریح جزئیات کد آن باز شود.

## ۱. صفحات و Route Handlerهای پرداخت

| مسیر فایل | وظیفه و پیاده‌سازی |
| --- | --- |
| `src/app/(landing)/payment/layout.tsx` | لایوت مشترک گام‌های پرداخت شامل `ContextWrapper` و نمایش مرحله‌شمار بالای صفحه. |
| `src/app/(landing)/payment/check-reservation-information/page.tsx` | گام ۱: بررسی و استعلام تایید ظرفیت اتاق از سمت هتل/پشتیبانی. |
| `src/app/(landing)/payment/complete-passengers-information/page.tsx` | گام ۲: ثبت اطلاعات رزروکننده، مسافر اصلی و مسافران هر اتاق (ملی یا خارجی، نیم‌شارژ و ظرفیت اضافه). |
| `src/app/(landing)/payment/confirm-information/page.tsx` | گام ۳: تایید نهایی مشخصات، اعمال کد تخفیف، کسر از کیف پول و انتقال به درگاه بانکی. |
| `src/app/(landing)/payment/watcher-info/page.tsx` | گام ۴ (پس از پرداخت): نمایش وضعیت نهایی رزرو، کد پیگیری و دریافت واچر آنلاین. |
| `src/app/api/v1/payment/callback/route.ts` | دریافت بازگشت درگاه پرداخت و هدایت کاربر به صفحه نتیجه واچر یا خطا. |
| `src/app/api/v1/finance/wallet/payment-callback/route.ts` | کالبک بازگشت درگاه برای شارژ کیف پول کاربر در داشبورد. |

## ۲. هسته منطقی و فایل‌های ماژول `payment`

| مسیر فایل | کاری که در فایل انجام شده است | نکات ادامه توسعه |
| --- | --- | --- |
| `src/components/landing/modules/payment/ContextWrapper.tsx` | تامین‌کننده کانتکست‌های پرداخت در لایوت پرداخت. | هر تغییری در کانتکست‌های سراسری پرداخت اینجا تزریق می‌شود. |
| `src/components/landing/modules/payment/StepTwoWrapper.tsx` | مدیریت رندر گام دوم، واکشی جزئیات رزرو و مقداردهی اولیه فرم مسافران. | هماهنگی بین داده‌های سرور و `react-hook-form` اینجاست. |
| `src/components/landing/modules/payment/helpers/useReservationStatus.ts` | پایش زنده وضعیت تایید رزرو با Polling. | برای دیباگ تایم‌اوت تایید ظرفیت، همراه با `src/components/landing/modules/payment/helpers/useReservationWebSocket.ts` بررسی شود. |
| `src/components/landing/modules/payment/helpers/schema.ts` | اسکیماهای `zod` برای اعتبارسنجی کد ملی، شماره پاسپورت، نام فارسی/انگلیسی، موبایل و ایمیل مسافران. | قوانین اعتبارسنجی فیلدهای مسافر اینجا متمرکز است. |

## ۳. ارگانیسم‌ها و مولکول‌های پرداخت

- `src/components/landing/modules/payment/organisms/Stepper.tsx` — نمایش پیشرفت مراحل ۴گانه رزرو و بازگشت امن بین مراحل.
- `src/components/landing/modules/payment/organisms/CapacityStatusCard.tsx` و `src/components/landing/modules/payment/organisms/CheckReservationInfo.tsx` — نمایش وضعیت در انتظار تایید/تاییدشده همراه با تایمر.
- `src/components/landing/modules/payment/organisms/ReservationForm.tsx` — فرم کامل ورود مشخصات مسافران هر اتاق با انتخاب سریع از دفترچه مسافران پرکاربرد (`src/components/landing/modules/payment/molecules/reservation-form/PassengersNoteBook.tsx`).
- `src/components/landing/modules/payment/organisms/ApplyDiscountCode.tsx` — اعمال و حذف کد تخفیف روی فاکتور رزرو.
- `src/components/landing/modules/payment/organisms/WalletWithdraw.tsx` — نمایش موجودی کیف پول و کسر تمام یا بخشی از مبلغ فاکتور.
- `src/components/landing/modules/payment/organisms/PaymentInvoice.tsx` — پیش‌فاکتور دقیق شامل مبلغ پایه، تخفیف، نیم‌شارژ، ظرفیت اضافه و مبلغ نهایی قابل پرداخت.
- `src/components/landing/modules/payment/organisms/WatcherInfo.tsx` — نمایش نتیجه نهایی پرداخت، کد پیگیری و دریافت/چاپ واچر اقامت.
- `src/components/landing/modules/payment/utils/handle-submission/completePassengersInformation.tsx` — ارسال نهایی فرم مسافران به سرور و مدیریت خطاهای برگشتی API.
