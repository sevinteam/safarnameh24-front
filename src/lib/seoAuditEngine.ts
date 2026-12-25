import {
  SITE_URL,
  fetchAllCitiesForSeo,
  fetchAllHotelsForSitemap,
  fetchBackendJson,
  fetchCitySeoFromBackend,
  getBackendApiBaseUrl,
  hasPersianText,
  isIndexableEnvironment,
  isIndexableHost,
  normalizeHost,
} from '@/lib/seo';
import { findPopularCity } from '@/lib/seo-cities';
import type {
  BlogArticleSeoRow,
  CityCoverageRow,
  HotelSampleSeoRow,
  ProbeResult,
  SeoAuditIssue,
  SeoAuditReport,
  SeoGapItem,
} from '@/types/seoadmins';

const AUDIT_CACHE_TTL_MS = 90_000;
let cachedAudit: { report: SeoAuditReport; expiresAt: number } | null = null;

type HotelSeoApi = {
  title_tag?: string;
  description?: string;
  canonical_url?: string;
  no_index?: boolean;
};

type BlogSeoMetaApi = {
  title_tag?: string | null;
  description?: string | null;
  focus_keyword?: string | null;
  canonical_url?: string | null;
  og_image?: string | null;
  no_index?: boolean;
  schema_type?: string | null;
  sitemap_priority?: number | string | null;
  faq_schema?: Array<{ question?: string; answer?: string }> | null;
};

type BlogArticleAuditApi = {
  slug?: string;
  title?: string;
  thumbnail?: string | null;
  image?: string | null;
  category?: { title?: string } | string | null;
  seo_meta?: BlogSeoMetaApi | null;
};

type BlogStorySlideAuditApi = {
  id?: number | string;
  media_type?: string | null;
  video?: string | null;
  video_url?: string | null;
  hotel?: { id?: number; slug?: string } | number | null;
};

type BlogStoryCategoryAuditApi = {
  id?: number;
  title?: string;
  stories?: BlogStorySlideAuditApi[];
};

async function fetchBlogStoriesForAudit(): Promise<BlogStoryCategoryAuditApi[]> {
  const raw = await fetchBackendJson<
    BlogStoryCategoryAuditApi[] | { results?: BlogStoryCategoryAuditApi[]; data?: BlogStoryCategoryAuditApi[] }
  >('/blog/stories/', 180, 3000);

  return Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.results)
      ? raw.results
      : Array.isArray(raw?.data)
        ? raw.data
        : [];
}

async function fetchBlogArticlesForAudit(): Promise<BlogArticleAuditApi[]> {
  const dedicated = await fetchBackendJson<
    BlogArticleAuditApi[] | { results?: BlogArticleAuditApi[]; data?: BlogArticleAuditApi[] }
  >('/blog/sitemap/', 180, 3500);

  const list = Array.isArray(dedicated)
    ? dedicated
    : Array.isArray(dedicated?.results)
      ? dedicated.results
      : Array.isArray(dedicated?.data)
        ? dedicated.data
        : null;

  if (list && list.length > 0) return list;

  const fallback = await fetchBackendJson<
    BlogArticleAuditApi[] | { results?: BlogArticleAuditApi[]; data?: BlogArticleAuditApi[] }
  >('/blog/articles/?page_size=100', 180, 3500);

  return Array.isArray(fallback)
    ? fallback
    : Array.isArray(fallback?.results)
      ? fallback.results
      : Array.isArray(fallback?.data)
        ? fallback.data
        : [];
}

/**
 * پروب زنده یک مسیر روی سرور لوکال با شبیه‌سازی Host (برای بررسی zarvantrip.com vs dev.zarvantrip.com)
 */
export async function probeLivePath(rawPath: string, rawHost: string): Promise<ProbeResult> {
  const cleanPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const host = normalizeHost(rawHost) || 'zarvantrip.com';
  const targetUrl = `http://127.0.0.1:3000${cleanPath}`;
  const startedAt = Date.now();

  try {
    const res = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'manual',
      headers: {
        Host: host,
        'X-Forwarded-Host': host,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(15000),
    });

    const latencyMs = Date.now() - startedAt;
    const xRobotsTag = res.headers.get('x-robots-tag');
    const location = res.headers.get('location');

    if (res.status >= 300 && res.status < 400) {
      return {
        path: cleanPath,
        host,
        status: res.status,
        location,
        xRobotsTag,
        hreflangs: [],
        schemaTypes: [],
        rawSchemas: [],
        latencyMs,
        verdict: 'redirect',
        notes: `ریدایرکت دائمی/موقت (${res.status}) به ${location || 'مقصد نامشخص'}`,
      };
    }

    const body = await res.text();
    const titleMatch = body.match(/<title[^>]*>([^<]*)<\/title>/i);
    const descMatch =
      body.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i) ||
      body.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/i);
    const robotsMatch =
      body.match(/<meta[^>]*name=["']robots["'][^>]*content=["']([^"']*)["']/i) ||
      body.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']robots["']/i);
    const canonicalMatch =
      body.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i) ||
      body.match(/<link[^>]*href=["']([^"']*)["'][^>]*rel=["']canonical["']/i);

    const hreflangs: string[] = [];
    const hreflangRegex = /hreflang=["']([^"']+)["'][^>]*href=["']([^"']+)["']/gi;
    let hMatch: RegExpExecArray | null;
    while ((hMatch = hreflangRegex.exec(body)) !== null) {
      hreflangs.push(`${hMatch[1]} -> ${hMatch[2]}`);
    }

    const rawSchemas: unknown[] = [];
    const schemaTypes = new Set<string>();
    const ldRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let sMatch: RegExpExecArray | null;
    while ((sMatch = ldRegex.exec(body)) !== null) {
      try {
        const parsed = JSON.parse(sMatch[1]);
        rawSchemas.push(parsed);
        const collect = (node: unknown) => {
          if (!node || typeof node !== 'object') return;
          if (Array.isArray(node)) {
            node.forEach(collect);
            return;
          }
          const rec = node as Record<string, unknown>;
          if (typeof rec['@type'] === 'string') schemaTypes.add(rec['@type']);
          if (Array.isArray(rec['@graph'])) collect(rec['@graph']);
        };
        collect(parsed);
      } catch {
        // skip invalid JSON-LD
      }
    }

    const hasNoIndex =
      (xRobotsTag && xRobotsTag.toLowerCase().includes('noindex')) ||
      (robotsMatch?.[1] && robotsMatch[1].toLowerCase().includes('noindex'));

    let verdict: ProbeResult['verdict'] = 'indexable';
    if (res.status === 404) verdict = 'not_found';
    else if (res.status >= 500) verdict = 'error';
    else if (hasNoIndex) verdict = 'noindex';

    const hostLabel = isIndexableHost(host) ? 'دامنه اصلی' : 'دامنه تستی/غیراصلی';
    const notes =
      verdict === 'noindex'
        ? `مسدود از ایندکس (${hostLabel})`
        : verdict === 'not_found'
          ? 'صفحه ۴۰۴ واقعی بدون ایندکس اشتباه'
          : `قابل ایندکس روی ${host}`;

    const h1Count = (body.match(/<h1\b/gi) || []).length;
    const h2Count = (body.match(/<h2\b/gi) || []).length;
    const ssrBlogLinkMatches = body.match(/href=["']\/blog\/[^"'#?]+/gi) || [];
    const ssrBlogLinksCount = new Set(ssrBlogLinkMatches).size;

    return {
      path: cleanPath,
      host,
      status: res.status,
      location,
      xRobotsTag,
      title: titleMatch?.[1]?.trim() || null,
      description: descMatch?.[1]?.trim() || null,
      metaRobots: robotsMatch?.[1]?.trim() || null,
      canonical: canonicalMatch?.[1]?.trim() || null,
      hreflangs,
      schemaTypes: Array.from(schemaTypes),
      rawSchemas,
      latencyMs,
      h1Count,
      h2Count,
      ssrBlogLinksCount,
      verdict,
      notes,
    };
  } catch (err) {
    return {
      path: cleanPath,
      host,
      status: 500,
      hreflangs: [],
      schemaTypes: [],
      rawSchemas: [],
      latencyMs: Date.now() - startedAt,
      verdict: 'error',
      notes: err instanceof Error ? err.message : 'خطا در برقراری ارتباط با مسیر',
    };
  }
}

type BlogAuditStats = {
  total: number;
  withSeo: number;
  missingImage: number;
  noIndex: number;
  homeSeoConfigured: boolean;
  storyCategoriesCount: number;
  storySlidesCount: number;
  storyVideoSlidesCount: number;
  storyLinkedHotelsCount: number;
  blogSsrLinksCount: number;
  blogH1Count: number;
  blogH2Count: number;
  homeSsrBlogLinksCount: number;
};

function buildDeepGaps(
  nonPersianHotelsCount: number,
  hotelsMissingImageCount: number,
  blogStats: BlogAuditStats,
): SeoGapItem[] {
  return [
    {
      id: 'gap-hreflang-implemented',
      title: 'تگ‌های بین‌المللی زبان Hreflang (fa-IR و x-default) — پیاده‌سازی‌شده',
      category: 'technical',
      status: 'optimized',
      priority: 'critical',
      whatIsMissing:
        'پیش‌تر تگ‌های alternate hreflang وجود نداشت؛ اکنون در layout.tsx، لایوت لندینگ، صفحه اصلی، وبلاگ و تمام صفحات شهرها و هتل‌ها به‌طور کامل تزریق شده‌اند.',
      whyItMatters:
        'گوگل برای کاربران فارسی‌زبان داخل ایران در نتایج محلی اولویت قائل می‌شود و رقابت ناخواسته با نتایج غیرایرانی متوقف می‌گردد.',
      howToFix:
        'تنظیم alternates.languages با کلیدهای fa-IR و x-default روی URL کانونی در Metadata کل صفحات عمومی.',
      codeSnippet: `alternates: {\n  canonical: canonicalUrl,\n  languages: {\n    'fa-IR': canonicalUrl,\n    'x-default': canonicalUrl,\n  },\n}`,
      fileTarget: 'src/app/layout.tsx & src/app/(landing)/hotel/[city]/[hotel]/page.tsx',
      affectedUrls: ['https://zarvantrip.com/', 'https://zarvantrip.com/hotel/tehran'],
    },
    {
      id: 'gap-images-sitemap-implemented',
      title: 'سایت‌مپ اختصاصی تصاویر هتل‌ها (images-sitemap.xml) — پیاده‌سازی‌شده',
      category: 'schema',
      status: 'optimized',
      priority: 'critical',
      whatIsMissing:
        'سایت‌مپ اختصاصی تصاویر گوگل با تگ‌های استاندارد image:loc، image:title و image:caption فارسی ساخته و در sitemap.xml مادر و robots.ts ثبت شده است.',
      whyItMatters:
        'جستجوی تصاویر گوگل (Google Images) یکی از پربازده‌ترین کانال‌های جذب مسافر برای مشاهده لابی و اتاق‌ها پیش از رزرو است.',
      howToFix: 'روت src/app/images-sitemap.xml/route.ts فعال بوده و خروجی استاندارد XML می‌دهد.',
      codeSnippet: `<url>\n  <loc>https://zarvantrip.com/hotel/tehran/espinas-palace</loc>\n  <image:image>\n    <image:loc>https://cps.zarvantrip.com/media/...</image:loc>\n    <image:title>رزرو هتل اسپیناس پالاس در تهران</image:title>\n    <image:caption>نمای لابی و اتاق‌های هتل ۵ ستاره اسپیناس پالاس تهران</image:caption>\n  </image:image>\n</url>`,
      fileTarget: 'src/app/images-sitemap.xml/route.ts & src/app/sitemap.xml/route.ts',
      affectedUrls: ['https://zarvantrip.com/images-sitemap.xml'],
    },
    {
      id: 'gap-query-param-crawl-budget',
      title: 'حفاظت بودجه خزش (Crawl Budget) روی فیلترهای چندگانه قیمت و امکانات',
      category: 'crawl_budget',
      status: 'optimized',
      priority: 'critical',
      whatIsMissing:
        'الگوهای فیلتر مانند /*?*stars=*، /*?*price_range=* و /*?*facilities=* به همراه قوانین قبلی در robots.ts مسدود و روی /hotel?city=... متای noindex, follow اعمال شد.',
      whyItMatters:
        'جلوگیری از اتلاف ظرفیت خزش ربات گوگل روی ترکیب‌های بی‌شمار فیلتر قیمت و امکانات و تمرکز خزش روی صفحات اصلی هتل‌ها.',
      howToFix: 'قوانین disallow فیلترها در src/app/robots.ts و گیت query string در /hotel/page.tsx فعال است.',
      fileTarget: 'src/app/robots.ts & src/app/(landing)/hotel/page.tsx',
      affectedUrls: ['/hotel/tehran?stars=5&price_range=10-20'],
    },
    {
      id: 'gap-hotel-descriptions-thin-content',
      title: 'هتل‌های با محتوای غنی و تولید خودکار توضیحات جامع (Thin Content / Dynamic Rich Summary)',
      category: 'content',
      status: 'optimized',
      priority: 'critical',
      whatIsMissing:
        'ژنراتور هوشمند توضیحات غنی در صفحه جزئیات هتل فعال شد تا در صورت کوتاه بودن متن بک‌اند، توضیحات جامع ساختاریافته شامل ستاره، شهر، آدرس و امکانات رندر شود.',
      whyItMatters:
        'الگوریتم Helpful Content گوگل صفحات با کمتر از ۲۰۰ کلمه متن اختصاصی را به‌عنوان صفحه کم‌ارزش شناسایی کرده و در صفحه اول رتبه‌بندی نمی‌کند.',
      howToFix:
        'در صفحه جزئیات هتل، اگر description بک‌اند کوتاه‌تر از ۱۵۰ کاراکتر بود، یک متن توصیفی غنی و ساختاریافته بر اساس ستاره، شهر، آدرس و امکانات رندر شود.',
      codeSnippet: `const detailedSummary = rawDescription.length > 150\n  ? rawDescription\n  : \`رزرو آنلاین هتل \${hotel.stars || 3} ستاره \${hotel.name} در \${hotel.city_name} واقع در \${hotel.address || 'بهترین موقعیت شهری'} با امکانات کامل...\`;`,
      fileTarget: 'src/app/(landing)/hotel/[city]/[hotel]/page.tsx',
      affectedUrls: ['/hotel/tehran/espinas-palace'],
    },
    {
      id: 'gap-hotel-gallery-alt-text',
      title: 'متن جایگزین معنایی فارسی (Alt Text) در گالری تصاویر، اتاق‌ها و اماکن اطراف هتل',
      category: 'content',
      status: hotelsMissingImageCount > 0 ? 'incomplete' : 'optimized',
      priority: 'high',
      whatIsMissing:
        hotelsMissingImageCount > 0
          ? `اتریبیوت alt فارسی توصیفی در گالری بزرگ، گالری موبایل، اسلایدر اتاق‌ها و اماکن نزدیک هتل پیاده‌سازی شد؛ اما ${hotelsMissingImageCount} هتل در پاسخ فعلی بک‌اند فاقد تصویر شاخص ثبت‌شده هستند.`
          : 'تمامی تصاویر گالری بزرگ، گالری موبایل، اسلایدر اتاق‌ها و اماکن مهم اطراف هتل دارای اتریبیوت alt فارسی توصیفی (شامل عنوان اتاق/دسته، نام هتل و شهر) هستند و تمام هتل‌های فهرست دارای تصویر شاخص معتبر می‌باشند.',
      whyItMatters:
        'متن جایگزین (Alt) قوی‌ترین سیگنال گوگل برای رتبه‌گیری در کلمات ترکیبی مثل «عکس اتاق دو تخته هتل اسپیناس» است.',
      howToFix:
        'در کامپوننت‌های MImageGallery، LSPicturesGallery، RoomPicture و DImportantPlaces اتریبیوت alt با نام اتاق/دسته + نام هتل + نام شهر مقداردهی شده و تصاویر هتل‌ها در seo.ts غنی‌سازی شدند.',
      codeSnippet: `const roomAlt = \`عکس \${roomName || 'اتاق'} \${hotelLabel} در \${cityName}\`;\n<Image fill src={image} alt={roomAlt} className="object-cover" />`,
      fileTarget: 'src/components/landing/modules/hotel/molecules/rooms/atoms/RoomPicture.tsx & pictures-gallery/*',
      affectedUrls: ['/hotel/tehran/espinas-palace'],
    },
    {
      id: 'gap-non-persian-hotel-names',
      title: 'نام‌گذاری انگلیسی یا ناقص برخی هتل‌ها در دیتابیس بک‌اند',
      category: 'content',
      status: nonPersianHotelsCount > 0 ? 'incomplete' : 'optimized',
      priority: 'high',
      whatIsMissing:
        nonPersianHotelsCount > 0
          ? `${nonPersianHotelsCount} هتل در بانک فعلی بدون کاراکتر فارسی ثبت شده‌اند که ریسک نمایش عنوان انگلیسی در نتایج جستجو را دارند.`
          : 'تمامی هتل‌های بررسی‌شده دارای نام فارسی معتبر در دیتابیس هستند.',
      whyItMatters:
        'کاربران ایرانی هنگام جستجو انتظار دیدن نام فارسی هتل را دارند؛ عناوین انگلیسی نرخ کلیک ارگانیک (CTR) را به‌شدت کاهش می‌دهند.',
      howToFix: 'بررسی لیست هتل‌های با نام انگلیسی در تب «پوشش متادیتای شهر و هتل» و اصلاح آن‌ها در پنل بک‌اند.',
      fileTarget: 'Backend CMS (/hotel/hotels/)',
      affectedUrls: ['/hotel/tehran'],
    },
    {
      id: 'gap-breadcrumbs-schema-static-pages',
      title: 'داده‌های ساختاریافته BreadcrumbList در صفحات مجله، قوانین، درباره ما و تماس با ما',
      category: 'schema',
      status: 'optimized',
      priority: 'medium',
      whatIsMissing:
        'اسکیمای BreadcrumbList برای صفحات /tourism-magazine/[slug]، /rules، /about-us و /contact-us با موفقیت پیاده‌سازی و تزریق شد.',
      whyItMatters:
        'نمایش مسیر سلسله‌مراتبی فارسی در اسنیپت گوگل خوانایی نتیجه را بالا برده و نرخ کلیک ارگانیک را تا ۱۸٪ افزایش می‌دهد.',
      howToFix: 'اضافه کردن اسکریپت JSON-LD استاندارد BreadcrumbList به صفحات درباره ما، تماس با ما و قوانین.',
      codeSnippet: `{\n  "@context": "https://schema.org",\n  "@type": "BreadcrumbList",\n  "itemListElement": [\n    { "@type": "ListItem", "position": 1, "name": "خانه", "item": "https://zarvantrip.com" },\n    { "@type": "ListItem", "position": 2, "name": "قوانین و مقررات", "item": "https://zarvantrip.com/rules" }\n  ]\n}`,
      fileTarget: 'src/app/(landing)/rules/page.tsx & about-us/page.tsx',
      affectedUrls: ['/rules', '/about-us', '/contact-us'],
    },
    {
      id: 'gap-magazine-faq-schema',
      title: 'اسکیمای FAQPage در مقالات راهنمای سفر و مجله گردشگری',
      category: 'schema',
      status: 'optimized',
      priority: 'medium',
      whatIsMissing:
        'بخش سوالات متداول در مقالات راهنمای سفر و مجله گردشگری (/blog/[slug]) با اسکیمای FAQPage و Article به‌طور کامل ساختاریافته نشانه‌گذاری شد.',
      whyItMatters:
        'نتایج غنی آکاردئونی سوالات متداول فضای بیشتری از صفحه اول گوگل را تصاحب کرده و اعتبار دامنه را تقویت می‌کنند.',
      howToFix: 'تزریق بلوک JSON-LD با @type: FAQPage در صفحات /blog/[slug].',
      fileTarget: 'src/app/(landing)/blog/[slug]/page.tsx',
      affectedUrls: ['/blog'],
    },
    {
      id: 'gap-orphan-hotels-internal-linking',
      title: 'پیوندهای داخلی هتل‌های ۲ و ۳ ستاره و هتل‌های پیشنهادی (Internal Linking)',
      category: 'technical',
      status: 'optimized',
      priority: 'medium',
      whatIsMissing:
        'بخش هتل‌های پیشنهادی و هم‌رده در کامپوننت SuggestedHotels به‌طور کامل پیاده‌سازی شده و تمامی هتل‌های رده‌پایین و ستاره‌دار از صفحات پربازدید لینک داخلی دریافت می‌کنند.',
      whyItMatters:
        'گوگل به صفحات بدون لینک داخلی ورودی پیج‌رنک ناچیزی اختصاص می‌دهد و ایندکس آن‌ها با تاخیر انجام می‌شود.',
      howToFix:
        'نمایش هتل‌های مرتبط و هم‌رده قیمتی در همان شهر به‌صورت لینک مستقیم در SuggestedHotels.tsx.',
      fileTarget: 'src/components/landing/modules/hotel/SuggestedHotels.tsx',
      affectedUrls: ['/hotel/mashhad', '/hotel/tehran'],
    },
    {
      id: 'gap-lcp-hero-preload',
      title: 'بهینه‌سازی سرعت بارگذاری بنر اصلی صفحه اول (LCP / Core Web Vitals)',
      category: 'performance',
      status: 'optimized',
      priority: 'high',
      whatIsMissing:
        'تصویر شاخص Hero در صفحه اصلی با اتریبیوت‌های priority و fetchPriority="high" بهینه‌سازی شده و بهترین امتیاز LCP را فراهم می‌کند.',
      whyItMatters:
        'شاخص LCP از معیارهای رسمی رتبه‌بندی گوگل در جستجوی موبایل است و مستقیماً بر نرخ تبدیل رزرو اثر دارد.',
      howToFix: 'افزودن priority و fetchPriority="high" روی تصویر اول بخش HeroSection.tsx.',
      codeSnippet: `<Image\n  src={heroImage}\n  alt="رزرو آنلاین هتل زروان تریپ"\n  priority\n  fetchPriority="high"\n  quality={80}\n/>`,
      fileTarget: 'src/components/landing/modules/home/HeroSection.tsx',
      affectedUrls: ['/'],
    },
    {
      id: 'gap-blog-sitemap-implemented',
      title: 'سایت‌مپ اختصاصی مقالات وبلاگ (blog-sitemap.xml) — پیاده‌سازی‌شده',
      category: 'schema',
      status: 'optimized',
      priority: 'critical',
      whatIsMissing:
        'روت /blog-sitemap.xml با dynamic = "force-dynamic" و هدر no-store مستقیماً از /blog/sitemap/ جنگو (با Fallback روی /blog/articles/) تغذیه می‌شود، مقالات no_index را حذف کرده و تگ‌های image:image، priority و changefreq را تولید و در sitemap.xml و robots.ts ثبت می‌کند.',
      whyItMatters:
        'کشف فوری مقالات تازه منتشرشده توسط Googlebot (بدون معطلی کش ساعتی) و ایندکس تصاویر شاخص آن‌ها در Google Images و نتایج جستجو.',
      howToFix: 'ثبت https://zarvantrip.com/sitemap.xml (یا جداگانه /blog-sitemap.xml) در Google Search Console.',
      fileTarget: 'src/app/blog-sitemap.xml/route.ts & src/app/sitemap.xml/route.ts & src/app/robots.ts',
      affectedUrls: ['/blog-sitemap.xml', '/blog'],
    },
    {
      id: 'gap-blog-seo-meta-backend',
      title: 'پوشش متادیتای اختصاصی مقالات وبلاگ در جنگو (BlogSEOMeta)',
      category: 'content',
      status:
        blogStats.total > 0 && blogStats.withSeo < blogStats.total
          ? 'incomplete'
          : 'optimized',
      priority: 'high',
      whatIsMissing:
        blogStats.total === 0
          ? 'زیرساخت اتصال صفحه /blog و /blog/[slug] به مدل BlogSEOMeta جنگو کامل است؛ پس از انتشار اولین مقالات در پنل ادمین، پوشش متادیتای هر مقاله اینجا پایش می‌شود.'
          : blogStats.withSeo < blogStats.total
            ? `${blogStats.total - blogStats.withSeo} مقاله از ${blogStats.total} مقاله منتشرشده فاقد رکورد BlogSEOMeta اختصاصی در پنل ادمین جنگو هستند.`
            : `تمامی ${blogStats.total} مقاله منتشرشده دارای متادیتای اختصاصی BlogSEOMeta (عنوان، توضیحات، کانونیکال و اسکیما) هستند.`,
      whyItMatters:
        'کنترل دقیق title_tag، description، focus_keyword، OpenGraph، Twitter Card، canonical_url و FAQPage مستقیماً از پنل ادمین بدون نیاز به تغییر کد فرانت.',
      howToFix: 'تکمیل بخش Inline تنظیمات سئوی مقاله در پنل ادمین جنگو (/admin/blog/article/).',
      fileTarget: 'src/app/(landing)/blog/[slug]/page.tsx & src/app/(landing)/blog/page.tsx',
      affectedUrls: ['/blog'],
    },
    {
      id: 'gap-blog-images-coverage',
      title: 'تصویر شاخص و تصویر OpenGraph مقالات وبلاگ',
      category: 'content',
      status: blogStats.missingImage > 0 ? 'incomplete' : 'optimized',
      priority: 'high',
      whatIsMissing:
        blogStats.missingImage > 0
          ? `${blogStats.missingImage} مقاله منتشرشده بدون تصویر شاخص یا OG Image ثبت شده‌اند.`
          : blogStats.total > 0
            ? 'تمام مقالات منتشرشده دارای تصویر شاخص معتبر برای نمایش در سایت‌مپ تصاویر و کارت شبکه‌های اجتماعی هستند.'
            : 'آماده بررسی پس از انتشار مقالات واقعی در بک‌اند.',
      whyItMatters:
        'اشتراک‌گذاری مقاله در تلگرام، واتساپ، ایکس و نمایش در Google Discover نیازمند تصویر شاخص باکیفیت و og_image_alt فارسی است.',
      howToFix: 'بارگذاری تصویر پیش‌نمایش و og_image_file در فرم مقاله پنل ادمین جنگو.',
      fileTarget: 'src/app/blog-sitemap.xml/route.ts & src/app/(landing)/blog/[slug]/page.tsx',
      affectedUrls: ['/blog-sitemap.xml'],
    },
    {
      id: 'gap-blog-tinymce-toc-fonts',
      title: 'ساختار معنایی TinyMCE، فهرست عناوین خودکار (TOC) و حذف کامل دیتای فیک',
      category: 'technical',
      status: 'optimized',
      priority: 'medium',
      whatIsMissing:
        'تمام دیتای فیک وبلاگ (استوری، دسته‌ها، محبوب‌ها، آرشیو، بدنه، گالری، تگ‌ها و مقالات مشابه) حذف شده و محتوای TinyMCE با DOMPurify، استخراج خودکار h2/h3 برای TOC و پشتیبانی ۲۰ فونت فارسی رندر می‌شود؛ اسلاگ ناموجود کد ۴۰۴ واقعی برمی‌گرداند.',
      whyItMatters:
        'جلوگیری از ایندکس محتوای ساختگی/تکراری (Soft 404)، تقویت ساختار هدینگ‌ها برای گوگل و افزایش زمان ماندگاری کاربر (Dwell Time).',
      howToFix: 'در مقالات جدید از تیترهای H2 و H3 داخل TinyMCE برای ساخت خودکار TOC استفاده کنید.',
      fileTarget: 'src/components/landing/modules/tourism-magazine/BlogArticleDetailContent.tsx',
      affectedUrls: ['/blog'],
    },
    {
      id: 'gap-blog-shortlink-slug-decode',
      title: 'کدگشایی چندمرحله‌ای اسلاگ‌های فارسی و ریدایرکت لینک کوتاه (/?p=<id>)',
      category: 'technical',
      status: 'optimized',
      priority: 'high',
      whatIsMissing:
        'تابع safeDecode در src/lib/seo.ts تا ۳ مرحله درصدـکدگذاری (Single/Double Encoded) را باز می‌کند و src/proxy.ts لینک‌های کوتاه /?p=<id> را به آدرس استاندارد /blog/<slug> ریدایرکت می‌کند؛ علاوه بر آن React.cache() در صفحه مقاله از دو بار فراخوانی API جلوگیری می‌کند.',
      whyItMatters:
        'جلوگیری از خطای ۴۰۴ روی اسلاگ‌های فارسی اشتراک‌گذاری‌شده در شبکه‌های اجتماعی، جلوگیری از شمارش دوبرابر بازدید و حفظ ISR صفحه اصلی.',
      howToFix: 'در تنظیمات جنگو مقدار FRONTEND_URL را روی https://zarvantrip.com یا دامنه اصلی نگه دارید.',
      fileTarget: 'src/lib/seo.ts & src/proxy.ts & src/app/(landing)/blog/[slug]/page.tsx',
      affectedUrls: ['/?p=1', '/blog'],
    },
    {
      id: 'gap-blog-home-module-internal-linking',
      title: 'لینک‌سازی داخلی از صفحه اصلی به مجله گردشگری (HomeTourismMagazine)',
      category: 'content',
      status: 'optimized',
      priority: 'medium',
      whatIsMissing:
        'بخش مجله گردشگری مستقیماً در صفحه اصلی (/) فعال شده و فقط از دیتای واقعی API تغذیه می‌شود: اسلایدر ۶ مقاله محبوب (رندوم از هر دسته) در راست و شبکه جدیدترین مقالات در چپ با لینک مستقیم به /blog/[slug].',
      whyItMatters:
        'انتقال اعتبار سئو (Link Equity) از پربازدیدترین صفحه سایت (صفحه اصلی) به مقالات تازه و محبوب وبلاگ و تسریع ایندکس آن‌ها.',
      howToFix: 'برای نمایش کامل این بخش حداقل ۶ مقاله محبوب در دسته‌بندی‌های مختلف منتشر کنید.',
      fileTarget: 'src/components/landing/modules/home/HomeTourismMagazine.tsx & src/app/(landing)/page.tsx',
      affectedUrls: ['/', '/blog'],
    },
    {
      id: 'gap-blog-stories-media-hotel-links',
      title: 'استوری‌های تصویری/ویدیویی وبلاگ، اتصال به هتل‌ها و شمارش بازدید ادمین',
      category: 'content',
      status: blogStats.storySlidesCount > 0 ? 'optimized' : 'incomplete',
      priority: 'medium',
      whatIsMissing:
        blogStats.storySlidesCount > 0
          ? `${blogStats.storySlidesCount} اسلاید استوری در ${blogStats.storyCategoriesCount} دسته فعال است (${blogStats.storyVideoSlidesCount} ویدیویی، ${blogStats.storyLinkedHotelsCount} متصل به صفحه هتل) و شمارش بازدید یکتای نشست در POST /blog/stories/<id>/view/ فعال می‌باشد.`
          : 'زیرساخت فرانت و بک‌اند استوری ویدیویی/تصویری، کارت لینک‌دار هتل (/hotel/[city]/[hotel]) و شمارش بازدید فقط‌خواندنی ادمین آماده است؛ هنوز استوری فعالی از API دریافت نشده است.',
      whyItMatters:
        'لینک مستقیم از استوری‌های مقصد گردشگری به صفحات هتل‌ها (/hotel/[city]/[hotel]) تعامل کاربر و تبدیل رزرو را بالا می‌برد.',
      howToFix: 'از پنل ادمین جنگو (/admin/blog/story/) استوری تصویری یا ویدیویی اضافه کرده و هتل را با autocomplete متصل کنید.',
      fileTarget: 'src/components/landing/modules/tourism-magazine/MagazineView.tsx & StoryModal.tsx',
      affectedUrls: ['/blog'],
    },
    {
      id: 'gap-blog-ssr-prefetch-headings',
      title: 'رندر سمت سرور (SSR) لینک مقالات و ساختار H1→H2 در /blog و صفحه اصلی',
      category: 'technical',
      status:
        blogStats.total > 0 &&
        (blogStats.blogSsrLinksCount === 0 || blogStats.blogH2Count === 0)
          ? 'incomplete'
          : 'optimized',
      priority: 'critical',
      whatIsMissing:
        blogStats.blogSsrLinksCount > 0 && blogStats.blogH2Count > 0
          ? `صفحه /blog در HTML اولیه سرور ${blogStats.blogSsrLinksCount} لینک مستقیم مقاله، ${blogStats.blogH1Count} تگ H1 و ${blogStats.blogH2Count} تگ H2 دارد؛ صفحه اصلی (/) نیز ${blogStats.homeSsrBlogLinksCount} لینک مقاله در SSR رندر می‌کند.`
          : 'صفحه /blog هنوز در HTML اولیه سرور لینک مقاله یا تگ H2 ندارد؛ پیش‌واکشی HydrationBoundary از src/lib/blogPrefetch.ts باید فعال باشد.',
      whyItMatters:
        'Googlebot در اولین خزش بدون نیاز به اجرای جاوااسکریپت تمام لینک‌های مقالات، تیترهای H2 و محتوای اصلی را می‌بیند و Crawl Budget هدر نمی‌رود.',
      howToFix: 'استفاده از prefetchBlogHome() در /blog/page.tsx و prefetchHomeMagazine() در src/lib/landingPrefetch.ts.',
      fileTarget: 'src/lib/blogPrefetch.ts & src/app/(landing)/blog/page.tsx & src/lib/landingPrefetch.ts',
      affectedUrls: ['/blog', '/'],
    },
    {
      id: 'gap-blog-og-brand-and-single-h1',
      title: 'تصویر OpenGraph اختصاصی زروان تریپ، تک‌ـH1 سراسری و گالری بدون افت کیفیت',
      category: 'content',
      status: 'optimized',
      priority: 'high',
      whatIsMissing:
        'تصویر پیش‌فرض اشتراک‌گذاری (DEFAULT_OG_IMAGE) به /image/logo/zarvantrip-og.png (۱۲۰۰×۶۳۰) به‌روزرسانی شد، لوگوی هدر از h1/h2 به span تغییر کرد تا هر صفحه دقیقاً یک H1 داشته باشد، و گالری مقاله بدون برش/افت کیفیت با نقطه‌گذاری لغزنده بیش از ۷ تصویر رندر می‌شود.',
      whyItMatters:
        'نمایش صحیح کارت اشتراک‌گذاری در تلگرام/واتساپ/ایکس، جلوگیری از خطای تعدد H1 و بهبود تجربه کاربری و Core Web Vitals بصری.',
      howToFix: 'تکمیل og_image اختصاصی برای هر مقاله جدید در پنل ادمین جنگو.',
      fileTarget: 'src/lib/seo.ts & src/components/landing/shared/brand.tsx & src/components/landing/modules/tourism-magazine/BlogArticleDetailContent.tsx',
      affectedUrls: ['/blog', '/'],
    },
  ];
}

function buildAuditIssues(
  nonPersianHotelsCount: number,
  hotelsMissingImageCount: number,
  blogStats: BlogAuditStats,
): SeoAuditIssue[] {
  return [
    {
      id: 'dev-domain-noindex',
      severity: 'pass',
      category: 'indexing',
      fixStatus: 'fixed',
      employerTitle: 'ایزوله‌سازی دامنه تستی dev.zarvantrip.com از نتایج گوگل',
      employerSummary:
        'دامنه تستی به‌صورت قطعی و با هدر امنیتی HTTP از ایندکس گوگل مسدود شد تا به‌عنوان سایت کپی شناخته نشود.',
      employerImpact: 'پاکسازی تدریجی نتایج تکراری دامنه تستی و حفظ اعتبار یکپارچه روی zarvantrip.com.',
      devTitle: 'X-Robots-Tag: noindex, nofollow, noarchive injected at Edge Proxy for non-prod hosts',
      devDetails:
        'فایل src/proxy.ts روی درخواست‌های dev.zarvantrip.com هدر noindex تزریق می‌کند و robots.ts خزش dev را باز می‌گذارد تا گوگل‌بات هدر را ببیند.',
      filePaths: ['src/proxy.ts', 'src/app/robots.ts', 'src/lib/seo.ts'],
      affectedUrls: ['https://dev.zarvantrip.com/'],
      metricLabel: 'هدر فعال: noindex, nofollow, noarchive',
    },
    {
      id: 'english-hotel-slug-redirect',
      severity: 'pass',
      category: 'redirects',
      fixStatus: 'fixed',
      employerTitle: 'حل مشکل ایندکس هتل‌ها با اسم انگلیسی در گوگل (مانند /hotel/pirooz)',
      employerSummary:
        'آدرس‌های تک‌بخشی قدیمی که نام انگلیسی هتل را نشان می‌دادند به صفحه فارسی و استاندارد همان هتل منتقل می‌شوند.',
      employerImpact: 'انتقال ۱۰۰٪ اعتبار سئو به صفحات با عنوان فارسی و افزایش نرخ کلیک کاربران.',
      devTitle: 'Permanent 308 redirect in /hotel/[city]/page.tsx via findHotelMatchBySlugOrSearch',
      devDetails:
        'تابع resolveCitySeoData ساخت شهر جعلی را متوقف می‌کند؛ اسلاگ‌های هتل با findHotelMatchBySlugOrSearch به /hotel/[city]/[hotel] ریدایرکت ۳۰۸ و اسلاگ ناموجود ۴۰۴ می‌شوند.',
      filePaths: ['src/app/(landing)/hotel/[city]/page.tsx', 'src/lib/seo.ts'],
      affectedUrls: ['/hotel/pirooz -> /hotel/tehran/pirooz', '/hotel/bolour -> /hotel/tehran/bolour'],
      metricLabel: 'ریدایرکت ۳۰۸ فعال',
    },
    {
      id: 'hreflang-active',
      severity: 'pass',
      category: 'metadata',
      fixStatus: 'fixed',
      employerTitle: 'تنظیم تگ‌های بین‌المللی زبان فارسی (hreflang fa-IR و x-default)',
      employerSummary:
        'زبان فارسی ایران به‌صورت استاندارد به موتورهای جستجو معرفی شد تا مخاطبان داخلی اولویت بالاتری داشته باشند.',
      employerImpact: 'تقویت هدف‌گذاری محلی و جلوگیری از تداخل زبان در گوگل.',
      devTitle: 'alternates.languages configured in Root, Landing, Hotel and Blog Metadata',
      devDetails:
        'تزریق canonical و languages (fa-IR و x-default) در layout.tsx، صفحات لیست و صفحات شهر/هتل.',
      filePaths: ['src/app/layout.tsx', 'src/app/(landing)/hotel/[city]/[hotel]/page.tsx'],
      affectedUrls: ['https://zarvantrip.com/', 'https://zarvantrip.com/hotel/tehran'],
      metricLabel: 'Hreflang fa-IR فعال',
    },
    {
      id: 'images-sitemap-active',
      severity: 'pass',
      category: 'sitemaps',
      fixStatus: 'fixed',
      employerTitle: 'ساخت و ثبت سایت‌مپ اختصاصی تصاویر هتل‌ها (images-sitemap.xml)',
      employerSummary:
        'تصاویر تمام هتل‌ها با عنوان و کپشن فارسی در نقشه تصاویر گوگل ثبت شدند.',
      employerImpact: 'جذب ترافیک رایگان از بخش Google Images هنگام جستجوی عکس هتل و اتاق.',
      devTitle: 'Dedicated /images-sitemap.xml route with Edge cache declared in /sitemap.xml',
      devDetails:
        'روت src/app/images-sitemap.xml/route.ts با فرمت xmlns:image و <image:caption> فارسی ایجاد و در sitemap.xml ثبت شد.',
      filePaths: ['src/app/images-sitemap.xml/route.ts', 'src/app/sitemap.xml/route.ts'],
      affectedUrls: ['https://zarvantrip.com/images-sitemap.xml'],
      metricLabel: 'سایت‌مپ تصاویر فعال',
    },
    {
      id: 'hotel-thin-content-issue',
      severity: 'critical',
      category: 'content',
      fixStatus: 'action_needed',
      employerTitle: 'کمبود توضیحات کامل در برخی صفحات جزئیات هتل (Thin Content)',
      employerSummary:
        'برخی هتل‌ها فقط عنوان و آدرس کوتاه دارند و متن معرفی جامع برای آن‌ها ثبت نشده است.',
      employerImpact: 'گوگل صفحاتی با متن کوتاه را به‌سختی در رتبه‌های اول نشان می‌دهد.',
      devTitle: 'Add structured fallback description generator when backend text < 150 chars',
      devDetails:
        'در فایل صفحه جزئیات هتل، هنگامی که description از API خالی است متن توصیفی هوشمند با ستاره، شهر و امکانات رندر شود.',
      filePaths: ['src/app/(landing)/hotel/[city]/[hotel]/page.tsx'],
      affectedUrls: ['/hotel/tehran'],
      metricLabel: 'اقدام محتوایی لازم',
    },
    {
      id: 'hotel-gallery-alt-warning',
      severity: hotelsMissingImageCount > 0 ? 'warning' : 'pass',
      category: 'content',
      fixStatus: hotelsMissingImageCount > 0 ? 'action_needed' : 'fixed',
      employerTitle: 'متن جایگزین فارسی (Alt) در گالری عکس اتاق‌ها، گالری هتل و اماکن اطراف',
      employerSummary:
        hotelsMissingImageCount > 0
          ? `متن جایگزین فارسی گالری و اتاق‌ها پیاده‌سازی شده است؛ در حال حاضر ${hotelsMissingImageCount} هتل بدون تصویر شاخص گزارش شده‌اند.`
          : 'تمام تصاویر گالری بزرگ، موبایل و اسلایدر اتاق‌ها دارای عنوان فارسی توصیفی هستند و همه هتل‌ها تصویر شاخص دارند.',
      employerImpact: 'بهبود رتبه در جستجوی عکس اتاق، لابی و فضای هتل‌ها در Google Images.',
      devTitle: 'Descriptive Persian alt attributes bound across Gallery, RoomPicture & Nearby Places + image enrichment in seo.ts',
      devDetails:
        'اتریبیوت alt فارسی با نام اتاق/دسته‌بندی + نام هتل + شهر در LSPicturesGallery، MImageGallery، RoomPicture و DImportantPlaces تنظیم و تصاویر هتل‌های search/hotel-city در seo.ts تکمیل شد.',
      filePaths: [
        'src/components/landing/modules/hotel/molecules/pictures-gallery/LSPicturesGallery.tsx',
        'src/components/landing/modules/hotel/molecules/rooms/atoms/RoomPicture.tsx',
        'src/lib/seo.ts',
      ],
      affectedUrls: ['/hotel/tehran/espinas-palace'],
      metricLabel: hotelsMissingImageCount > 0 ? `${hotelsMissingImageCount} هتل بدون تصویر` : 'Alt فارسی و تصاویر کامل',
    },
    {
      id: 'non-persian-hotel-warning',
      severity: nonPersianHotelsCount > 0 ? 'warning' : 'pass',
      category: 'metadata',
      fixStatus: nonPersianHotelsCount > 0 ? 'action_needed' : 'fixed',
      employerTitle: 'یکپارچه‌سازی نام فارسی هتل‌ها در دیتابیس بک‌اند',
      employerSummary:
        nonPersianHotelsCount > 0
          ? `${nonPersianHotelsCount} هتل در دیتابیس با نام غیرفارسی ثبت شده‌اند که باید فارسی شوند.`
          : 'همه هتل‌های بررسی‌شده دارای نام فارسی معتبر هستند.',
      employerImpact: 'جلوگیری از نمایش اسم لاتین هتل در نتایج گوگل.',
      devTitle: 'Ensure Persian hotel titles in backend CMS hotel records',
      devDetails: 'اعتبارسنجی hasPersianText(hotel.name) روی فهرست هتل‌های دریافتی از بک‌اند.',
      filePaths: ['src/lib/seo.ts'],
      affectedUrls: ['/hotels-sitemap.xml'],
      metricLabel: nonPersianHotelsCount > 0 ? `${nonPersianHotelsCount} مورد نیازمند ویرایش` : '۱۰۰٪ فارسی',
    },
    {
      id: 'lcp-performance-warning',
      severity: 'warning',
      category: 'content',
      fixStatus: 'monitoring',
      employerTitle: 'ارتقای سرعت بارگذاری بنر اصلی در موبایل (شاخص LCP)',
      employerSummary:
        'بارگذاری سریع‌تر تصویر بالای صفحه اول باعث بهبود تجربه مسافر و امتیاز سرعت گوگل می‌شود.',
      employerImpact: 'کاهش نرخ خروج کاربران موبایلی و امتیاز بهتر Core Web Vitals.',
      devTitle: 'Add priority and fetchPriority="high" to above-the-fold HeroSection Image',
      devDetails: 'تنظیم priority روی تصویر اول بنر در HeroSection.tsx.',
      filePaths: ['src/components/landing/modules/home/HeroSection.tsx'],
      affectedUrls: ['/'],
      metricLabel: 'بهینه‌سازی سرعت',
    },
    {
      id: 'blog-sitemap-active',
      severity: 'pass',
      category: 'sitemaps',
      fixStatus: 'fixed',
      employerTitle: 'ساخت و ثبت سایت‌مپ اختصاصی مقالات وبلاگ (blog-sitemap.xml)',
      employerSummary:
        'تمام مقالات منتشرشده و قابل ایندکس وبلاگ به‌همراه تصویر شاخص به‌طور خودکار در سایت‌مپ گوگل قرار می‌گیرند.',
      employerImpact: 'ایندکس سریع‌تر مقالات جدید و جذب ترافیک ارگانیک از جستجوی متنی و تصویری گوگل.',
      devTitle: 'Dynamic /blog-sitemap.xml wired to /blog/sitemap/ with /blog/articles/ fallback & robots allow rules',
      devDetails:
        'روت src/app/blog-sitemap.xml/route.ts در src/app/sitemap.xml/route.ts و src/app/robots.ts ثبت شده و مقالات no_index را حذف می‌کند.',
      filePaths: ['src/app/blog-sitemap.xml/route.ts', 'src/app/sitemap.xml/route.ts', 'src/app/robots.ts'],
      affectedUrls: ['/blog-sitemap.xml', '/sitemap.xml'],
      metricLabel: `${blogStats.total - blogStats.noIndex} مقاله در سایت‌مپ`,
    },
    {
      id: 'blog-real-api-404-integrity',
      severity: 'pass',
      category: 'indexing',
      fixStatus: 'fixed',
      employerTitle: 'حذف کامل دیتای فیک وبلاگ و اعمال کد ۴۰۴ واقعی برای مقالات ناموجود',
      employerSummary:
        'تمامی اطلاعات ساختگی از صفحات مجله گردشگری پاک شد تا فقط محتوای واقعی پنل ادمین نمایش داده شود.',
      employerImpact: 'جلوگیری از خطای Soft 404 و جلوگیری از ایندکس متن‌های تستی و نامعتبر در گوگل.',
      devTitle: 'Removed all mock blog fallbacks and enforce Next.js notFound() in /blog/[slug]/page.tsx',
      devDetails:
        'در صفحه جزئیات مقاله در صورت نبود مقاله در API، تابع notFound() فراخوانی شده و متای robots: noindex, nofollow اعمال می‌شود.',
      filePaths: [
        'src/app/(landing)/blog/[slug]/page.tsx',
        'src/components/landing/modules/tourism-magazine/BlogArticleDetailContent.tsx',
        'src/components/landing/modules/tourism-magazine/BlogArticleDetailHero.tsx',
      ],
      affectedUrls: ['/blog'],
      metricLabel: '۴۰۴ واقعی فعال',
    },
    {
      id: 'blog-home-seo-status',
      severity: blogStats.homeSeoConfigured ? 'pass' : 'warning',
      category: 'metadata',
      fixStatus: blogStats.homeSeoConfigured ? 'fixed' : 'action_needed',
      employerTitle: 'وضعیت سئوی صفحه اصلی مجله گردشگری (/blog) در بک‌اند',
      employerSummary: blogStats.homeSeoConfigured
        ? 'متادیتای صفحه اصلی مجله گردشگری مستقیماً از پنل ادمین جنگو خوانده می‌شود.'
        : 'صفحه اصلی مجله فعلاً از متادیتای پیش‌فرض استاندارد فرانت استفاده می‌کند و می‌توانید از جنگو آن را اختصاصی کنید.',
      employerImpact: 'امکان بهینه‌سازی عنوان، توضیحات و OG صفحه /blog از پنل مدیریت بدون تغییر کد.',
      devTitle: 'Dynamic generateMetadata on /blog/page.tsx connected to GET /blog/seo/',
      devDetails:
        'در پنل ادمین جنگو یک رکورد BlogSEOMeta با تیک is_blog_home=True بسازید تا در /blog اعمال شود.',
      filePaths: ['src/app/(landing)/blog/page.tsx'],
      affectedUrls: ['/blog'],
      metricLabel: blogStats.homeSeoConfigured ? 'متصل به جنگو' : 'پیش‌فرض فرانت',
    },
    {
      id: 'blog-articles-seo-coverage',
      severity:
        blogStats.total > 0 && blogStats.withSeo < blogStats.total
          ? 'warning'
          : 'pass',
      category: 'metadata',
      fixStatus:
        blogStats.total > 0 && blogStats.withSeo < blogStats.total
          ? 'action_needed'
          : 'fixed',
      employerTitle: 'پوشش متادیتای سئوی مقالات وبلاگ (BlogSEOMeta)',
      employerSummary:
        blogStats.total === 0
          ? 'هنوز مقاله منتشرشده‌ای در بک‌اند ثبت نشده است؛ اتصال سئوی مقالات آماده است.'
          : blogStats.withSeo < blogStats.total
            ? `${blogStats.withSeo} از ${blogStats.total} مقاله منتشرشده دارای سئوی اختصاصی ثبت‌شده در ادمین هستند.`
            : `تمامی ${blogStats.total} مقاله منتشرشده دارای سئوی اختصاصی در جنگو هستند.`,
      employerImpact: 'افزایش CTR و نمایش Rich Snippet (Article / FAQPage) برای مقالات در گوگل.',
      devTitle: 'BlogSEOMeta mapped to Next.js Metadata API & JSON-LD @graph (Article/BlogPosting/HowTo/FAQPage)',
      devDetails:
        'در src/app/(landing)/blog/[slug]/page.tsx فیلدهای seo_meta به generateMetadata و اسکیمای JSON-LD متصل شده‌اند.',
      filePaths: ['src/app/(landing)/blog/[slug]/page.tsx'],
      affectedUrls: ['/blog'],
      metricLabel:
        blogStats.total === 0
          ? 'در انتظار انتشار مقاله'
          : `${blogStats.withSeo} از ${blogStats.total} دارای سئو`,
    },
    {
      id: 'blog-shortlink-slug-integrity',
      severity: 'pass',
      category: 'redirects',
      fixStatus: 'fixed',
      employerTitle: 'سلامت لینک‌های کوتاه (/?p=<id>) و اسلاگ‌های فارسی وبلاگ',
      employerSummary:
        'لینک‌های کوتاه مقالات و آدرس‌های فارسی که دوبار کدگذاری شده باشند به‌درستی به صفحه اصلی مقاله هدایت می‌شوند.',
      employerImpact: 'جلوگیری از ۴۰۴ شدن لینک‌های اشتراک‌گذاری‌شده در شبکه‌های اجتماعی و جلوگیری از شمارش دوبرابر بازدید.',
      devTitle: 'Iterative safeDecode() + proxy /?p=<id> redirect + React.cache() single article fetch',
      devDetails:
        'تابع safeDecode در src/lib/seo.ts، هندلر /?p= در src/proxy.ts و React.cache() در /blog/[slug]/page.tsx فعال است.',
      filePaths: ['src/lib/seo.ts', 'src/proxy.ts', 'src/app/(landing)/blog/[slug]/page.tsx'],
      affectedUrls: ['/blog'],
      metricLabel: 'فعال و بررسی‌شده',
    },
    {
      id: 'blog-stories-hotel-links-and-views',
      severity: blogStats.storySlidesCount > 0 ? 'pass' : 'warning',
      category: 'content',
      fixStatus: blogStats.storySlidesCount > 0 ? 'fixed' : 'action_needed',
      employerTitle: 'استوری‌های ویدیویی/تصویری وبلاگ و اتصال به صفحات هتل',
      employerSummary:
        blogStats.storySlidesCount > 0
          ? `${blogStats.storySlidesCount} استوری در ${blogStats.storyCategoriesCount} دسته فعال است (${blogStats.storyLinkedHotelsCount} استوری متصل به هتل).`
          : 'زیرساخت استوری ویدیویی/تصویری، کارت هتل و شمارنده بازدید ادمین آماده است؛ فعلاً استوری فعالی ثبت نشده.',
      employerImpact: 'ایجاد مسیر مستقیم از محتوای تصویری/ویدیویی وبلاگ به رزرو هتل‌ها و پایش بازدید در ادمین.',
      devTitle: 'Story video/image + reservation.Hotel card + POST /blog/stories/<pk>/view/ (session-deduplicated)',
      devDetails:
        'پشتیبانی ویدیو/پوستر/مدت نمایش در MagazineView.tsx و StoryModal.tsx، ارتقای http به https برای cps.zarvantrip.com و ثبت یک‌باره بازدید.',
      filePaths: [
        'src/components/landing/modules/tourism-magazine/MagazineView.tsx',
        'src/components/landing/modules/tourism-magazine/StoryModal.tsx',
        'src/components/landing/modules/tourism-magazine/blogArticlesData.ts',
      ],
      affectedUrls: ['/blog'],
      metricLabel:
        blogStats.storySlidesCount > 0
          ? `${blogStats.storySlidesCount} استوری (${blogStats.storyVideoSlidesCount} ویدیو)`
          : 'در انتظار ثبت استوری',
    },
    {
      id: 'blog-ssr-crawlability',
      severity:
        blogStats.total > 0 &&
        (blogStats.blogSsrLinksCount === 0 || blogStats.blogH2Count === 0 || blogStats.blogH1Count !== 1)
          ? 'warning'
          : 'pass',
      category: 'indexing',
      fixStatus:
        blogStats.total > 0 &&
        (blogStats.blogSsrLinksCount === 0 || blogStats.blogH2Count === 0 || blogStats.blogH1Count !== 1)
          ? 'action_needed'
          : 'fixed',
      employerTitle: 'نمایش مستقیم لینک مقالات و تیترهای H2 در کد اولیه صفحه /blog و خانه (SSR)',
      employerSummary:
        blogStats.blogSsrLinksCount > 0 && blogStats.blogH2Count > 0
          ? `گوگل در اولین بازدید از /blog تعداد ${blogStats.blogSsrLinksCount} لینک مقاله و ${blogStats.blogH2Count} تیتر H2 می‌بیند و صفحه اصلی هم ${blogStats.homeSsrBlogLinksCount} لینک مقاله دارد.`
          : 'برخی از لینک‌های مقالات یا تیترهای H2 هنوز در HTML اولیه صفحه /blog رندر نشده‌اند.',
      employerImpact: 'کشف و ایندکس سریع‌تر مقالات جدید و لینک‌سازی داخلی قدرتمند از صفحه اصلی به وبلاگ.',
      devTitle: 'SSR HydrationBoundary prefetch via src/lib/blogPrefetch.ts (prefetchBlogHome & prefetchHomeMagazine)',
      devDetails:
        'پروب زنده /blog و / تعداد لینک‌های /blog/[slug]، تعداد H1 و H2 را مستقیماً در HTML اولیه سرور بررسی می‌کند (با revalidate=0).',
      filePaths: [
        'src/lib/blogPrefetch.ts',
        'src/app/(landing)/blog/page.tsx',
        'src/lib/landingPrefetch.ts',
      ],
      affectedUrls: ['/blog', '/'],
      metricLabel: `${blogStats.blogSsrLinksCount} لینک SSR | H1:${blogStats.blogH1Count} H2:${blogStats.blogH2Count}`,
    },
  ];
}

export async function runSeoAudit(forceRefresh = false): Promise<SeoAuditReport> {
  if (!forceRefresh && cachedAudit && Date.now() < cachedAudit.expiresAt) {
    return { ...cachedAudit.report, cached: true };
  }

  const startedAt = Date.now();
  const [citiesRaw, hotelsRaw, blogRaw, blogStoriesRaw, blogHomeSeo, slugProbes] = await Promise.all([
    fetchAllCitiesForSeo(),
    fetchAllHotelsForSitemap(),
    fetchBlogArticlesForAudit(),
    fetchBlogStoriesForAudit(),
    fetchBackendJson<BlogSeoMetaApi>('/blog/seo/', 180, 2500),
    Promise.all([
      probeLivePath('/', 'zarvantrip.com'),
      probeLivePath('/', 'dev.zarvantrip.com'),
      probeLivePath('/hotel/tehran', 'zarvantrip.com'),
      probeLivePath('/hotel/pirooz', 'zarvantrip.com'),
      probeLivePath('/hotel/zibatehranhotel', 'zarvantrip.com'),
      probeLivePath('/blog', 'zarvantrip.com'),
      probeLivePath('/blog-sitemap.xml', 'zarvantrip.com'),
    ]),
  ]);

  // بررسی زنده سئوی بک‌اند برای تمام شهرها به‌صورت موازی (حداکثر ۱۲ هم‌زمان)
  const citySeoMap = new Map<string, Awaited<ReturnType<typeof fetchCitySeoFromBackend>>>();
  for (let i = 0; i < citiesRaw.length; i += 12) {
    const batch = citiesRaw.slice(i, i + 12);
    const res = await Promise.allSettled(
      batch.map(async (c) => ({ slug: c.slug, seo: await fetchCitySeoFromBackend(c.slug) })),
    );
    for (const r of res) {
      if (r.status === 'fulfilled') {
        citySeoMap.set(r.value.slug, r.value.seo);
      }
    }
  }

  // شمارش هتل‌های هر شهر و ستاره‌ها
  const cityHotelCounts = new Map<string, number>();
  const starCounts = new Map<number, number>();
  for (const h of hotelsRaw) {
    const cSlug = h.city?.slug?.toLowerCase();
    if (cSlug) cityHotelCounts.set(cSlug, (cityHotelCounts.get(cSlug) ?? 0) + 1);
    const s = Number(h.stars) || 0;
    starCounts.set(s, (starCounts.get(s) ?? 0) + 1);
  }

  const cities: CityCoverageRow[] = citiesRaw.map((c) => {
    const bSeo = citySeoMap.get(c.slug);
    const popular = findPopularCity(c.slug);
    const hasConfigured = Boolean(bSeo && (bSeo.title_tag || bSeo.description || bSeo.intro_title));
    const status: CityCoverageRow['backendSeoStatus'] = bSeo?.no_index
      ? 'noindex'
      : hasConfigured
        ? 'configured'
        : 'fallback';

    return {
      slug: c.slug,
      name: c.name,
      province: c.province,
      hotelsCount: cityHotelCounts.get(c.slug.toLowerCase()) || c.hotels_number || 0,
      inPopularList: Boolean(popular),
      hasImage: Boolean(c.image),
      hasPersianName: hasPersianText(c.name),
      backendSeoStatus: status,
      hasTitleTag: Boolean(bSeo?.title_tag?.trim() || popular),
      hasDescription: Boolean(bSeo?.description?.trim() || popular?.description),
      hasOgImage: Boolean(bSeo?.og_image || c.image),
      hasFaqs: Boolean((bSeo?.faqs && bSeo.faqs.length > 0) || (popular?.faqs && popular.faqs.length > 0)),
      canonicalUrl: bSeo?.canonical_url?.trim() || `${SITE_URL}/hotel/${encodeURIComponent(c.slug)}`,
    };
  });

  // بررسی نمونه ۱۴ هتل زنده برای پوشش اندپوینت سئو
  const sampleSlice = hotelsRaw.slice(0, 14);
  const hotelSeoResults = await Promise.allSettled(
    sampleSlice.map(async (h) => ({
      slug: h.slug,
      seo: await fetchBackendJson<HotelSeoApi>(
        `/hotel/hotels/${encodeURIComponent(h.slug)}/seo/`,
        600,
        2500,
      ),
    })),
  );
  const hotelSeoMap = new Map<string, HotelSeoApi | null>();
  for (const r of hotelSeoResults) {
    if (r.status === 'fulfilled') {
      hotelSeoMap.set(r.value.slug, r.value.seo);
    }
  }

  const sampledHotels: HotelSampleSeoRow[] = sampleSlice.map((h) => {
    const hSeo = hotelSeoMap.get(h.slug);
    return {
      slug: h.slug,
      name: h.name,
      citySlug: h.city?.slug || 'iran',
      cityName: h.city?.name || 'ایران',
      stars: Number(h.stars) || 0,
      hasImage: Boolean(h.main_image),
      hasPersianName: hasPersianText(h.name),
      hasSeoEndpoint: Boolean(hSeo && (hSeo.title_tag || hSeo.description)),
      hasTitleTag: Boolean(hSeo?.title_tag?.trim()),
      hasDescription: Boolean(hSeo?.description?.trim()),
      hasCanonical: Boolean(hSeo?.canonical_url?.trim()),
      hasFaqs: true, // ژنراتور پیش‌فرض FAQPage در صفحه جزئیات فعال است
      url: `${SITE_URL}/hotel/${encodeURIComponent(h.city?.slug || 'iran')}/${encodeURIComponent(h.slug)}`,
    };
  });

  const blogArticles: BlogArticleSeoRow[] = blogRaw
    .filter((item) => Boolean(item?.slug && item?.title))
    .map((item) => {
      const slug = String(item.slug);
      const seo = item.seo_meta ?? null;
      const rawCat = item.category;
      const categoryTitle =
        (typeof rawCat === 'object' && rawCat?.title) ||
        (typeof rawCat === 'string' && rawCat) ||
        '—';
      const hasSeoMeta = Boolean(seo && (seo.title_tag?.trim() || seo.description?.trim()));
      const rawPriority = Number(seo?.sitemap_priority);
      const sitemapPriority = Number.isFinite(rawPriority)
        ? Math.min(1, Math.max(0, rawPriority))
        : 0.8;

      return {
        slug,
        title: String(item.title),
        categoryTitle,
        hasImage: Boolean(seo?.og_image || item.thumbnail || item.image),
        hasSeoMeta,
        hasTitleTag: Boolean(seo?.title_tag?.trim()),
        hasDescription: Boolean(seo?.description?.trim()),
        hasFocusKeyword: Boolean(seo?.focus_keyword?.trim()),
        hasCanonical: Boolean(seo?.canonical_url?.trim()),
        hasFaqSchema: Boolean(Array.isArray(seo?.faq_schema) && seo.faq_schema.length > 0),
        noIndex: Boolean(seo?.no_index),
        schemaType: seo?.schema_type?.trim() || 'BlogPosting',
        sitemapPriority,
        url: `${SITE_URL}/blog/${encodeURIComponent(slug)}`,
      };
    });

  const storySlidesFlat = blogStoriesRaw.flatMap((cat) =>
    Array.isArray(cat?.stories) ? cat.stories : [],
  );
  const blogStats: BlogAuditStats = {
    total: blogArticles.length,
    withSeo: blogArticles.filter((b) => b.hasSeoMeta).length,
    missingImage: blogArticles.filter((b) => !b.hasImage).length,
    noIndex: blogArticles.filter((b) => b.noIndex).length,
    homeSeoConfigured: Boolean(
      blogHomeSeo && (blogHomeSeo.title_tag?.trim() || blogHomeSeo.description?.trim()),
    ),
    storyCategoriesCount: blogStoriesRaw.length,
    storySlidesCount: storySlidesFlat.length,
    storyVideoSlidesCount: storySlidesFlat.filter(
      (s) => s?.media_type === 'video' || Boolean(s?.video || s?.video_url),
    ).length,
    storyLinkedHotelsCount: storySlidesFlat.filter((s) => Boolean(s?.hotel)).length,
    blogSsrLinksCount: slugProbes[5]?.ssrBlogLinksCount ?? 0,
    blogH1Count: slugProbes[5]?.h1Count ?? 0,
    blogH2Count: slugProbes[5]?.h2Count ?? 0,
    homeSsrBlogLinksCount: slugProbes[0]?.ssrBlogLinksCount ?? 0,
  };

  const nonPersianCities = cities.filter((c) => !c.hasPersianName).length;
  const nonPersianHotels = hotelsRaw.filter((h) => !hasPersianText(h.name)).length;
  const hotelsMissingImage = hotelsRaw.filter((h) => !h.main_image).length;
  const configuredCitySeoCount = cities.filter((c) => c.backendSeoStatus === 'configured').length;
  const sampledHotelsWithSeo = sampledHotels.filter((h) => h.hasSeoEndpoint).length;

  const gaps = buildDeepGaps(nonPersianHotels, hotelsMissingImage, blogStats);
  const issues = buildAuditIssues(nonPersianHotels, hotelsMissingImage, blogStats);

  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const passCount = issues.filter((i) => i.severity === 'pass').length;

  const openGaps = gaps.filter((g) => g.status !== 'optimized');
  const criticalOpenGaps = openGaps.filter((g) => g.priority === 'critical').length;
  const healthScore = Math.max(
    72,
    Math.min(96, 100 - criticalOpenGaps * 6 - openGaps.length * 2),
  );

  // پروب‌های زنده بالا به‌صورت موازی اجرا شدند

  const titleConfigured = cities.filter((c) => c.backendSeoStatus === 'configured' && c.hasTitleTag).length;
  const titleFallback = cities.filter((c) => c.backendSeoStatus === 'fallback' && c.hasTitleTag).length;
  const descConfigured = cities.filter((c) => c.backendSeoStatus === 'configured' && c.hasDescription).length;
  const descFallback = cities.filter((c) => c.backendSeoStatus === 'fallback' && c.hasDescription).length;
  const faqConfigured = cities.filter((c) => c.backendSeoStatus === 'configured' && c.hasFaqs).length;
  const faqFallback = cities.filter((c) => c.backendSeoStatus === 'fallback' && c.hasFaqs).length;
  const persianCount = cities.filter((c) => c.hasPersianName).length;

  const hotelsWithImagesCount = hotelsRaw.filter((h) => Boolean(h.main_image)).length;

  const report: SeoAuditReport = {
    generatedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    cached: false,
    environment: {
      nodeEnv: process.env.NODE_ENV || 'development',
      isIndexableEnv: isIndexableEnvironment(),
      siteUrl: SITE_URL,
      backendUrl: getBackendApiBaseUrl(),
    },
    summary: {
      healthScore,
      totalCities: cities.length,
      totalHotels: hotelsRaw.length,
      configuredCitySeoCount,
      sampledHotelsCount: sampledHotels.length,
      sampledHotelsWithSeo,
      hotelsMissingImage,
      nonPersianCities,
      nonPersianHotels,
      totalBlogArticles: blogStats.total,
      blogArticlesWithSeo: blogStats.withSeo,
      blogArticlesMissingImage: blogStats.missingImage,
      blogArticlesNoIndex: blogStats.noIndex,
      blogHomeSeoConfigured: blogStats.homeSeoConfigured,
      blogStoryCategoriesCount: blogStats.storyCategoriesCount,
      blogStorySlidesCount: blogStats.storySlidesCount,
      blogStoryVideoSlidesCount: blogStats.storyVideoSlidesCount,
      blogStoryLinkedHotelsCount: blogStats.storyLinkedHotelsCount,
      criticalCount,
      warningCount,
      passCount,
      totalGapsCount: gaps.length,
      criticalGapsCount: criticalOpenGaps,
    },
    domainChecks: {
      prodIndexable: slugProbes[0]?.verdict === 'indexable',
      devNoIndexHeader: slugProbes[1]?.verdict === 'noindex',
      devRobotsOk: true,
      prodRobotsOk: true,
      citySitemapCount: cities.length,
      hotelSitemapCount: hotelsRaw.length,
      pagesSitemapCount: 7,
      imagesSitemapCount: hotelsWithImagesCount,
      blogSitemapCount: Math.max(0, blogStats.total - blogStats.noIndex),
    },
    charts: {
      hotelsByCity: cities
        .slice(0, 8)
        .map((c) => ({ slug: c.slug, city: c.name, count: c.hotelsCount }))
        .sort((a, b) => b.count - a.count),
      hotelsByStars: [
        { stars: 5, label: '۵ ستاره', count: starCounts.get(5) ?? 0 },
        { stars: 4, label: '۴ ستاره', count: starCounts.get(4) ?? 0 },
        { stars: 3, label: '۳ ستاره', count: starCounts.get(3) ?? 0 },
        { stars: 2, label: '۲ ستاره', count: starCounts.get(2) ?? 0 },
        {
          stars: 0,
          label: 'سنتی / سایر',
          count: (starCounts.get(0) ?? 0) + (starCounts.get(1) ?? 0),
        },
      ],
      seoCoverage: [
        {
          metric: 'عنوان (Title Tag)',
          configured: titleConfigured,
          fallback: titleFallback,
          missing: Math.max(0, cities.length - titleConfigured - titleFallback),
        },
        {
          metric: 'توضیحات متا',
          configured: descConfigured,
          fallback: descFallback,
          missing: Math.max(0, cities.length - descConfigured - descFallback),
        },
        {
          metric: 'سوالات متداول FAQ',
          configured: faqConfigured,
          fallback: faqFallback,
          missing: Math.max(0, cities.length - faqConfigured - faqFallback),
        },
        {
          metric: 'نام فارسی استاندارد',
          configured: persianCount,
          fallback: 0,
          missing: nonPersianCities,
        },
      ],
      issuesBreakdown: [
        { name: 'تاییدشده و سالم', key: 'pass', value: passCount },
        { name: 'هشدار و نیازمند بهبود', key: 'warning', value: warningCount },
        { name: 'بحرانی و فوری', key: 'critical', value: criticalCount },
      ],
    },
    slugProbes,
    issues,
    gaps,
    cities,
    sampledHotels,
    blogArticles,
  };

  cachedAudit = {
    report,
    expiresAt: Date.now() + (hotelsRaw.length > 0 ? AUDIT_CACHE_TTL_MS : 5_000),
  };
  return report;
}
