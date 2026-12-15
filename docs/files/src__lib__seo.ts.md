---
title: تشریح بخش‌به‌بخش کد src/lib/seo.ts
summary: توضیح کامل کش حافظه سمت سرور، الگوریتم جمع‌آوری نامحدود هتل‌ها برای سایت‌مپ، جلوگیری از ساخت شهر جعلی و تولید XML.
---

# تشریح خط‌به‌خط فایل `src/lib/seo.ts`

این فایل موتور اصلی سئو و ارتباط امن سمت سرور Next.js با بک‌اند `https://cps.safarnameh24.com/api/v1` است.

## بخش ۱: ثوابت پایه و نرمال‌سازی آدرس‌ها

- `SITE_URL = 'https://safarnameh24.com'`، `SITE_NAME = 'سفرنامه ۲۴'` و `DEFAULT_OG_IMAGE` — مرجع واحد نام برند و دامنه برای تمام متادیتاها و سایت‌مپ‌ها.
- `getMetadataBaseUrl()` — از `process.env.APP_URL` در صورت معتبر بودن استفاده می‌کند و در غیر این صورت به `SITE_URL` برمی‌گردد.
- `getBackendApiBaseUrl()` — اگر `NEXT_PUBLIC_API_BASE_URL` روی `localhost`/`127.0.0.1` باشد یا تنظیم نشده باشد، برای درخواست‌های سئو از `https://cps.safarnameh24.com/api/v1` استفاده می‌کند تا SSR در سرور بدون خطا بماند.
- `toHttpsUrl()` — تمام لینک‌های تصاویر (`//...`, `/...`, `http://...`) را به URL کامل `https://` تبدیل می‌کند (برای OpenGraph، JSON-LD و `<image:loc>` در سایت‌مپ الزامی است).
- `safeDecode()` — دیکود امن پارامترهای URL بدون کرش روی کاراکترهای ناقص درصد.

## بخش ۲: دریافت داده سمت سرور با کش حافظه و Cooldown (`fetchBackendJson`)

- از دو Map استفاده می‌کند:
  1. `seoMemoryCache` — کش در حافظه با مدت اعتبار `revalidate` (مثلاً ۳۶۰۰ ثانیه) تا درخواست‌های تکراری سایت‌مپ یا شهرها فشار به بک‌اند وارد نکنند.
  2. `seoUrlCooldownUntil` — اگر اندپوینتی `404` داد (۶۰ ثانیه) یا Timeout خورد (۱۵ ثانیه)، در ریکوئست‌های بعدی فوراً از کش قدیمی یا `null` برمی‌گردد تا سرعت رندر صفحه به تاخیر نیفتد.
- از `AbortSignal.timeout(timeoutMs)` برای جلوگیری از آویزان ماندن رندر SSR استفاده شده است.

## بخش ۳: جمع‌آوری تمام هتل‌ها برای سایت‌مپ (`fetchAllHotelsForSitemap`)

- با `React.cache` رپ شده و کش ۶ ساعته (`21600` ثانیه) دارد.
- **مکانیزم دو لایه (برای پشتیبانی از بیش از ۱۸۸ هتل و هر تعداد هتل آینده):**
  1. **لایه اول (`PERSIAN_QUERY_KEYS`):** جستجوی موازی با ۲۱ حرف الفبای فارسی در دسته‌های ۷تایی روی `/hotel/hotels/search/hotel-city/` تا سریع‌ترین لیست هتل‌ها و شهرشان جمع شود.
  2. **لایه دوم (`best-filter` Pagination):** واکشی صفحه به صفحه از `/hotel/hotels/best-filter/?page=1..100` (تا سقف **۱۰۰ صفحه**، در دسته‌های ۵تایی هم‌زمان) تا علاوه بر آدرس اسلاگ‌ها، فیلد تصویر `main_image` برای تگ `<image:image>` سایت‌مپ هم دریافت شود.
- تمام نتایج داخل Map با کلید `${city.slug}/${slug}` یکتا می‌شوند و اگر موردی تصویر داشت، اولویت جایگزینی دارد.

## بخش ۴: شهرهای سئو و جلوگیری از ساخت شهر جعلی (`fetchAllCitiesForSeo` و `resolveCitySeoData`)

- `fetchHomepageCities()` و `fetchAllCitiesForSeo()`: ترکیب شهرهای `POPULAR_IRANIAN_CITIES` با خروجی بک‌اند (`/hotel/cities/homepage/` و `search/hotel-city`) تا لیست کامل شهرها با تصویر و تعداد هتل بسازد.
- `resolveCitySeoData(citySlugOrName)`:
  1. ورودی را با `normalizeCityInput` تمیز می‌کند (حذف نیم‌فاصله و فاصله اضافه).
  2. در لیست شهرهای کل سایت و لیست محبوب جستجو می‌کند.
  3. اگر پیدا نشد، از `/hotel/hotels/best-filter/?city=...` و `/hotel/cities/{slug}/seo/` استعلام می‌گیرد.
  4. **قاعده مهم:** اگر هیچ شهر واقعی در بک‌اند تایید نشد، `null` برمی‌گرداند و **هرگز از روی یک اسلاگ انگلیسی نامشخص شهر جعلی نمی‌سازد** (بنابراین `/hotel/espinas-palace` وارد مسیر تشخیص هتل و ریدایرکت ۳۰۸ می‌شود).

## بخش ۵: هتل‌های شهر، داده‌های سئوی بک‌اند و اطلاعات سراسری

- `fetchHotelIntroductionBySlug(slug)` — بررسی وجود یک هتل با اسلاگ تک‌بخشی برای تشخیص ریدایرکت ۳۰۸.
- `fetchCityHotelsForSeo(cityName, citySlug)` — ترکیب `best-filter` شهر، کش گرم سایت‌مپ و جستجوی نام شهر، مرتب‌شده بر اساس تعداد ستاره.
- `fetchCitySeoFromBackend(slug)` — دریافت پیکربندی سئوی قابل مدیریت از پنل بک‌اند (`/hotel/cities/{slug}/seo/`) با تایپ دقیق `BackendCitySeoResponse` (شامل `title_tag`, `description`, `keywords`, `canonical_url`, `og_image`, `no_index`, `intro_title`, `highlights`, `tags`, `featured_hotels`, `faqs`, `quick_cities`).
- `fetchSiteGlobalSeoData()` — در محیط `development` مقادیر ثابت امن برمی‌گرداند و در پروداکشن از `/config/main/`، `/config/contact-info/` و `/config/social-media/` می‌خواند.

## بخش ۶: تولید XML استاندارد (`buildSitemapIndexXml` و `buildUrlSetXml`)

- تمام مقادیر متنی و URLها قبل از درج در XML با `escapeXml()` ایمن می‌شوند تا کاراکترهای `&`, `<`, `>` ساختار XML سایت‌مپ را خراب نکنند.
- `buildUrlSetXml` با فضای نام `xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"` تگ‌های `<image:image>` را برای سئو تصاویر تولید می‌کند.
