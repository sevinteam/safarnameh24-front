import moment from 'jalali-moment';

export type SubcategoryTab = {
  id: string;
  title: string;
  slug: string;
  description?: string;
  articleCount?: number;
  children?: SubcategoryTab[];
};

export type CategoryTab = {
  id: string;
  title: string;
  slug: string;
  description?: string;
  articleCount?: number;
  subcategories?: SubcategoryTab[];
};

export type EngagingBlogItem = {
  id: string | number;
  title: string;
  slug: string;
  summary: string;
  image: string;
  dateNumeric: string;
  publishedTimestamp?: number;
  categoryTitle: string;
  categorySlug?: string;
  subcategoryTitle?: string;
  subcategorySlug?: string;
};

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(
    /\d/g,
    (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit,
  );
}

export function pushBlogQueryUrl(params: URLSearchParams): void {
  const qs = params.toString();
  const nextUrl = qs ? `/blog?${qs}` : '/blog';
  if (typeof window !== 'undefined') {
    window.history.pushState(null, '', nextUrl);
  }
}

function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (char) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(char)))
    .replace(/[٠-٩]/g, (char) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(char)));
}

function getArticleSortValue(item: EngagingBlogItem): number {
  if (
    typeof item.publishedTimestamp === 'number' &&
    Number.isFinite(item.publishedTimestamp)
  ) {
    return item.publishedTimestamp;
  }

  const normalizedDate = toEnglishDigits(item.dateNumeric || '');
  const match = normalizedDate.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    return year * 10000 + month * 100 + day;
  }

  return 0;
}

export function sortArticlesNewestFirst(
  items: EngagingBlogItem[],
): EngagingBlogItem[] {
  return items
    .map((item, idx) => ({ item, idx, sortVal: getArticleSortValue(item) }))
    .sort((a, b) => {
      if (b.sortVal !== a.sortVal) {
        return b.sortVal - a.sortVal;
      }
      return a.idx - b.idx;
    })
    .map((entry) => entry.item);
}

export function normalizeBlogImageUrl(rawUrl?: string | null): string {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return '/image/blog/tourism_magazine_hero_1795580516177.jpg';
  }
  if (trimmed.startsWith('/image/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  if (trimmed.startsWith('http://cps.zarvantrip.com')) {
    return trimmed.replace(
      'http://cps.zarvantrip.com',
      'https://cps.zarvantrip.com',
    );
  }
  if (trimmed.startsWith('http://cps.zarvantrip.com')) {
    return trimmed.replace(
      'http://cps.zarvantrip.com',
      'https://cps.zarvantrip.com',
    );
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `https://cps.zarvantrip.com${cleanPath}`;
}

export function formatNumericJalaliDate(
  publishedDateJalali?: string | null,
  publishedDate?: string | null,
): string {
  if (publishedDateJalali?.trim()) {
    const cleaned = toEnglishDigits(publishedDateJalali.trim()).replace(/-/g, '/');
    const numericMatch = cleaned.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/);
    if (numericMatch) {
      const yearNum = Number(numericMatch[1]);
      if (yearNum >= 1900) {
        const parsed = moment(publishedDate?.trim() || publishedDateJalali.trim());
        if (parsed.isValid()) {
          return toPersianDigits(parsed.locale('fa').format('jYYYY/jMM/jDD'));
        }
      }
      const year = numericMatch[1];
      const month = numericMatch[2].padStart(2, '0');
      const day = numericMatch[3].padStart(2, '0');
      return toPersianDigits(`${year}/${month}/${day}`);
    }
    return toPersianDigits(cleaned);
  }

  if (publishedDate?.trim()) {
    const parsed = moment(publishedDate);
    if (parsed.isValid()) {
      return toPersianDigits(parsed.locale('fa').format('jYYYY/jMM/jDD'));
    }
  }

  return '';
}

const PERSIAN_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

function formatRelativePersianTime(publishedDate?: string | null): string {
  if (!publishedDate?.trim()) return '۵ ساعت پیش';
  const ts = Date.parse(publishedDate);
  if (!Number.isFinite(ts)) return '۵ ساعت پیش';

  const diffSeconds = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSeconds < 60) return 'لحظاتی پیش';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${toPersianDigits(diffMinutes)} دقیقه پیش`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${toPersianDigits(diffHours)} ساعت پیش`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${toPersianDigits(diffDays)} روز پیش`;

  const diffWeeks = Math.floor(diffDays / 7);
  if (diffDays < 30) return `${toPersianDigits(diffWeeks)} هفته پیش`;

  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${toPersianDigits(diffMonths)} ماه پیش`;

  const diffYears = Math.floor(diffDays / 365);
  return `${toPersianDigits(Math.max(1, diffYears))} سال پیش`;
}

export function formatDetailedPersianDateTime(
  publishedDateJalali?: string | null,
  publishedDate?: string | null,
): string {
  let formattedDate = '';

  if (publishedDateJalali?.trim()) {
    const trimmed = publishedDateJalali.trim();
    if (trimmed.includes('ماه')) {
      formattedDate = toPersianDigits(trimmed.split('|')[0].trim());
    } else {
      const englishCleaned = toEnglishDigits(trimmed).replace(/-/g, '/');
      const numericMatch = englishCleaned.match(
        /(\d{4})\/(\d{1,2})\/(\d{1,2})/,
      );
      if (numericMatch) {
        const yearNum = Number(numericMatch[1]);
        if (yearNum >= 1900) {
          const parsed = moment(publishedDate?.trim() || trimmed);
          if (parsed.isValid()) {
            const jYear = parsed.jYear();
            const jMonthName = PERSIAN_MONTHS[parsed.jMonth()] ?? '';
            const jDay = parsed.jDate();
            formattedDate = `${toPersianDigits(jDay)} ${jMonthName} ماه ${toPersianDigits(jYear)}`;
          }
        } else {
          const year = numericMatch[1];
          const monthIdx = Number(numericMatch[2]) - 1;
          const day = Number(numericMatch[3]);
          const monthName = PERSIAN_MONTHS[monthIdx];
          if (monthName) {
            formattedDate = `${toPersianDigits(day)} ${monthName} ماه ${toPersianDigits(year)}`;
          }
        }
      }
      if (!formattedDate) {
        formattedDate = toPersianDigits(trimmed);
      }
    }
  } else if (publishedDate?.trim()) {
    const parsed = moment(publishedDate);
    if (parsed.isValid()) {
      const year = parsed.jYear();
      const monthName = PERSIAN_MONTHS[parsed.jMonth()] ?? '';
      const day = parsed.jDate();
      formattedDate = `${toPersianDigits(day)} ${monthName} ماه ${toPersianDigits(year)}`;
    }
  }

  const relativePart = formatRelativePersianTime(publishedDate);
  if (!formattedDate) return relativePart;
  return `${formattedDate} | ${relativePart}`;
}

export const CATEGORY_LABELS: Record<string, string> = {
  irangardi: 'ایرانگردی',
  jahangardi: 'جهانگردی',
  tourgardi: 'تورگردی',
  eghamat: 'اقامت کشور',
  danestani: 'دانستنی سفر',
  mag: 'مجله گردشگری',
};

export const DEFAULT_BANNER_CATEGORIES: CategoryTab[] = [
  {
    id: 'all',
    title: 'همه مطالب',
    slug: '',
    description:
      'راهنماهای کاربردی، تحلیل تجربه و ایده‌هایی که دانسته‌ها را به خروجی حرفه‌ای تبدیل می‌کنند.',
  },
  {
    id: 'irangardi',
    title: 'ایرانگردی',
    slug: 'irangardi',
    description:
      'راهنماهای کاربردی، تحلیل تجربه و ایده‌هایی که دانسته‌ها را به خروجی حرفه‌ای تبدیل می‌کنند.',
    subcategories: [
      { id: 'north-iran', title: 'شمال و خزر', slug: 'north-iran' },
      { id: 'south-islands', title: 'جنوب و جزایر', slug: 'south-islands' },
      { id: 'historic-desert', title: 'شهرهای تاریخی و کویر', slug: 'historic-desert' },
      { id: 'west-capital', title: 'تهران و غرب کشور', slug: 'west-capital' },
      { id: 'isfahan-kashan', title: 'اصفهان و کاشان', slug: 'isfahan-kashan' },
      { id: 'shiraz-fars', title: 'شیراز و فارس', slug: 'shiraz-fars' },
      { id: 'kish-qeshm', title: 'کیش، قشم و هرمز', slug: 'kish-qeshm' },
      { id: 'mashhad-khorasan', title: 'مشهد و خراسان', slug: 'mashhad-khorasan' },
      { id: 'yazd-kerman', title: 'یزد، کرمان و کویر', slug: 'yazd-kerman' },
      { id: 'tabriz-azarbaijan', title: 'تبریز و آذربایجان', slug: 'tabriz-azarbaijan' },
      { id: 'kurdistan-zagros', title: 'کردستان و زاگرس', slug: 'kurdistan-zagros' },
      { id: 'chabahar-makran', title: 'چابهار و مکران', slug: 'chabahar-makran' },
      { id: 'bushehr-khuzestan', title: 'بوشهر و جنوب غربی', slug: 'bushehr-khuzestan' },
      { id: 'lorestan-nature', title: 'لرستان و آبشارها', slug: 'lorestan-nature' },
    ],
  },
  {
    id: 'jahangardi',
    title: 'جهانگردی',
    slug: 'jahangardi',
    description:
      'معرفی مقاصد دیدنی جهان، بهترین هتل‌های بین‌المللی و نکات کاربردی برنامه‌ریزی سفر خارجی.',
    subcategories: [
      { id: 'turkey-mediterranean', title: 'ترکیه و مدیترانه', slug: 'turkey-mediterranean' },
      { id: 'dubai-gulf', title: 'دبی و خلیج فارس', slug: 'dubai-gulf' },
      { id: 'caucasus-neighbors', title: 'قفقاز و همسایه‌ها', slug: 'caucasus-neighbors' },
      { id: 'europe-asia', title: 'اروپا و آسیا', slug: 'europe-asia' },
    ],
  },
  {
    id: 'tourgardi',
    title: 'تورگردی',
    slug: 'tourgardi',
    description:
      'تجربه تورهای داخلی و خارجی، زمان مناسب سفر و راهنمای انتخاب بهترین برنامه سفر.',
    subcategories: [
      { id: 'domestic-rail-tours', title: 'تورهای داخلی و ریلی', slug: 'domestic-rail-tours' },
      { id: 'international-tours', title: 'تورهای خارجی و فصلی', slug: 'international-tours' },
      { id: 'nature-desert-tours', title: 'طبیعت‌گردی و کویر', slug: 'nature-desert-tours' },
    ],
  },
  {
    id: 'eghamat',
    title: 'اقامت کشور',
    slug: 'eghamat',
    description:
      'بررسی و معرفی بهترین هتل‌ها، اقامتگاه‌های بوم‌گردی و بوتیک‌هتل‌های منتخب ایران.',
    subcategories: [
      { id: 'luxury-hotels', title: 'هتل‌های لوکس و ۵ ستاره', slug: 'luxury-hotels' },
      { id: 'boutique-ecolodge', title: 'بوتیک‌هتل و بوم‌گردی', slug: 'boutique-ecolodge' },
      { id: 'beach-apartments', title: 'ساحلی، آپارتمان و اقتصادی', slug: 'beach-apartments' },
    ],
  },
];

function extractSubcategoriesFromRaw(
  rawChildren: unknown,
): SubcategoryTab[] {
  if (!Array.isArray(rawChildren)) return [];
  return rawChildren
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((child, idx) => {
      const nestedChildren = extractSubcategoriesFromRaw(
        child.children ?? child.subcategories ?? child.sub_categories,
      );
      return {
        id: String(child.id ?? child.slug ?? `sub-${idx}`),
        title: String(child.title ?? child.name ?? 'زیرمجموعه'),
        slug: String(child.slug ?? child.id ?? `sub-${idx}`),
        description:
          typeof child.description === 'string' && child.description.trim()
            ? child.description.trim()
            : undefined,
        articleCount:
          typeof child.articles_count === 'number'
            ? child.articles_count
            : typeof child.article_count === 'number'
              ? child.article_count
              : undefined,
        children: nestedChildren.length > 0 ? nestedChildren : undefined,
      };
    });
}

export function findCategoryPathBySlugs(
  tabs: CategoryTab[],
  categorySlug: string,
  subcategorySlug: string,
  childSlug = '',
): {
  parentTab: CategoryTab | null;
  subcategoryTab: SubcategoryTab | null;
  childTab: SubcategoryTab | null;
} {
  if (!categorySlug && !subcategorySlug && !childSlug) {
    return { parentTab: null, subcategoryTab: null, childTab: null };
  }

  const directParent = tabs.find(
    (tab) => tab.slug === categorySlug && tab.slug !== '',
  );
  if (directParent) {
    const subMatch = subcategorySlug
      ? directParent.subcategories?.find((sub) => sub.slug === subcategorySlug) ??
        null
      : null;

    if (subMatch) {
      const childMatch = childSlug
        ? subMatch.children?.find((ch) => ch.slug === childSlug) ?? null
        : null;
      return {
        parentTab: directParent,
        subcategoryTab: subMatch,
        childTab: childMatch,
      };
    }

    if (childSlug) {
      for (const sub of directParent.subcategories ?? []) {
        const childMatch = sub.children?.find((ch) => ch.slug === childSlug);
        if (childMatch) {
          return {
            parentTab: directParent,
            subcategoryTab: sub,
            childTab: childMatch,
          };
        }
      }
    }

    return { parentTab: directParent, subcategoryTab: null, childTab: null };
  }

  for (const tab of tabs) {
    for (const sub of tab.subcategories ?? []) {
      if (sub.slug === subcategorySlug || sub.slug === categorySlug) {
        const childMatch = childSlug
          ? sub.children?.find((ch) => ch.slug === childSlug) ?? null
          : null;
        return {
          parentTab: tab,
          subcategoryTab: sub,
          childTab: childMatch,
        };
      }
      const matchedChild = sub.children?.find(
        (ch) =>
          (childSlug && ch.slug === childSlug) ||
          (subcategorySlug && ch.slug === subcategorySlug) ||
          (categorySlug && ch.slug === categorySlug),
      );
      if (matchedChild) {
        return {
          parentTab: tab,
          subcategoryTab: sub,
          childTab: matchedChild,
        };
      }
    }
  }

  return { parentTab: null, subcategoryTab: null, childTab: null };
}

/**
 * نرمال‌سازی ساختار درختی دسته‌بندی‌ها از پاسخ بک‌اند
 * پشتیبانی همزمان از فرمت تودرتو (children / subcategories) و مسطح (parent / parent_id)
 */
export function normalizeApiCategoriesTree(
  rawList: Array<Record<string, unknown>>,
): CategoryTab[] {
  if (!Array.isArray(rawList) || rawList.length === 0) return [];

  const hasParentField = rawList.some(
    (item) =>
      item.parent !== undefined &&
      item.parent !== null &&
      item.parent !== '',
  );

  if (hasParentField) {
    const parentNodes: CategoryTab[] = [];
    const byId = new Map<string, CategoryTab>();

    for (let i = 0; i < rawList.length; i++) {
      const cat = rawList[i];
      const isChild =
        cat.parent !== undefined && cat.parent !== null && cat.parent !== '';
      if (!isChild) {
        const node: CategoryTab = {
          id: String(cat.id ?? cat.slug ?? i),
          title: String(cat.title ?? cat.name ?? 'دسته‌بندی'),
          slug: String(cat.slug ?? cat.id ?? i),
          description:
            typeof cat.description === 'string' && cat.description.trim()
              ? cat.description.trim()
              : undefined,
          articleCount:
            typeof cat.articles_count === 'number'
              ? cat.articles_count
              : typeof cat.article_count === 'number'
                ? cat.article_count
                : undefined,
          subcategories: extractSubcategoriesFromRaw(
            cat.children ?? cat.subcategories ?? cat.sub_categories,
          ),
        };
        parentNodes.push(node);
        byId.set(String(cat.id ?? node.slug), node);
        byId.set(node.slug, node);
      }
    }

    for (let i = 0; i < rawList.length; i++) {
      const cat = rawList[i];
      const parentVal = cat.parent;
      if (parentVal !== undefined && parentVal !== null && parentVal !== '') {
        const parentKey =
          typeof parentVal === 'object'
            ? String(
                (parentVal as Record<string, unknown>).id ??
                  (parentVal as Record<string, unknown>).slug ??
                  '',
              )
            : String(parentVal);
        const targetParent = byId.get(parentKey);
        const sub: SubcategoryTab = {
          id: String(cat.id ?? cat.slug ?? `sub-${i}`),
          title: String(cat.title ?? cat.name ?? 'زیرمجموعه'),
          slug: String(cat.slug ?? cat.id ?? `sub-${i}`),
          description:
            typeof cat.description === 'string' && cat.description.trim()
              ? cat.description.trim()
              : undefined,
          articleCount:
            typeof cat.articles_count === 'number'
              ? cat.articles_count
              : typeof cat.article_count === 'number'
                ? cat.article_count
                : undefined,
        };
        if (targetParent) {
          targetParent.subcategories = [
            ...(targetParent.subcategories ?? []),
            sub,
          ];
        }
      }
    }

    if (parentNodes.length > 0) {
      return parentNodes;
    }
  }

  return rawList.map((cat, idx): CategoryTab => {
    const subs = extractSubcategoriesFromRaw(
      cat.children ?? cat.subcategories ?? cat.sub_categories,
    );
    return {
      id: String(cat.id ?? cat.slug ?? idx),
      title: String(cat.title ?? cat.name ?? 'دسته‌بندی'),
      slug: String(cat.slug ?? cat.id ?? idx),
      description:
        typeof cat.description === 'string' && cat.description.trim()
          ? cat.description.trim()
          : undefined,
      articleCount:
        typeof cat.articles_count === 'number'
          ? cat.articles_count
          : typeof cat.article_count === 'number'
            ? cat.article_count
            : undefined,
      subcategories: subs.length > 0 ? subs : undefined,
    };
  });
}

export function mapApiEngagingArticle(
  raw: Record<string, unknown>,
  index: number,
): EngagingBlogItem {
  const slug = String(raw.slug ?? `engaging-article-${index + 1}`);
  const title = String(raw.title ?? 'مقاله گردشگری زروان تریپ');
  const summary = String(
    raw.summary ??
      raw.description ??
      'مطالعه راهنمای کامل سفر، معرفی جاذبه‌های دیدنی و بهترین گزینه‌های اقامت در مجله گردشگری زروان تریپ.',
  );

  const rawCategory = raw.category as
    | { title?: string; slug?: string; parent?: { title?: string; slug?: string } }
    | string
    | undefined;
  const rawSubcategory = raw.subcategory as
    | { title?: string; slug?: string }
    | string
    | undefined;
  const tags = Array.isArray(raw.tags)
    ? (raw.tags as Array<{ title?: string }>)
    : [];

  const parentCatObj =
    typeof rawCategory === 'object' && rawCategory?.parent
      ? rawCategory.parent
      : null;

  const categoryTitle =
    parentCatObj?.title ||
    (typeof rawCategory === 'object' && rawCategory?.title) ||
    (typeof raw.category_title === 'string' && raw.category_title) ||
    (typeof rawCategory === 'string' && rawCategory) ||
    tags[0]?.title ||
    'مجله گردشگری';

  const categorySlug =
    parentCatObj?.slug ||
    (typeof rawCategory === 'object' && rawCategory?.slug) ||
    undefined;

  const subcategoryTitle =
    (parentCatObj && typeof rawCategory === 'object' && rawCategory?.title) ||
    (typeof rawSubcategory === 'object' && rawSubcategory?.title) ||
    (typeof rawSubcategory === 'string' && rawSubcategory) ||
    undefined;

  const subcategorySlug =
    (parentCatObj && typeof rawCategory === 'object' && rawCategory?.slug) ||
    (typeof rawSubcategory === 'object' && rawSubcategory?.slug) ||
    undefined;

  const rawPublishedDate =
    typeof raw.published_date === 'string' ? raw.published_date : null;
  const parsedTimestamp = rawPublishedDate ? Date.parse(rawPublishedDate) : NaN;

  return {
    id: String(raw.id ?? slug),
    title,
    slug,
    summary,
    image: normalizeBlogImageUrl(
      typeof raw.thumbnail === 'string'
        ? raw.thumbnail
        : typeof raw.image === 'string'
          ? raw.image
          : null,
    ),
    dateNumeric: formatNumericJalaliDate(
      typeof raw.published_date_jalali === 'string'
        ? raw.published_date_jalali
        : null,
      rawPublishedDate,
    ),
    publishedTimestamp: Number.isFinite(parsedTimestamp)
      ? parsedTimestamp
      : undefined,
    categoryTitle,
    categorySlug,
    subcategoryTitle,
    subcategorySlug,
  };
}

export const DEFAULT_ENGAGING_BLOGS: EngagingBlogItem[] = [
  // جهانگردی (16 مقاله)
  {
    id: 'jahangardi-1',
    title: 'بهترین هتل های آنتالیا در ترکیه',
    slug: 'famous-hotels-antalya-turkey',
    summary:
      'آشنایی با پرطرفدارترین هتل‌های پنج ستاره و ریزورت‌های ساحلی آنتالیا با خدمات آل و یوآل، پارک‌های آبی اختصاصی، رستوران‌های بین‌المللی و دسترسی عالی به مراکز خرید و سواحل مدیترانه.',
    image: '/image/city/antalia.png',
    dateNumeric: '۱۴۰۳/۰۲/۲۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'ترکیه و مدیترانه',
    subcategorySlug: 'turkey-mediterranean',
  },
  {
    id: 'jahangardi-2',
    title: 'بهترین هتل برتر از لحاظ توریستی',
    slug: 'top-tourist-countries-to-visit',
    summary:
      'معرفی محبوب‌ترین مقاصد و هتل‌های گردشگری جهان از نظر مسافران بین‌المللی؛ مقایسه جاذبه‌های تاریخی، طبیعت منحصربه‌فرد، فرهنگ محلی و بهترین فصل سفر برای برنامه‌ریزی دقیق‌تر.',
    image: '/image/hotel/hotel-2.png',
    dateNumeric: '۱۴۰۳/۰۲/۲۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'اروپا و آسیا',
    subcategorySlug: 'europe-asia',
  },
  {
    id: 'jahangardi-3',
    title: 'بهترین محله‌ها برای رزرو هتل در استانبول',
    slug: 'best-istanbul-neighborhoods-for-hotels',
    summary:
      'مقایسه محله‌های تقسیم، سلطان احمد، شیشلی و کادیکوی استانبول از نظر دسترسی به مترو، مراکز خرید، جاذبه‌های تاریخی و تنوع هتل‌های لوکس و اقتصادی.',
    image: '/image/hotel/hotel-4.png',
    dateNumeric: '۱۴۰۳/۰۲/۱۹',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'ترکیه و مدیترانه',
    subcategorySlug: 'turkey-mediterranean',
  },
  {
    id: 'jahangardi-4',
    title: 'راهنمای سفر به دبی و انتخاب اقامتگاه مناسب',
    slug: 'dubai-travel-and-stay-guide',
    summary:
      'بررسی بهترین مناطق دبی برای اقامت خانوادگی و تفریحی، زمان مناسب سفر، جاذبه‌های مدرن و نکات کاربردی رزرو هتل‌های ساحلی و شهری در امارات.',
    image: '/image/background/hero-2.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۱۴',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'دبی و خلیج فارس',
    subcategorySlug: 'dubai-gulf',
  },
  {
    id: 'jahangardi-5',
    title: 'مقاصد بدون ویزا برای سفرهای خارجی ایرانیان',
    slug: 'visa-free-autumn-destinations',
    summary:
      'فهرست کامل کشورهای توریستی که با پاسپورت ایرانی بدون نیاز به دریافت ویزای قبلی امکان سفر به آن‌ها وجود دارد همراه با راهنمای بهترین زمان بازدید.',
    image: '/image/background/hero-1.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۱۲',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'قفقاز و همسایه‌ها',
    subcategorySlug: 'caucasus-neighbors',
  },
  {
    id: 'jahangardi-6',
    title: 'تفلیس یا باتومی؛ کدام شهر گرجستان برای سفر بهتر است؟',
    slug: 'tbilisi-vs-batumi-travel-comparison',
    summary:
      'مقایسه هزینه اقامت، جاذبه‌های معماری، تفریحات ساحلی و شرایط آب‌وهوایی تفلیس و باتومی برای انتخاب هوشمندانه در سفر به گرجستان.',
    image: '/image/background/hero-3.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۱۱',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'قفقاز و همسایه‌ها',
    subcategorySlug: 'caucasus-neighbors',
  },
  {
    id: 'jahangardi-7',
    title: 'نکات ضروری پیش از رزرو هتل در کشورهای اروپایی',
    slug: 'europe-hotel-booking-essential-tips',
    summary:
      'بررسی مالیات اقامت شهری، فاصله تا ایستگاه‌های مترو، استاندارد اندازه اتاق‌ها و قوانین ورود و خروج در هتل‌های محبوب پاریس، رم و بارسلونا.',
    image: '/image/hotel/hotel-3.png',
    dateNumeric: '۱۴۰۳/۰۲/۰۹',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'اروپا و آسیا',
    subcategorySlug: 'europe-asia',
  },
  {
    id: 'jahangardi-8',
    title: 'تجربه اقامت در ریزورت‌های لوکس مدیترانه و قبرس',
    slug: 'mediterranean-and-cyprus-luxury-resorts',
    summary:
      'آشنایی با هتل‌های ساحلی قبرس شمالی و سواحل مدیترانه با اسکله اختصاصی، تفریحات آبی و برنامه‌های خانوادگی در فصول گرم سال.',
    image: '/image/blog/kish_resort_1795580532648.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۰۷',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'ترکیه و مدیترانه',
    subcategorySlug: 'turkey-mediterranean',
  },
  {
    id: 'jahangardi-9',
    title: 'راهنمای کامل سفر به ایروان و دیدنی‌های ارمنستان',
    slug: 'yerevan-armenia-complete-travel-guide',
    summary:
      'معرفی میدان جمهوری، هزارپله کاسکاد، دریاچه سوان و بهترین هتل‌های مرکز شهر ایروان برای یک سفر کوتاه و خاطره‌انگیز.',
    image: '/image/hotel/hotel-1.png',
    dateNumeric: '۱۴۰۳/۰۲/۰۵',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'قفقاز و همسایه‌ها',
    subcategorySlug: 'caucasus-neighbors',
  },
  {
    id: 'jahangardi-10',
    title: 'بهترین مراکز خرید استانبول با دسترسی مستقیم به مترو',
    slug: 'istanbul-shopping-malls-metro-access',
    summary:
      'معرفی مال‌آف استانبول، ایستینیه پارک، جواهیر و وادی استانبول به همراه مسیرهای مترو و هتل‌های نزدیک به هر مرکز خرید.',
    image: '/image/city/antalia.png',
    dateNumeric: '۱۴۰۳/۰۲/۰۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'ترکیه و مدیترانه',
    subcategorySlug: 'turkey-mediterranean',
  },
  {
    id: 'jahangardi-11',
    title: 'سفر به کوالالامپور و جزیره لنکاوی در مالزی',
    slug: 'kuala-lumpur-and-langkawi-travel-guide',
    summary:
      'برنامه‌ریزی سفر به مالزی؛ از برج‌های دوقلوی پتروناس و غارهای باتو تا سواحل آرام لنکاوی و هتل‌های استوایی.',
    image: '/image/blog/tourism_magazine_hero_1795580516177.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۰۱',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'اروپا و آسیا',
    subcategorySlug: 'europe-asia',
  },
  {
    id: 'jahangardi-12',
    title: 'بهترین هتل‌های آل‌اینکلوسیو بدروم و مارماریس',
    slug: 'best-all-inclusive-hotels-bodrum-marmaris',
    summary:
      'معرفی لوکس‌ترین اقامتگاه‌های ساحلی دریای اژه در بدروم و مارماریس برای علاقه‌مندان به آرامش، قایق‌سواری و تفریحات تابستانی.',
    image: '/image/hotel/hotel-4.png',
    dateNumeric: '۱۴۰۳/۰۱/۲۹',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'ترکیه و مدیترانه',
    subcategorySlug: 'turkey-mediterranean',
  },
  {
    id: 'jahangardi-13',
    title: 'راهنمای سفر به مسقط و جاذبه‌های طبیعی عمان',
    slug: 'muscat-oman-nature-and-hotels-guide',
    summary:
      'آشنایی با وادی شاب، بازار مطرح، مسجد سلطان قابوس و هتل‌های آرام و مجلل مسقط برای سفرهای خانوادگی به عمان.',
    image: '/image/hotel/hotel-2.png',
    dateNumeric: '۱۴۰۳/۰۱/۲۶',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'دبی و خلیج فارس',
    subcategorySlug: 'dubai-gulf',
  },
  {
    id: 'jahangardi-14',
    title: 'تجربه سفر به باکو و شناخت جاذبه‌های مدرن آذربایجان',
    slug: 'baku-azerbaijan-modern-attractions-guide',
    summary:
      'از شهر قدیمی ایچری‌شهر تا مرکز حیدر علی‌اف و بلوار ساحلی خزر؛ معرفی بهترین مناطق اقامت در پایتخت آذربایجان.',
    image: '/image/background/hero-2.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۲۲',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'قفقاز و همسایه‌ها',
    subcategorySlug: 'caucasus-neighbors',
  },
  {
    id: 'jahangardi-15',
    title: 'بهترین فصل سفر به تایلند و مقایسه پوکت و پاتایا',
    slug: 'best-season-thailand-phuket-vs-pattaya',
    summary:
      'بررسی آب‌وهوای موسمی تایلند، انتخاب میان جزایر آرام پوکت و تفریحات پرانرژی پاتایا و معرفی ریزورت‌های ساحلی منتخب.',
    image: '/image/city/hormozgan.png',
    dateNumeric: '۱۴۰۳/۰۱/۱۹',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'اروپا و آسیا',
    subcategorySlug: 'europe-asia',
  },
  {
    id: 'jahangardi-16',
    title: 'راهنمای رزرو هتل‌های لوکس دوحه در قطر',
    slug: 'luxury-hotels-guide-doha-qatar',
    summary:
      'مروری بر هتل‌های خلیج غربی، سوق واقف و مروارید قطر همراه با نکات حمل‌ونقل و دیدنی‌های مدرن دوحه.',
    image: '/image/hotel/hotel-3.png',
    dateNumeric: '۱۴۰۳/۰۱/۱۵',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
    subcategoryTitle: 'دبی و خلیج فارس',
    subcategorySlug: 'dubai-gulf',
  },

  // ایرانگردی (16 مقاله)
  {
    id: 'irangardi-1',
    title: 'بهترین هتل های اصفهان',
    slug: 'isfahan-historical-tourist-attractions',
    summary:
      'سفر به نصف جهان و گشت‌وگذار در عمارت‌های صفوی، میدان نقش جهان، کاخ چهلستون، پل‌های تاریخی زاینده‌رود و معرفی بهترین هتل‌های سنتی و مدرن برای اقامتی دلپذیر در اصفهان.',
    image: '/image/blog/shiraz_garden_hotel_1795580545644.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۲۳',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'اصفهان و کاشان',
    subcategorySlug: 'isfahan-kashan',
  },
  {
    id: 'irangardi-2',
    title: 'بهترین هتل کیش کجاست ؟',
    slug: 'best-kish-resort-stay-guide',
    summary:
      'بررسی کامل لوکس‌ترین اقامتگاه‌ها و هتل‌های ساحلی جزیره کیش با دسترسی مستقیم به خلیج فارس، اسکله‌های تفریحی، امکانات کامل ورزشی و فضای آرام برای یک سفر خاطره‌انگیز.',
    image: '/image/blog/kish_resort_1795580532648.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۲۳',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'کیش، قشم و هرمز',
    subcategorySlug: 'kish-qeshm',
  },
  {
    id: 'irangardi-3',
    title: 'راهنمای جامع سفر به باغ شهر شیراز',
    slug: 'shiraz-travel-and-gardens-guide',
    summary:
      'معرفی دیدنی‌های بهاری و تاریخی شیراز از حافظیه و باغ ارم تا مسجد نصیرالملک و تخت جمشید، همراه با پیشنهاد بهترین زمان بازدید و مسیرهای گردشگری.',
    image: '/image/city/shiraz.png',
    dateNumeric: '۱۴۰۳/۰۲/۲۰',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'شیراز و فارس',
    subcategorySlug: 'shiraz-fars',
  },
  {
    id: 'irangardi-4',
    title: 'سفر به قشم و بازدید از شگفتی‌های خلیج فارس',
    slug: 'qeshm-island-wonders-travel-guide',
    summary:
      'آشنایی با دره ستارگان، جنگل حرا، تنگه چاهکو و جزایر ناز در قشم؛ نکات مهم حمل‌ونقل، خرید و انتخاب اقامتگاه‌های بوم‌گردی اصیل در جزیره.',
    image: '/image/city/hormozgan.png',
    dateNumeric: '۱۴۰۳/۰۲/۱۶',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'جنوب و جزایر',
    subcategorySlug: 'south-islands',
  },
  {
    id: 'irangardi-5',
    title: 'گشت‌وگذار در کویرهای رویایی ایران و اقامتگاه‌های یزد',
    slug: 'iran-desert-and-yazd-ecolodge-guide',
    summary:
      'معرفی بافت تاریخی یزد، باغ دولت‌آباد، کویر مصر و کاروانسراهای سنتی کویر مرنجاب با تجربه‌ای متفاوت از رصد ستارگان در آسمان شب.',
    image: '/image/hotel/hotel-1.png',
    dateNumeric: '۱۴۰۳/۰۲/۱۴',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'یزد، کرمان و کویر',
    subcategorySlug: 'yazd-kerman',
  },
  {
    id: 'irangardi-6',
    title: 'بهترین مسیرهای طبیعت‌گردی در جنگل‌های گیلان و مازندران',
    slug: 'northern-iran-spring-forest-routes',
    summary:
      'معرفی ییلاقات ماسال، اولسبلنگاه، جنگل ابر شاهرود و مسیر اسالم به خلخال به همراه بهترین اقامتگاه‌های جنگلی شمال کشور.',
    image: '/image/city/rasht.png',
    dateNumeric: '۱۴۰۳/۰۲/۱۱',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'شمال و خزر',
    subcategorySlug: 'north-iran',
  },
  {
    id: 'irangardi-7',
    title: 'راهنمای سفر به مشهد و مکان‌های دیدنی اطراف شهر',
    slug: 'mashhad-travel-and-surrounding-sights',
    summary:
      'علاوه بر زیارت حرم مطهر رضوی، با طرقبه، شاندیز، آرامگاه فردوسی در توس و ییلاقات کوهستانی اطراف مشهد آشنا شوید.',
    image: '/image/city/mashhad.png',
    dateNumeric: '۱۴۰۳/۰۲/۰۸',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'مشهد و خراسان',
    subcategorySlug: 'mashhad-khorasan',
  },
  {
    id: 'irangardi-8',
    title: 'جاذبه‌های تاریخی و عمارت‌های دیدنی کاشان',
    slug: 'kashan-historic-houses-and-gardens',
    summary:
      'بازدید از باغ فین، خانه بروجردی‌ها، خانه طباطبایی‌ها و حمام سلطان امیر احمد در شهر گل و گلاب؛ پیشنهادی عالی برای سفر آخر هفته.',
    image: '/image/blog/shiraz_garden_hotel_1795580545644.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۰۵',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'شهرهای تاریخی و کویر',
    subcategorySlug: 'historic-desert',
  },
  {
    id: 'irangardi-9',
    title: 'تبریزگردی و شناخت بازار بزرگ و کندوان',
    slug: 'tabriz-grand-bazaar-and-kandovan-guide',
    summary:
      'گشتی در بازار تاریخی ثبت‌جهانی تبریز، ائل‌گلی، مسجد کبود و روستای صخره‌ای کندوان به همراه بهترین هتل‌های شهر اولین‌ها.',
    image: '/image/city/tehran.png',
    dateNumeric: '۱۴۰۳/۰۲/۰۲',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'تبریز و آذربایجان',
    subcategorySlug: 'tabriz-azarbaijan',
  },
  {
    id: 'irangardi-10',
    title: 'شگفتی‌های چابهار و سواحل مکران در پاییز و زمستان',
    slug: 'chabahar-makran-coast-winter-guide',
    summary:
      'آشنایی با کوه‌های مریخی، تالاب صورتی لیپار، خلیج گواتر و اسکله بریس در چابهار، مقصدی چهاربهاره در جنوب شرق ایران.',
    image: '/image/city/hormozgan.png',
    dateNumeric: '۱۴۰۳/۰۱/۲۹',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'چابهار و مکران',
    subcategorySlug: 'chabahar-makran',
  },
  {
    id: 'irangardi-11',
    title: 'بوشهرگردی؛ بافت تاریخی و ساحل خلیج فارس',
    slug: 'bushehr-historic-quarter-and-hotels',
    summary:
      'تجربه قدم‌زدن در عمارت‌های قدیمی بوشهر با معماری بومی جنوب، موسیقی محلی، غذاهای دریایی و هتل‌های ساحلی آرام.',
    image: '/image/blog/kish_resort_1795580532648.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۲۵',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'بوشهر و جنوب غربی',
    subcategorySlug: 'bushehr-khuzestan',
  },
  {
    id: 'irangardi-12',
    title: 'سفر به کرمان و دیدار از کلوت‌های شگفت‌انگیز شهداد',
    slug: 'kerman-shahdad-kaluts-and-bagh-shazdeh',
    summary:
      'برنامه‌ریزی سفر به باغ شازده ماهان، مجموعه گنجعلی‌خان و کویر لوت با تجربه اقامت در بومگردی‌های کویری کرمان.',
    image: '/image/background/hero-1.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۲۱',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'یزد، کرمان و کویر',
    subcategorySlug: 'yazd-kerman',
  },
  {
    id: 'irangardi-13',
    title: 'کردستان و روستای پلکانی اورامانات در فصل بهار',
    slug: 'kurdistan-uramant-and-palangan-guide',
    summary:
      'مسیری رویایی در دل کوهستان‌های زاگرس؛ آشنایی با روستای پالنگان، اورامان تخت، دریاچه زریوار مریوان و آداب مهمان‌نوازی محلی.',
    image: '/image/city/rasht.png',
    dateNumeric: '۱۴۰۳/۰۱/۱۸',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'کردستان و زاگرس',
    subcategorySlug: 'kurdistan-zagros',
  },
  {
    id: 'irangardi-14',
    title: 'تهران‌گردی؛ موزه‌ها، کاخ‌های تاریخی و بام‌های شهر',
    slug: 'tehran-museums-palaces-and-viewpoints',
    summary:
      'معرفی کاخ گلستان، سعدآباد، نیاوران، باغ فردوس، پل طبیعت و مسیرهای دربند و توچال برای گشت‌وگذار فرهنگی در پایتخت.',
    image: '/image/city/tehran.png',
    dateNumeric: '۱۴۰۳/۰۱/۱۴',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'تهران و غرب کشور',
    subcategorySlug: 'west-capital',
  },
  {
    id: 'irangardi-15',
    title: 'لرستان، سرزمین آبشارهای خروشان و دره‌های سرسبز',
    slug: 'lorestan-waterfalls-and-falak-ol-aflak',
    summary:
      'بازدید از آبشار بیشه، آبشار نوژیان، قلعه فلک‌الافلاک خرم‌آباد و تنگه شیرز در فصل بهار و تابستان.',
    image: '/image/background/hero-3.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۱۰',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'لرستان و آبشارها',
    subcategorySlug: 'lorestan-nature',
  },
  {
    id: 'irangardi-16',
    title: 'سفر به جزیره هرمز و تماشای خاک‌های رنگارنگ خلیج فارس',
    slug: 'hormuz-island-rainbow-valley-travel',
    summary:
      'راهنمای کامل گشت‌وگذار در دره مجسمه‌ها، ساحل سرخ، الهه نمک و قلعه پرتغالی‌ها در جزیره هنری هرمز.',
    image: '/image/blog/tourism_magazine_hero_1795580516177.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۰۶',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
    subcategoryTitle: 'کیش، قشم و هرمز',
    subcategorySlug: 'kish-qeshm',
  },

  // تورگردی (16 مقاله)
  {
    id: 'tourgardi-1',
    title: 'راهنمای انتخاب تور مناسب برای سفرهای فصلی',
    slug: 'how-to-choose-best-seasonal-tour',
    summary:
      'نکات کلیدی در بررسی خدمات تورهای هوایی و زمینی، انتخاب پرواز، موقعیت مکانی هتل، لیدر تخصصی و بیمه مسافرتی برای داشتن سفری بی‌دغدغه.',
    image: '/image/background/hero-1.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۲۲',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'تورهای خارجی و فصلی',
    subcategorySlug: 'international-tours',
  },
  {
    id: 'tourgardi-2',
    title: 'تفاوت تورهای لحظه آخری و رزرو زودهنگام چیست؟',
    slug: 'last-minute-vs-early-booking-tours',
    summary:
      'مقایسه کامل هزینه‌ها، تنوع هتل‌ها و محدودیت‌های تورهای لحظه آخری با تورهای چارتر و برنامه‌ریزی‌شده تا بهترین تصمیم را متناسب با بودجه خود بگیرید.',
    image: '/image/background/hero-3.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۱۸',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'تورهای خارجی و فصلی',
    subcategorySlug: 'international-tours',
  },
  {
    id: 'tourgardi-3',
    title: 'بهترین تورهای طبیعت‌گردی بهاره در شمال ایران',
    slug: 'spring-nature-tours-northern-iran',
    summary:
      'معرفی مسیرهای بکر جنگلی و ییلاقات گیلان و مازندران در تورهای چندروزه طبیعت‌گردی؛ از ماسال و سوباتان تا آبشارهای سرسبز منطقه.',
    image: '/image/city/rasht.png',
    dateNumeric: '۱۴۰۳/۰۲/۱۲',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'طبیعت‌گردی و کویر',
    subcategorySlug: 'nature-desert-tours',
  },
  {
    id: 'tourgardi-4',
    title: 'چک‌لیست وسایل ضروری پیش از حرکت در تورهای گروهی',
    slug: 'group-tour-essential-packing-checklist',
    summary:
      'فهرست کامل مدارک، لوازم شخصی، تجهیزات سبک سفر و نکات هماهنگی در تورهای داخلی و خارجی تا هیچ جزئیاتی را از قلم نیندازید.',
    image: '/image/blog/tourism_magazine_hero_1795580516177.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۰۹',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'طبیعت‌گردی و کویر',
    subcategorySlug: 'nature-desert-tours',
  },
  {
    id: 'tourgardi-5',
    title: 'شرایط بیمه مسافرتی و قوانین کنسلی در تورهای هوایی',
    slug: 'travel-insurance-and-cancellation-in-tours',
    summary:
      'بررسی پوشش‌های بیمه درمانی سفرهای خارجی، مدارک خسارت پرواز و ضوابط استرداد بلیط و هتل در تورهای چارتری و سیستمی.',
    image: '/image/hotel/hotel-2.png',
    dateNumeric: '۱۴۰۳/۰۲/۰۶',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'تورهای خارجی و فصلی',
    subcategorySlug: 'international-tours',
  },
  {
    id: 'tourgardi-6',
    title: 'تجربه تورهای ریلی لوکس و قطارهای پنج‌ستاره ایران',
    slug: 'luxury-rail-tours-in-iran',
    summary:
      'سفر راحت و ایمن با قطارهای فدک، زندگی و غزال در مسیرهای مشهد، شیراز و یزد؛ بررسی خدمات پذیرایی، کوپه‌های خانوادگی و پکیج هتل.',
    image: '/image/city/mashhad.png',
    dateNumeric: '۱۴۰۳/۰۲/۰۴',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'تورهای داخلی و ریلی',
    subcategorySlug: 'domestic-rail-tours',
  },
  {
    id: 'tourgardi-7',
    title: 'راهنمای تورهای ترکیبی کیش و قشم در نیمه دوم سال',
    slug: 'kish-qeshm-combined-tours-guide',
    summary:
      'چگونه در یک سفر از هر دو جزیره زیبای کیش و قشم دیدن کنیم؟ بررسی پروازهای رابط، کشتی‌های مسافربری و تقسیم روزهای اقامت.',
    image: '/image/city/hormozgan.png',
    dateNumeric: '۱۴۰۳/۰۲/۰۱',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'تورهای داخلی و ریلی',
    subcategorySlug: 'domestic-rail-tours',
  },
  {
    id: 'tourgardi-8',
    title: 'چگونه از خدمات کامل لیدر و گشت شهری در تور استفاده کنیم؟',
    slug: 'making-most-of-guided-city-tours',
    summary:
      'نکات هماهنگی برنامه‌های گشت اختیاری و رایگان، زمان‌بندی دقیق ترانسفر فرودگاهی و بهره‌مندی از راهنمایی تورلیدرهای مجرب.',
    image: '/image/city/shiraz.png',
    dateNumeric: '۱۴۰۳/۰۱/۲۸',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'تورهای داخلی و ریلی',
    subcategorySlug: 'domestic-rail-tours',
  },
  {
    id: 'tourgardi-9',
    title: 'تورهای کویرنوردی و کمپینگ ایمن در کویر مصر و متین‌آباد',
    slug: 'desert-safari-and-camping-tours-iran',
    summary:
      'بهترین ماه‌های سال برای سفر به کویر، تجهیزات لازم شب‌مانی، شترسواری و اقامت در کمپ‌های بومگردی استاندارد.',
    image: '/image/hotel/hotel-1.png',
    dateNumeric: '۱۴۰۳/۰۱/۲۴',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'طبیعت‌گردی و کویر',
    subcategorySlug: 'nature-desert-tours',
  },
  {
    id: 'tourgardi-10',
    title: 'مزایای تورهای اقساطی و رزرو گروهی برای شرکت‌ها',
    slug: 'corporate-group-tours-benefits',
    summary:
      'برنامه‌ریزی سفرهای انگیزشی و همایشی برای تیم‌ها و سازمان‌ها با نرخ‌های ویژه هتل، بلیط پرواز و پشتیبانی اختصاصی.',
    image: '/image/city/tehran.png',
    dateNumeric: '۱۴۰۳/۰۱/۲۰',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'تورهای داخلی و ریلی',
    subcategorySlug: 'domestic-rail-tours',
  },
  {
    id: 'tourgardi-11',
    title: 'راهنمای تورهای یک‌روزه اطراف تهران در پایان هفته',
    slug: 'one-day-weekend-tours-around-tehran',
    summary:
      'معرفی مقاصد نزدیک و جذاب مانند فیروزکوه، تنگه واشی، کردان، طالقان و ابیانه برای فرار از شلوغی شهر در روزهای تعطیل.',
    image: '/image/background/hero-2.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۱۷',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'طبیعت‌گردی و کویر',
    subcategorySlug: 'nature-desert-tours',
  },
  {
    id: 'tourgardi-12',
    title: 'نکات رزرو تور ترکیه در ایام نمایشگاه‌ها و حراج‌های فصلی',
    slug: 'turkey-tours-during-seasonal-sales',
    summary:
      'زمان‌بندی دقیق حراج‌های برندهای استانبول و آنتالیا و روش پیدا کردن مناسب‌ترین ترکیب پرواز و هتل در روزهای پرمتقاضی.',
    image: '/image/city/antalia.png',
    dateNumeric: '۱۴۰۳/۰۱/۱۳',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'تورهای خارجی و فصلی',
    subcategorySlug: 'international-tours',
  },
  {
    id: 'tourgardi-13',
    title: 'تفاوت پروازهای اکونومی و بیزنس کلاس در تورهای خارجی',
    slug: 'economy-vs-business-class-international-tours',
    summary:
      'مقایسه امکانات صندلی، میزان بار مجاز، پذیرایی و دسترسی به لانژ فرودگاهی برای مسافران تورهای طولانی‌مدت.',
    image: '/image/hotel/hotel-3.png',
    dateNumeric: '۱۴۰۳/۰۱/۱۱',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'تورهای خارجی و فصلی',
    subcategorySlug: 'international-tours',
  },
  {
    id: 'tourgardi-14',
    title: 'راهنمای تورهای زیارتی و اقامت در بهترین هتل‌های مشهد',
    slug: 'pilgrimage-tours-and-mashhad-hotels-guide',
    summary:
      'انتخاب تور هوایی یا ریلی به مشهد مقدس همراه با اقامت در هتل‌های منوی بوفه و فاصله کوتاه تا ورودی‌های حرم مطهر.',
    image: '/image/city/mashhad.png',
    dateNumeric: '۱۴۰۳/۰۱/۰۸',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'تورهای داخلی و ریلی',
    subcategorySlug: 'domestic-rail-tours',
  },
  {
    id: 'tourgardi-15',
    title: 'تجربه تورهای فرهنگی و عکاسی در یزد و شیراز',
    slug: 'cultural-photography-tours-yazd-shiraz',
    summary:
      'سفر با تمرکز بر شناخت معماری اصیل ایرانی، کارگاه‌های صنایع‌دستی و انتخاب بهترین ساعت نوری برای عکاسی از آثار تاریخی.',
    image: '/image/blog/shiraz_garden_hotel_1795580545644.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۰۵',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'طبیعت‌گردی و کویر',
    subcategorySlug: 'nature-desert-tours',
  },
  {
    id: 'tourgardi-16',
    title: 'آشنایی با تورهای تفریحی کیش و ورزش‌های دریایی',
    slug: 'kish-recreation-tours-water-sports',
    summary:
      'از غواصی و پاراسل تا کشتی‌های تفریحی و پارک‌های آبی؛ چطور در تور کیش بیشترین تخفیف تفریحات را بگیریم؟',
    image: '/image/blog/kish_resort_1795580532648.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۰۲',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
    subcategoryTitle: 'تورهای داخلی و ریلی',
    subcategorySlug: 'domestic-rail-tours',
  },

  // اقامت کشور (16 مقاله)
  {
    id: 'eghamat-1',
    title: 'بهترین هتل‌های پنج ستاره تهران با دسترسی عالی',
    slug: 'best-five-star-hotels-tehran',
    summary:
      'بررسی امکانات اقامتی، سالن‌های همایش، رستوران‌ها و موقعیت مکانی برترین هتل‌های پایتخت برای سفرهای کاری و خانوادگی در تهران.',
    image: '/image/city/tehran.png',
    dateNumeric: '۱۴۰۳/۰۲/۲۱',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'هتل‌های لوکس و ۵ ستاره',
    subcategorySlug: 'luxury-hotels',
  },
  {
    id: 'eghamat-2',
    title: 'هتل‌های نزدیک حرم مطهر با بالاترین رضایت مسافران',
    slug: 'top-rated-mashhad-hotels-near-shrine',
    summary:
      'مقایسه امکانات رفاهی، فاصله پیاده‌روی تا حرم مطهر، خدمات ترانسفر و کیفیت غذا در برگزیده‌ترین هتل‌های مشهد مقدس.',
    image: '/image/city/mashhad.png',
    dateNumeric: '۱۴۰۳/۰۲/۱۷',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'هتل‌های لوکس و ۵ ستاره',
    subcategorySlug: 'luxury-hotels',
  },
  {
    id: 'eghamat-3',
    title: 'تجربه اقامت در بوتیک‌هتل‌ها و خانه‌های تاریخی ایران',
    slug: 'traditional-boutique-hotels-in-iran',
    summary:
      'معرفی زیباترین اقامتگاه‌های سنتی یزد، کاشان، اصفهان و شیراز با حیاط مرکزی، حوض فیروزه‌ای و تلفیق معماری سنتی با امکانات مدرن.',
    image: '/image/hotel/hotel-1.png',
    dateNumeric: '۱۴۰۳/۰۲/۱۳',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'بوتیک‌هتل و بوم‌گردی',
    subcategorySlug: 'boutique-ecolodge',
  },
  {
    id: 'eghamat-4',
    title: 'نکات طلایی رزرو آنلاین هتل با تضمین بهترین قیمت',
    slug: 'golden-tips-online-hotel-booking',
    summary:
      'چگونه در زمان‌های اوج سفر بهترین اتاق را با مناسب‌ترین نرخ رزرو کنیم؟ بررسی قوانین کنسلی، مقایسه امتیاز مسافران و زمان مناسب رزرو هتل در زروان تریپ.',
    image: '/image/hotel/hotel-3.png',
    dateNumeric: '۱۴۰۳/۰۲/۱۰',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'ساحلی، آپارتمان و اقتصادی',
    subcategorySlug: 'beach-apartments',
  },
  {
    id: 'eghamat-5',
    title: 'مقایسه هتل‌آپارتمان‌ها و سوئیت‌های خانوادگی در شمال',
    slug: 'family-hotel-apartments-northern-iran',
    summary:
      'بررسی مزایای اقامت در هتل‌آپارتمان‌های مجهز رشت، رامسر، چالوس و نمک‌آبرود برای خانواده‌های پرجمعیت و اقامت‌های چندروزه.',
    image: '/image/city/rasht.png',
    dateNumeric: '۱۴۰۳/۰۲/۰۷',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'ساحلی، آپارتمان و اقتصادی',
    subcategorySlug: 'beach-apartments',
  },
  {
    id: 'eghamat-6',
    title: 'لوکس‌ترین باغ‌هتل‌های شیراز و اصفهان برای اقامت بهاره',
    slug: 'luxury-garden-hotels-shiraz-isfahan',
    summary:
      'معرفی هتل‌های مشرف به باغ‌های تاریخی شیراز و خیابان چهارباغ اصفهان همراه با بررسی خدمات اسپا، استخر و رستوران‌های سنتی.',
    image: '/image/blog/shiraz_garden_hotel_1795580545644.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۰۴',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'هتل‌های لوکس و ۵ ستاره',
    subcategorySlug: 'luxury-hotels',
  },
  {
    id: 'eghamat-7',
    title: 'بهترین هتل‌های ساحلی و تفریحی کیش برای سفر خانوادگی',
    slug: 'best-family-beach-hotels-kish',
    summary:
      'مقایسه اتاق‌های رو به دریا، دسترسی به مراکز خرید مریم و پردیس و خدمات ترانسفر رایگان فرودگاهی در برترین هتل‌های کیش.',
    image: '/image/blog/kish_resort_1795580532648.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۰۲',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'ساحلی، آپارتمان و اقتصادی',
    subcategorySlug: 'beach-apartments',
  },
  {
    id: 'eghamat-8',
    title: 'بومگردی‌های محبوب جنوب ایران در جزایر خلیج فارس',
    slug: 'popular-southern-iran-ecolodges',
    summary:
      'تجربه زندگی بومی با غذاهای خانگی، موسیقی محلی و معماری ساحلی در بهترین بومگردی‌های قشم، هنگام، هرمز و بندر کنگ.',
    image: '/image/city/hormozgan.png',
    dateNumeric: '۱۴۰۳/۰۱/۳۰',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'بوتیک‌هتل و بوم‌گردی',
    subcategorySlug: 'boutique-ecolodge',
  },
  {
    id: 'eghamat-9',
    title: 'هتل‌های فرودگاهی و دسترسی سریع به فرودگاه مهرآباد و امام خمینی',
    slug: 'tehran-airport-hotels-quick-access',
    summary:
      'راهنمای رزرو هتل برای مسافران ترانزیت، پروازهای سحرگاهی و ماموریت‌های کاری کوتاه‌مدت در تهران و حومه.',
    image: '/image/hotel/hotel-2.png',
    dateNumeric: '۱۴۰۳/۰۱/۲۷',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'ساحلی، آپارتمان و اقتصادی',
    subcategorySlug: 'beach-apartments',
  },
  {
    id: 'eghamat-10',
    title: 'بهترین هتل‌های پنج ستاره تبریز و اقامتگاه‌های شمال غرب',
    slug: 'best-five-star-hotels-tabriz-northwest',
    summary:
      'بررسی هتل‌های لوکس ائل‌گلی و مرکز شهر تبریز به همراه اقامتگاه‌های کوهستانی سرعین و اردبیل با آبگرم‌های درمانی.',
    image: '/image/hotel/hotel-4.png',
    dateNumeric: '۱۴۰۳/۰۱/۲۳',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'هتل‌های لوکس و ۵ ستاره',
    subcategorySlug: 'luxury-hotels',
  },
  {
    id: 'eghamat-11',
    title: 'راهنمای اقامت در هتل‌های اقتصادی باکیفیت در شهرهای بزرگ',
    slug: 'quality-budget-hotels-major-cities',
    summary:
      'معرفی هتل‌های ۳ و ۴ ستاره خوش‌قیمت در تهران، اصفهان، شیراز و مشهد که بالاترین توازن میان هزینه و کیفیت خدمات را ارائه می‌دهند.',
    image: '/image/background/hero-1.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۱۹',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'ساحلی، آپارتمان و اقتصادی',
    subcategorySlug: 'beach-apartments',
  },
  {
    id: 'eghamat-12',
    title: 'هتل‌های سنتی یزد با بادگیر و پشت‌بام مشرف به شهر تاریخی',
    slug: 'yazd-traditional-hotels-windcatchers',
    summary:
      'آشنایی با خانه‌های قاجاری و صفوی مرمت‌شده در یزد که امروز به زیباترین هتل‌های سنتی ایران تبدیل شده‌اند.',
    image: '/image/hotel/hotel-1.png',
    dateNumeric: '۱۴۰۳/۰۱/۱۵',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'بوتیک‌هتل و بوم‌گردی',
    subcategorySlug: 'boutique-ecolodge',
  },
  {
    id: 'eghamat-13',
    title: 'تفاوت اتاق‌های استاندارد، دلوکس و سوئیت رویال در هتل‌ها',
    slug: 'hotel-room-types-standard-deluxe-suite',
    summary:
      'پیش از رزرو اتاق، بدانید کدام تیپ اتاق از نظر متراژ، چشم‌انداز، امکانات نشیمن و ظرفیت نفر اضافه برای نیاز سفر شما مناسب‌تر است.',
    image: '/image/hotel/hotel-3.png',
    dateNumeric: '۱۴۰۳/۰۱/۱۲',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'هتل‌های لوکس و ۵ ستاره',
    subcategorySlug: 'luxury-hotels',
  },
  {
    id: 'eghamat-14',
    title: 'معرفی هتل‌ها و مجتمع‌های آب‌درمانی برتر سرعین',
    slug: 'sarein-spa-and-thermal-hotels-guide',
    summary:
      'بررسی بهترین هتل‌ها و سوئیت‌های مجهز به حوضچه‌های آبگرم طبیعی در شهر توریستی سرعین برای سفرهای سلامت و آرامش.',
    image: '/image/city/rasht.png',
    dateNumeric: '۱۴۰۳/۰۱/۰۹',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'ساحلی، آپارتمان و اقتصادی',
    subcategorySlug: 'beach-apartments',
  },
  {
    id: 'eghamat-15',
    title: 'اقامتگاه‌های جنگلی و کلبه‌های سوئیسی در مازندران',
    slug: 'forest-cabins-and-swiss-chalets-mazandaran',
    summary:
      'بهترین مناطق سوادکوه، کلاردشت، نمک‌آبرود و رامسر برای رزرو کلبه چوبی و اقامتگاه‌های امن وسط جنگل.',
    image: '/image/background/hero-3.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۰۵',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'بوتیک‌هتل و بوم‌گردی',
    subcategorySlug: 'boutique-ecolodge',
  },
  {
    id: 'eghamat-16',
    title: 'نکات مهم هنگام تحویل اتاق، نیم‌شارژ ورود و قوانین پذیرش هتل',
    slug: 'hotel-check-in-half-charge-and-rules',
    summary:
      'آشنایی با ساعت استاندارد چک‌این ۱۴:۰۰ و چک‌اوت ۱۲:۰۰، قوانین پذیرش کودکان، مدارک هویتی لازم و شرایط استفاده از نیم‌شارژ.',
    image: '/image/blog/tourism_magazine_hero_1795580516177.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۰۳',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
    subcategoryTitle: 'بوتیک‌هتل و بوم‌گردی',
    subcategorySlug: 'boutique-ecolodge',
  },

  // دانستنی سفر (4 مقاله)
  {
    id: 'danestani-1',
    title: 'قوانین بار و مدارک لازم برای پروازهای داخلی و خارجی',
    slug: 'flight-baggage-and-documents-rules',
    summary:
      'مروری جامع بر میزان بار مجاز، نکات حمل وسایل الکترونیکی، زمان حضور در فرودگاه و مدارک مورد نیاز پیش از سفر.',
    image: '/image/hotel/hotel-3.png',
    dateNumeric: '۱۴۰۳/۰۲/۱۱',
    categoryTitle: 'دانستنی سفر',
    categorySlug: 'danestani',
  },
  {
    id: 'danestani-2',
    title: 'چگونه از جریمه کنسلی هتل جلوگیری کنیم؟',
    slug: 'how-to-avoid-hotel-cancellation-fees',
    summary:
      'آشنایی با اتاق‌های قابل استرداد و غیرقابل استرداد، مهلت اعلام کنسلی و روش تغییر تاریخ رزرو بدون پرداخت جریمه سنگین.',
    image: '/image/hotel/hotel-2.png',
    dateNumeric: '۱۴۰۳/۰۲/۰۳',
    categoryTitle: 'دانستنی سفر',
    categorySlug: 'danestani',
  },
  {
    id: 'danestani-3',
    title: 'مراقبت‌های ضروری در سفرهای جاده‌ای و خانوادگی با کودکان',
    slug: 'family-road-trip-safety-and-kids-tips',
    summary:
      'نکات عملی چیدمان چمدان، انتخاب استراحتگاه‌های بین‌راهی، تغذیه مناسب در مسیر و سرگرم‌کردن کودکان در سفرهای طولانی.',
    image: '/image/background/hero-1.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۲۳',
    categoryTitle: 'دانستنی سفر',
    categorySlug: 'danestani',
  },
  {
    id: 'danestani-4',
    title: 'آشنایی با اصطلاحات رایج هتلداری: BB، HB، FB و ALL',
    slug: 'hotel-meal-plans-bb-hb-fb-all-explained',
    summary:
      'قبل از رزرو آنلاین هتل، معنای دقیق انواع وعده‌های غذایی و خدمات پذیرایی در ووچر هتل‌ها را به‌سادگی بشناسید.',
    image: '/image/hotel/hotel-4.png',
    dateNumeric: '۱۴۰۳/۰۱/۱۴',
    categoryTitle: 'دانستنی سفر',
    categorySlug: 'danestani',
  },

  // مجله گردشگری (4 مقاله)
  {
    id: 'mag-1',
    title: 'اصول برنامه‌ریزی سفر اقتصادی بدون افت کیفیت اقامت',
    slug: 'budget-friendly-travel-planning-guide',
    summary:
      'راهکارهای هوشمندانه برای کاهش هزینه‌های سفر، انتخاب زمان خلوت‌تر مقصد و بهره‌مندی از تخفیف‌های فصلی اقامت در زروان تریپ.',
    image: '/image/blog/tourism_magazine_hero_1795580516177.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۰۸',
    categoryTitle: 'مجله گردشگری',
    categorySlug: 'mag',
  },
  {
    id: 'mag-2',
    title: 'تجربه سفر پایدار و احترام به طبیعت و فرهنگ بومی مقاصد',
    slug: 'sustainable-travel-and-local-culture-respect',
    summary:
      'چگونه به‌عنوان یک مسافر مسئول، از کسب‌وکارهای محلی حمایت کنیم و کمترین اثر منفی را بر محیط‌زیست مناطق دیدنی بگذاریم؟',
    image: '/image/city/shiraz.png',
    dateNumeric: '۱۴۰۳/۰۱/۲۹',
    categoryTitle: 'مجله گردشگری',
    categorySlug: 'mag',
  },
  {
    id: 'mag-3',
    title: 'چطور یک سفر انفرادی ایمن و پر از تجربه تازه برنامه‌ریزی کنیم؟',
    slug: 'solo-travel-safety-and-planning-tips',
    summary:
      'نکات انتخاب محله امن، رزرو هتل‌های دارای پذیرش شبانه‌روزی، مدیریت بودجه و ثبت لحظات به‌یادماندنی در سفرهای تک‌نفره.',
    image: '/image/background/hero-2.jpg',
    dateNumeric: '۱۴۰۳/۰۱/۲۰',
    categoryTitle: 'مجله گردشگری',
    categorySlug: 'mag',
  },
  {
    id: 'mag-4',
    title: 'غذاهای محلی محبوب در شهرهای توریستی ایران که باید امتحان کنید',
    slug: 'must-try-local-iranian-dishes-for-travelers',
    summary:
      'از باقالی‌قاتوق گیلان و کلم‌پلوی شیراز تا بریانی اصفهان و قلیه‌ماهی جنوب؛ راهنمای شکم‌گردی در سفرهای ایرانگردی.',
    image: '/image/city/rasht.png',
    dateNumeric: '۱۴۰۳/۰۱/۱۲',
    categoryTitle: 'مجله گردشگری',
    categorySlug: 'mag',
  },
];
