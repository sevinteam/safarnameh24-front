---
title: ماژول مجله گردشگری، وبلاگ و سئوی داینامیک
category: ماژول‌ها و محتوا
order: 12
summary: مستند کامل صفحات /blog و /blog/[slug]، سایت‌مپ /blog-sitemap.xml، اتصال به TinyMCE و ۲۰ فونت فارسی، حذف کامل دیتای فیک و قرارداد API جنگو (BlogSEOMeta).
---

# ماژول مجله گردشگری و وبلاگ (`/blog`, `/blog/[slug]`, `/blog-sitemap.xml`)

تمام صفحات و کامپوننت‌های مجله گردشگری به‌طور کامل به API بک‌اند جنگو متصل شده‌اند و هیچ دیتای ساختگی/فیک در فرانت باقی نمانده است. در صورت نبود داده از سمت سرور، وضعیت‌های خالی فارسی نمایش داده می‌شوند و برای اسلاگ‌های ناموجود مقاله، صفحه `404` واقعی برگردانده می‌شود.

## ۱. مسیرها و فایل‌های اضافه‌شده / به‌روزرسانی‌شده

| مسیر فایل | شرح کامل عملکرد |
| --- | --- |
| `src/app/(landing)/blog/page.tsx` | صفحه اصلی مجله گردشگری با `generateMetadata()` داینامیک متصل به `GET /blog/seo/` (با Fallback استاندارد) و اسکیمای JSON-LD شامل `Blog` و `BreadcrumbList`. |
| `src/app/(landing)/blog/[slug]/page.tsx` | صفحه جزئیات مقاله: دریافت اطلاعات مقاله و `seo_meta` از `GET /blog/articles/<slug>/` (و Fallback روی `/seo/`)، فراخوانی `notFound()` برای اسلاگ ناموجود (`404` + `noindex`)، تولید متادیتای کامل (`title`, `description`, `keywords`, `canonical`, `robots`, `OpenGraph article`, `Twitter Card`)، اسکیمای JSON-LD (`BlogPosting`/`Article`/`NewsArticle`/`HowTo`, `BreadcrumbList`, `FAQPage`) و بارگذاری ۲۰ فونت فارسی هماهنگ با TinyMCE. |
| `src/app/blog-sitemap.xml/route.ts` | سایت‌مپ پویا مقالات با کش ساعتی (`revalidate = 3600`)؛ تغذیه از `GET /blog/sitemap/` (با Fallback روی `GET /blog/articles/?page_size=100`)، حذف خودکار مقالات `no_index=true`، پشتیبانی `canonical_url`، `lastmod`، `changefreq`، `priority` و تگ‌های `<image:image>`. |
| `src/app/sitemap.xml/route.ts` | ثبت `blog-sitemap.xml` در `<sitemapindex>` مادر. |
| `src/app/robots.ts` | باز کردن خزش روی `/blog`, `/blog/` و `/blog-sitemap.xml`. |
| `src/components/landing/shared/header/TourismMagazineHeader.tsx` | اصلاح اندپوینت دسته‌بندی‌ها از `/config/tourism-categories/` به `/blog/categories/` و حذف آرایه فیک `DEFAULT_CATEGORIES`. |

## ۲. کامپوننت‌های UI ماژول (`src/components/landing/modules/tourism-magazine/`)

| کامپوننت | نقش و تغییرات اصلی |
| --- | --- |
| `MagazineView.tsx` | اتصال بخش استوری‌ها به `GET /blog/stories/` و حذف دیتای فیک `STORIES`؛ نمایش پیام خالی در صورت نبود استوری فعال و گارد `<StoryModal>`. |
| `BlogHeroBanner.tsx` | حذف شمارنده فیک دسته‌ها؛ تب‌ها فقط شامل «همه مطالب» و دسته‌های واقعی `apiCategories` هستند. |
| `PopularArticlesSection.tsx` | حذف نمایش Fallback فیک، هم‌راستاسازی مرتب‌سازی پربازدیدها با `sort=popular` و آدرس‌دهی نسبی مدیاها روی `https://cps.safarnameh24.com`. |
| `InterestingBlogsSection.tsx` | حذف Fallback دیتای فیک و نمایش وضعیت خالی فارسی در صورت نبود مقاله جذاب. |
| `BlogArticlesGridSection.tsx` | آرشیو صفحه‌بندی‌شده فقط از پاسخ واقعی API بدون داده پیش‌فرض. |
| `BlogArticleDetailHero.tsx` | حذف نام نویسنده/بازدید/خلاصه/لینک کوتاه فیک؛ نمایش `short_link` واقعی بک‌اند، تاریخ و ساعت دقیق فارسی، آیکون علاقه‌مندی مشابه صفحه هتل (`FavoriteIcon`)، ترتیب RTL نوار اکشن (بازدید → واتساپ → تلگرام → لایک) و ارتفاع بهینه تصویر شاخص با خط جداکننده پایین. |
| `BlogArticleDetailContent.tsx` | پاک‌سازی کامل متن TinyMCE با `DOMPurify` (کلاس `rules-content`)، تبدیل لینک‌های نسبی `/media/...`، استخراج خودکار تیترهای `h2`/`h3` برای «دسترسی سریع عناوین» (TOC)، سایدبار چسبان با اسکرول باریک (`.aside-slim-scrollbar` با عرض `2px`) و `rounded-lg` روی دکمه‌های آکاردئون، باکس اول سایدبار «۵ مقاله پربازدید» (مرتب نزولی بر اساس `view_count`)، باکس دوم «۵ مقاله بروزشده» (`sort=updated&page_size=5`)، حذف تمام بخش‌های فیک گالری/تگ/ویدیو/بدنه/مقالات مشابه و نمایش فقط زمانی که داده واقعی وجود دارد. |
| `ArticleFavoriteButton.tsx` | دکمه افزودن/حذف مقاله به لیست علاقه‌مندی‌های داشبورد با همان آیکون `FavoriteIcon` صفحه داخلی هتل. |
| `blogArticlesData.ts` | توابع کمکی فرمت تاریخ جلالی/فارسی، تبدیل اعداد به فارسی و `normalizeBlogImageUrl` (پشتیبانی از `cps.safarnameh24.com` و ارتقای `http` به `https`). |

## ۳. سیستم فونت‌های فارسی هماهنگ با TinyMCE

در `src/app/(landing)/blog/[slug]/page.tsx` بیست فونت ایرانی/فارسی معتبر به‌صورت `<link rel="stylesheet" precedence="default" ... />` بارگذاری می‌شوند تا دقیقاً با `font_family_formats` در `TINYMCE_DEFAULT_CONFIG` جنگو مطابقت داشته باشند (پیش‌فرض کل سایت همچنان **`IRANSansX`** محلی است):

- **محلی:** `IRANSansX`
- **فونت‌های کلاسیک ایرانی (jsDelivr):** `Shabnam`, `Sahel`, `Samim`, `Parastoo`, `Tanha`
- **Google Fonts فارسی/عربی:** `Vazirmatn`, `Lalezar`, `Gulzar`, `Markazi Text`, `Noto Sans Arabic`, `Noto Naskh Arabic`, `IBM Plex Sans Arabic`, `El Messiri`, `Baloo Bhaijaan 2`, `Amiri`, `Mirza`, `Scheherazade New`, `Readex Pro`, `Harmattan`

> در TinyMCE 6/7 باید `toolbar_mode: "wrap"` و `fontfamily fontsize blocks` در ابتدای `toolbar` قرار بگیرند تا انتخابگر فونت مستقیم در نوار ابزار اصلی دیده شود. برای رفع خطای `403` آپلود عکس نیز `tinymce_csrf.js` به‌صورت سراسری در `templates/admin/base_site.html` بارگذاری می‌شود.

## ۴. قرارداد API بک‌اند جنگو (`blog/`)

| اندپوینت | کاربرد در فرانت |
| --- | --- |
| `GET /api/v1/blog/stories/` | لیست دسته‌های استوری فعال به‌همراه `stories` |
| `GET /api/v1/blog/categories/` | لیست دسته‌بندی اصلی، `subcategories` و تعداد مقالات |
| `GET /api/v1/blog/articles/` | لیست صفحه‌بندی‌شده با پارامترهای `category`, `subcategory`, `search`, `is_popular`, `is_engaging`, `sort=popular|updated|newest`, `page`, `page_size` |
| `GET /api/v1/blog/articles/<slug>/` | جزئیات کامل مقاله شامل `body`, `author`, `tags`, `gallery`, `video`, `reading_suggestion`, `similar_articles`, `short_link` و `seo_meta` |
| `GET /api/v1/blog/articles/<slug>/seo/` | متادیتای اختصاصی سئوی مقاله (`BlogSEOMeta`) |
| `GET /api/v1/blog/seo/` | متادیتای صفحه اصلی مجله (`/blog` با `is_blog_home=True`) |
| `GET /api/v1/blog/sitemap/` | لیست سبک مقالات منتشرشده و قابل ایندکس برای `blog-sitemap.xml` و داشبورد `/seoadmins` |

## ۵. آدرس‌های ثبت در Google Search Console

- **سایت‌مپ مادر (پیشنهادی):** `https://safarnameh24.com/sitemap.xml`
- **سایت‌مپ اختصاصی مقالات:** `https://safarnameh24.com/blog-sitemap.xml`
