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
| `src/app/(landing)/blog/page.tsx` | صفحه اصلی مجله گردشگری (`dynamic = 'force-dynamic'`) با `generateMetadata()` داینامیک متصل به `GET /blog/seo/` (`revalidate = 0`)، اسکیمای JSON-LD شامل `Blog` و `BreadcrumbList` و پیش‌واکشی سمت سرور از طریق `prefetchBlogHome()` و `HydrationBoundary` تا تمام لینک‌های مقالات و تیترهای `H2` مستقیم در HTML اولیه سرور (SSR) رندر شوند. |
| `src/app/(landing)/blog/[slug]/page.tsx` | صفحه جزئیات مقاله (`dynamic = 'force-dynamic'`): دریافت اطلاعات مقاله و `seo_meta` از `GET /blog/articles/<slug>/` (`revalidate = 0`, تایم‌اوت `8000ms` و Fallback روی `/seo/`)، فراخوانی `notFound()` برای اسلاگ ناموجود (`404` + `noindex`)، تولید متادیتای کامل (`title`, `description`, `keywords`, `canonical`, `robots`, `OpenGraph article`, `Twitter Card`)، اسکیمای JSON-LD (`BlogPosting`/`Article`/`NewsArticle`/`HowTo`, `BreadcrumbList`, `FAQPage`) و بارگذاری ۲۰ فونت فارسی هماهنگ با TinyMCE. |
| `src/app/blog-sitemap.xml/route.ts` | سایت‌مپ پویا و بدون کش (`dynamic = 'force-dynamic'`, `revalidate = 0`, `Cache-Control: no-store, max-age=0, must-revalidate`)؛ تغذیه از `GET /blog/sitemap/` (با Fallback روی `GET /blog/articles/?page_size=100`)، حذف خودکار مقالات `no_index=true`، پشتیبانی `canonical_url`، `lastmod`، `changefreq`، `priority` و تگ‌های `<image:image>`. |
| `src/lib/blogPrefetch.ts` | ماژول پیش‌واکشی سمت سرور (`prefetchBlogHome` و `prefetchHomeMagazine`) برای رندر SSR لینک‌های `/blog/[slug]`، دسته‌بندی‌ها، استوری‌ها و تیترهای `<h2>` در صفحه `/blog` و صفحه اصلی (`/`). |
| `src/app/sitemap.xml/route.ts` | ثبت `blog-sitemap.xml` در `<sitemapindex>` مادر. |
| `src/app/robots.ts` | باز کردن خزش روی `/blog`, `/blog/` و `/blog-sitemap.xml`. |
| `src/components/landing/shared/header/TourismMagazineHeader.tsx` | اصلاح اندپوینت دسته‌بندی‌ها از `/config/tourism-categories/` به `/blog/categories/` و حذف آرایه فیک `DEFAULT_CATEGORIES`. |

## ۲. کامپوننت‌های UI ماژول (`src/components/landing/modules/tourism-magazine/`)

| کامپوننت | نقش و تغییرات اصلی |
| --- | --- |
| `MagazineView.tsx` | اتصال بخش استوری‌ها به `GET /blog/stories/`، مخفی‌سازی کامل نوار استوری در صورت خالی بودن پاسخ، پشتیبانی از استوری‌های فقط‌ـویدیویی (`media_type`, `video`, `video_url`, `poster`, `media_url`, `duration_seconds`, `order`)، ارسال `backendId` برای شمارش بازدید و ساخت لینک کارت هتل (`/hotel/[city]/[hotel]`). |
| `StoryModal.tsx` | نمایش عمودی اسلایدهای عکس/ویدیو با کنترل صدا و توقف، دکمه «مشاهده هتل» و کارت هتل مطابق طرح (نام، ستاره‌ها، شروع قیمت قرمز با شرط نمایش «شروع قیمت از :» فقط در صورت وجود قیمت واقعی) و ثبت یک‌باره بازدید هر اسلاید در هر نشست (`sessionStorage`) از طریق `POST /blog/stories/<id>/view/`. |
| `BlogHeroBanner.tsx` | حذف شمارنده فیک دسته‌ها؛ تب‌ها فقط شامل «همه مطالب» و دسته‌های واقعی `apiCategories` هستند. |
| `PopularArticlesSection.tsx` | حذف Fallback فیک، هم‌راستاسازی مرتب‌سازی پربازدیدها با `sort=popular`، تبدیل صحیح تاریخ‌های میلادی به شمسی با `jalali-moment`، مخفی‌سازی در صورت خالی بودن و تطبیق ستون‌ها برای ۱ تا ۳ مقاله. |
| `InterestingBlogsSection.tsx` | حذف Fallback دیتای فیک، مخفی‌سازی در صورت خالی بودن، نمایش همیشگی «مشاهده بیشتر» و نمایش دکمه‌های قبلی/بعدی و autoplay فقط زمانی که تعداد مقالات بیشتر از ۴ عدد باشد. |
| `BlogArticlesGridSection.tsx` | آرشیو صفحه‌بندی‌شده فقط از پاسخ واقعی API بدون داده پیش‌فرض. |
| `src/components/landing/modules/home/HomeTourismMagazine.tsx` | بخش «مجله گردشگری» در صفحه اصلی (`/`) بالای `<HomeSeoGuide />` با پیش‌واکشی SSR (`prefetchHomeMagazine`) و بدون دیتای فیک: اسلایدر سمت راست شامل ۶ مقاله محبوب، شبکه ۲×۲ سمت چپ شامل جدیدترین مقالات (در صورت وجود ≤ ۴ مقاله همیشه دو‌به‌دو کنار هم؛ در صورت > ۴ مقاله به‌صورت Swiper با دکمه‌های قبلی/بعدی) و دکمه همیشگی «مشاهده همه». |
| `BlogArticleDetailHero.tsx` | حذف نام نویسنده/بازدید/خلاصه/لینک کوتاه فیک؛ نمایش `short_link` واقعی بک‌اند، تاریخ و ساعت دقیق فارسی، آیکون علاقه‌مندی مشابه صفحه هتل (`FavoriteIcon`)، ترتیب RTL نوار اکشن (بازدید → واتساپ → تلگرام → لایک)، سایز تیتر ریسپانسیو موبایل و ارتفاع بهینه تصویر شاخص با خط جداکننده پایین. |
| `BlogArticleDetailContent.tsx` | پاک‌سازی کامل متن TinyMCE با `DOMPurify` (حذف بلاک‌های خالی/کامنت، پاک‌سازی HTML Entityها در TOC، تبدیل `<h1>` داخل بدنه به `<h2>` برای حفظ تک‌ـH1)، جداول ریسپانسیو تمام‌عرض با اسکرول باریک، کارت نقل‌قول/نکته مدرن، حفظ سایز فونت TinyMCE در دسکتاپ و کاهش یک پله‌ای در موبایل، گالری تصویر در میان متن با `autoHeight` و کیفیت اصلی بدون برش و پنجره لغزنده حداکثر ۷ نقطه صفحه‌بندی (با نقطه فعال مشکی توپر حتی برای بیش از ۷ عکس)، قرارگیری قطعی «پیشنهاد خواندنی» بدون Hydration mismatch، دکمه‌های قبلی/بعدی مقالات مشابه فقط وقتی تعداد > ۴ باشد، و حذف کامل دیتای فیک. |
| `ArticleFavoriteButton.tsx` | دکمه افزودن/حذف مقاله به لیست علاقه‌مندی‌های داشبورد با همان آیکون `FavoriteIcon` صفحه داخلی هتل. |
| `blogArticlesData.ts` | توابع کمکی فرمت تاریخ جلالی/فارسی، تبدیل اعداد به فارسی و `normalizeBlogImageUrl` (پشتیبانی از `cps.zarvantrip.com` و `cps.zarvantrip.com` و ارتقای خودکار `http` به `https` برای جلوگیری از خطای mixed-content روی عکس و ویدیو). |

## ۳. سیستم فونت‌های فارسی، اسلاگ، لینک کوتاه و تاریخ شمسی

- **فونت‌های TinyMCE:** در `src/app/(landing)/blog/[slug]/page.tsx` بیست فونت ایرانی/فارسی معتبر به‌صورت `<link rel="stylesheet" precedence="default" ... />` بارگذاری می‌شوند تا دقیقاً با `font_family_formats` در `TINYMCE_DEFAULT_CONFIG` جنگو مطابقت داشته باشند (پیش‌فرض کل سایت همچنان **`IRANSansX`** محلی است):
  - **محلی:** `IRANSansX`
  - **فونت‌های کلاسیک ایرانی (jsDelivr):** `Shabnam`, `Sahel`, `Samim`, `Parastoo`, `Tanha`
  - **Google Fonts فارسی/عربی:** `Vazirmatn`, `Lalezar`, `Gulzar`, `Markazi Text`, `Noto Sans Arabic`, `Noto Naskh Arabic`, `IBM Plex Sans Arabic`, `El Messiri`, `Baloo Bhaijaan 2`, `Amiri`, `Mirza`, `Scheherazade New`, `Readex Pro`, `Harmattan`
- **کدگشایی اسلاگ فارسی (`safeDecode`):** در `src/lib/seo.ts` به‌صورت تکراری (تا ۳ مرحله) انجام می‌شود تا اسلاگ‌های فارسی تک‌ـکدگذاری و دوبارـکدگذاری‌شده دچار ۴۰۴ نشوند.
- **ریدایرکت لینک کوتاه (`/?p=<id>`):** در `src/proxy.ts` هندل می‌شود تا ISR صفحه اصلی حفظ بماند و کاربر به `/blog/<slug>` هدایت شود.
- **کاهش فراخوانی تکراری مقاله:** در `src/app/(landing)/blog/[slug]/page.tsx` با `React.cache()` یک درخواست مشترک برای متادیتا و بدنه ارسال می‌شود تا `view_count` مقاله اشتباهاً دوبرابر نشود.
- **تاریخ شمسی پنل ادمین جنگو:** در `blog/forms.py` با `AdminjDateWidget` و `jDateField` از `django_jalali` پیاده‌سازی شده تا با `reservation.RoomDatePrice` هماهنگ باشد و خطای قالب `jalali_split_datetime.html` برطرف شود.

> در TinyMCE 6/7 باید `toolbar_mode: "wrap"` و `fontfamily fontsize blocks` در ابتدای `toolbar` قرار بگیرند تا انتخابگر فونت مستقیم در نوار ابزار اصلی دیده شود. برای رفع خطای `403` آپلود عکس نیز `tinymce_csrf.js` به‌صورت سراسری در `templates/admin/base_site.html` بارگذاری می‌شود.

## ۴. استوری ویدیویی/تصویری، اتصال به هتل و شمارش بازدید ادمین

- **مدل `Story` در جنگو (`blog/models.py`):**
  - فیلدهای جدید: `media_type` (`image` / `video`)، `image` (nullable برای استوری فقط‌ـویدیو)، `video` (آپلود)، `video_url` (لینک)، `poster` (کاور ویدیو)، `caption`، `hotel = ForeignKey('reservation.Hotel', ...)`، `duration_seconds` (۱ تا ۶۰، پیش‌فرض ۹)، `order`، `is_active` و `view_count` (فقط‌خواندنی در ادمین).
  - در `clean()`/`save()` اگر فقط ویدیو ثبت شود، `media_type` به‌صورت خودکار روی `video` تنظیم می‌شود.
- **پنل ادمین (`blog/admin.py`):**
  - `StoryInline` و `StoryAdmin` دارای `autocomplete_fields = ('hotel',)` (نیازمند `search_fields` در `HotelAdmin` اپ `reservation`)، پیش‌نمایش زنده `<img>`/`<video>` و نمایش `view_count` به‌صورت **`readonly_fields`**.
  - `StoryCategoryAdmin` مجموع بازدید کل استوری‌های هر دسته (`total_views`) را به‌صورت فقط‌خواندنی نمایش می‌دهد.
- **فرم و سریالایزر (`blog/forms.py` و `blog/serializers.py`):**
  - `StoryAdminForm` و `StoryCategoryAdminForm` روی `fields = '__all__'` هستند.
  - `StoryHotelSummarySerializer` اطلاعات `id`, `name`, `title`, `slug`, `stars`, `city`, `min_price` (از `reservation.models.RoomDatePrice`) و `main_image` را برمی‌گرداند.
  - فیلد `view_count` عمداً در `StorySerializer` عمومی قرار نمی‌گیرد و فقط برای ادمین قابل مشاهده است.
- **ویو و روت (`blog/views.py` و `blog/urls.py`):**
  - `StoryCategoryListView` با `Prefetch('stories', queryset=Story.objects.filter(is_active=True).select_related('hotel', 'hotel__city').order_by('order', 'created'))` و `pagination_class = None`.
  - `StoryViewIncrementView` روی `POST /api/v1/blog/stories/<int:pk>/view/` با `authentication_classes = []` و آپدیت اتمیک `F('view_count') + 1` (پاسخ `204 No Content`).
  - اجرای migration پس از اعمال کد روی سرور: `python3 manage.py makemigrations blog && python3 manage.py migrate`.

## ۵. قرارداد API بک‌اند جنگو (`blog/`)

| اندپوینت | کاربرد در فرانت |
| --- | --- |
| `GET /api/v1/blog/stories/` | لیست دسته‌های استوری فعال به‌همراه `stories` (عکس/ویدیو/پوستر/مدت نمایش و کارت `hotel`) |
| `POST /api/v1/blog/stories/<pk>/view/` | ثبت اتمیک بازدید استوری (یک‌بار در هر نشست از `StoryModal.tsx`، خروجی `204`) |
| `GET /api/v1/blog/categories/` | لیست دسته‌بندی اصلی، `subcategories` و تعداد مقالات |
| `GET /api/v1/blog/articles/` | لیست صفحه‌بندی‌شده با پارامترهای `category`, `subcategory`, `search`, `is_popular`, `is_engaging`, `sort=popular|updated|newest`, `page`, `page_size` |
| `GET /api/v1/blog/articles/<slug>/` | جزئیات کامل مقاله شامل `body`, `author`, `tags`, `gallery`, `video`, `reading_suggestion`, `similar_articles`, `short_link` و `seo_meta` (هر فراخوانی `view_count` را +۱ می‌کند) |
| `GET /api/v1/blog/articles/<slug>/seo/` | متادیتای اختصاصی سئوی مقاله (`BlogSEOMeta`) |
| `GET /api/v1/blog/seo/` | متادیتای صفحه اصلی مجله (`/blog` با `is_blog_home=True`) |
| `GET /api/v1/blog/sitemap/` | لیست سبک مقالات منتشرشده و قابل ایندکس برای `blog-sitemap.xml` و داشبورد `/seoadmins` |

## ۶. پایش سئوی وبلاگ در داشبورد `/seoadmins`

- کارت KPI اختصاصی **«سئو و محتوای وبلاگ»** در `SeoKpiCards.tsx` (تعداد مقالات دارای `BlogSEOMeta`، وضعیت سئوی `/blog` و شمارش استوری‌ها/هتل‌های متصل).
- نوار خلاصه ۴کارته در تب **«مقالات وبلاگ»** (`SeoCoverageTables.tsx`): سئوی `/blog`، پوشش متای مقالات، استوری‌های فعال (کل و ویدیویی) و استوری‌های متصل به هتل.
- چک‌لیست و گپ‌های زنده در `seoAuditEngine.ts`:
  - `gap-blog-ssr-prefetch-headings` و `blog-ssr-crawlability` (شمارش واقعی لینک‌های `/blog/[slug]`، تگ `H1` و تگ `H2` در HTML اولیه سرور `/` و `/blog`)
  - `gap-blog-og-brand-and-single-h1` (تصویر `zarvantrip-og.png`، تک‌ـH1 سراسری و گالری بدون افت کیفیت)
  - `gap-blog-sitemap-implemented` و `blog-sitemap-active` (`force-dynamic` و `no-store`)
  - `gap-blog-shortlink-slug-decode` و `blog-shortlink-slug-integrity`
  - `gap-blog-home-module-internal-linking`
  - `gap-blog-stories-media-hotel-links` و `blog-stories-hotel-links-and-views`

## ۷. به‌روزرسانی‌های اخیر سئوی وبلاگ و برندینگ (دی ۱۴۰۴ / دسامبر ۲۰۲۶)

- **رندر SSR واقعی در `/blog` و `/`:** اضافه شدن `src/lib/blogPrefetch.ts` (`prefetchBlogHome` و `prefetchHomeMagazine`) و `HydrationBoundary` باعث شد در اولین HTML ارسالی سرور، همه لینک‌های مقالات (`/blog/[slug]`) و تیترهای `<h2>` («محبوب ترین مقاله ها» و «بلاگ های جذاب») مستقیم برای گوگل رندر شوند.
- **انتشار آنی مقالات و حذف کش وبلاگ:** `dynamic = 'force-dynamic'` و `revalidate = 0` در `/blog`، `/blog/[slug]` و `/blog-sitemap.xml`، همراه با `staleTime: 0, refetchOnMount: 'always'` در کوئری‌های کلاینت وبلاگ و دور زدن cooldown خطا در `fetchBackendJson` برای `revalidate <= 0`.
- **تک‌ـH1 سراسری:** تبدیل `<h1>`/`<h2>` لوگوی هدر (`src/components/landing/shared/brand.tsx`) به `<span>` و تنزل `<h1>` داخل بدنه TinyMCE به `<h2>` تا هر صفحه دقیقاً یک `<h1>` داشته باشد.
- **تصویر پیش‌فرض OpenGraph اختصاصی زروان تریپ:** جایگزینی تصویر قدیمی در `DEFAULT_OG_IMAGE` (`src/lib/seo.ts`) با `public/image/logo/zarvantrip-og.png` (`۱۲۰۰×۶۳۰`).
- **بهبود گالری مقالات (`ArticleGalleryCarousel`):** استفاده از `autoHeight` و `<img>` اصلی بدون برش و افت کیفیت، و پنجره لغزنده حداکثر ۷ نقطه صفحه‌بندی تا در بیش از ۷ تصویر همیشه نقطه فعال به‌صورت مشکی توپر نمایش داده شود.

## ۸. آدرس‌های ثبت در Google Search Console و نکته سایت‌مپ جنگو

- **سایت‌مپ مادر (پیشنهادی):** `https://zarvantrip.com/sitemap.xml`
- **سایت‌مپ اختصاصی مقالات:** `https://zarvantrip.com/blog-sitemap.xml`
- **حذف فایل اضافی در جنگو:** فایل `blog/sitemaps.py` و مسیر `path('sitemap.xml', ...)` در `blog/urls.py` روی دامنه API (`noindex`) اضافی هستند و می‌توان آن‌ها را حذف کرد؛ اما اندپوینت `GET /api/v1/blog/sitemap/` (`BlogSitemapAPIView`)، منیجر `Article.indexable` و تمام ۷ فیلد بخش «ایندکس، اسکیما و سایت‌مپ» در `BlogSEOMeta` (`no_index`, `no_follow`, `schema_type`, `breadcrumb_title`, `faq_schema`, `sitemap_priority`, `sitemap_changefreq`) مستقیماً به Next.js و `/blog-sitemap.xml` متصل‌اند و باید حفظ شوند.
