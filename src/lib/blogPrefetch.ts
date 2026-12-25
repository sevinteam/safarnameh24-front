import { QueryClient } from '@tanstack/react-query';
import moment from 'jalali-moment';
import { fetchBackendJson, safeDecode } from '@/lib/seo';
import {
  CategoryTab,
  EngagingBlogItem,
  mapApiEngagingArticle,
  normalizeApiCategoriesTree,
  normalizeBlogImageUrl,
  sortArticlesNewestFirst,
  toPersianDigits,
} from '@/components/landing/modules/tourism-magazine/blogArticlesData';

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

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const VIDEO_EXT_REGEX = /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i;

type RawRecord = Record<string, unknown>;

function extractList(payload: unknown): RawRecord[] {
  if (Array.isArray(payload)) return payload as RawRecord[];
  if (payload && typeof payload === 'object') {
    const obj = payload as { results?: unknown; data?: unknown };
    if (Array.isArray(obj.results)) return obj.results as RawRecord[];
    if (Array.isArray(obj.data)) return obj.data as RawRecord[];
  }
  return [];
}

function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (char) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(char)))
    .replace(/[٠-٩]/g, (char) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(char)));
}

function parseTimestamp(
  publishedDate?: string | null,
  publishedDateJalali?: string | null,
): number {
  if (publishedDate?.trim()) {
    const ts = Date.parse(publishedDate);
    if (Number.isFinite(ts)) return ts;
  }
  if (publishedDateJalali?.trim()) {
    const cleaned = toEnglishDigits(publishedDateJalali.trim());
    const ts = Date.parse(cleaned);
    if (Number.isFinite(ts)) return ts;
  }
  return 0;
}

function formatArticleJalaliDate(
  publishedDateJalali?: string | null,
  publishedDate?: string | null,
): string {
  if (publishedDateJalali?.trim()) {
    const cleaned = toEnglishDigits(publishedDateJalali.trim());
    const numericMatch = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (numericMatch) {
      const yearNum = Number(numericMatch[1]);
      if (yearNum >= 1900) {
        const parsed = moment(publishedDate?.trim() || cleaned);
        if (parsed.isValid()) {
          const monthName = PERSIAN_MONTHS[parsed.jMonth()] ?? '';
          if (monthName) {
            return `${toPersianDigits(parsed.jDate())} ${monthName} ماه ${toPersianDigits(parsed.jYear())}`;
          }
        }
      } else {
        const monthName = PERSIAN_MONTHS[Number(numericMatch[2]) - 1] ?? '';
        const day = Number(numericMatch[3]);
        if (monthName) {
          return `${toPersianDigits(day)} ${monthName} ماه ${toPersianDigits(yearNum)}`;
        }
      }
    }
    return toPersianDigits(publishedDateJalali.trim());
  }

  if (publishedDate?.trim()) {
    const parsed = moment(publishedDate);
    if (parsed.isValid()) {
      const monthName = PERSIAN_MONTHS[parsed.jMonth()] ?? '';
      if (monthName) {
        return `${toPersianDigits(parsed.jDate())} ${monthName} ماه ${toPersianDigits(parsed.jYear())}`;
      }
    }
  }

  return '';
}

function formatShamsiParenthesizedDate(
  publishedDateJalali?: string | null,
  publishedDate?: string | null,
): string {
  if (publishedDateJalali?.trim()) {
    const cleaned = toEnglishDigits(publishedDateJalali.trim());
    const match = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (match) {
      const yearNum = Number(match[1]);
      if (yearNum >= 1900) {
        const parsed = moment(publishedDate?.trim() || cleaned);
        if (parsed.isValid()) {
          const monthName = PERSIAN_MONTHS[parsed.jMonth()] ?? '';
          if (monthName) {
            return `${toPersianDigits(parsed.jDate())} ${monthName} (${toPersianDigits(parsed.jYear())})`;
          }
        }
      } else {
        const monthName = PERSIAN_MONTHS[Number(match[2]) - 1] ?? '';
        const day = Number(match[3]);
        if (monthName) {
          return `${toPersianDigits(day)} ${monthName} (${toPersianDigits(yearNum)})`;
        }
      }
    }
  }

  if (publishedDate?.trim()) {
    const parsed = moment(publishedDate);
    if (parsed.isValid()) {
      const monthName = PERSIAN_MONTHS[parsed.jMonth()] ?? '';
      if (monthName) {
        return `${toPersianDigits(parsed.jDate())} ${monthName} (${toPersianDigits(parsed.jYear())})`;
      }
    }
  }

  return '';
}

function mapPopularArticle(raw: RawRecord, index: number) {
  const slug = String(raw.slug ?? `article-${index + 1}`);
  const title = String(raw.title ?? 'مقاله گردشگری زروان تریپ');
  const rawCategory = raw.category as
    | { title?: string; slug?: string }
    | string
    | undefined;
  const tags = Array.isArray(raw.tags)
    ? (raw.tags as Array<{ title?: string }>)
    : [];

  const categoryTitle =
    (typeof rawCategory === 'object' && rawCategory?.title) ||
    (typeof raw.category_title === 'string' && raw.category_title) ||
    (typeof rawCategory === 'string' && rawCategory) ||
    tags[0]?.title ||
    'ایرانگردی';

  const categorySlug =
    (typeof rawCategory === 'object' && rawCategory?.slug) || undefined;

  return {
    id: String(raw.id ?? slug),
    title,
    slug,
    image: normalizeBlogImageUrl(
      typeof raw.thumbnail === 'string'
        ? raw.thumbnail
        : typeof raw.image === 'string'
          ? raw.image
          : null,
    ),
    dateLabel: formatArticleJalaliDate(
      typeof raw.published_date_jalali === 'string'
        ? raw.published_date_jalali
        : null,
      typeof raw.published_date === 'string' ? raw.published_date : null,
    ),
    categoryTitle,
    categorySlug,
  };
}

function mapStoryHotelCard(rawHotel: unknown) {
  if (!rawHotel || typeof rawHotel !== 'object') return undefined;
  const h = rawHotel as RawRecord;
  const name = (typeof h.name === 'string' && h.name) || (typeof h.title === 'string' && h.title);
  if (!name) return undefined;

  const cityObj = h.city as { slug?: string } | string | null | undefined;
  const citySlug =
    typeof cityObj === 'object' && cityObj !== null
      ? cityObj.slug
      : typeof cityObj === 'string'
        ? cityObj
        : undefined;
  const slug = typeof h.slug === 'string' ? h.slug : '';

  const href =
    slug && citySlug
      ? `/hotel/${encodeURIComponent(citySlug)}/${encodeURIComponent(slug)}`
      : slug
        ? `/hotel/${encodeURIComponent(slug)}`
        : '/hotel';

  const rawPrice = Number(h.min_price);
  const priceLabel =
    Number.isFinite(rawPrice) && rawPrice > 0
      ? `${toPersianDigits(rawPrice.toLocaleString('en-US'))} تومان`
      : 'مشاهده و رزرو هتل';

  return {
    name,
    stars: Number(h.stars ?? h.star) || 5,
    priceLabel,
    href,
  };
}

function mapStoryCategories(rawList: RawRecord[]) {
  return [...rawList]
    .sort((a, b) => Number(a.order ?? 999) - Number(b.order ?? 999))
    .map((cat, catIdx) => {
      const catId =
        typeof cat.id === 'number' && Number.isFinite(cat.id)
          ? cat.id
          : catIdx + 1;
      const catTitle =
        typeof cat.title === 'string' && cat.title.trim()
          ? cat.title.trim()
          : 'استوری';
      const coverImage = normalizeBlogImageUrl(
        typeof cat.thumbnail === 'string' ? cat.thumbnail : null,
      );
      const rawStories = Array.isArray(cat.stories)
        ? (cat.stories as RawRecord[])
        : [];

      const slides = [...rawStories]
        .sort((a, b) => Number(a.order ?? 999) - Number(b.order ?? 999))
        .filter((s) =>
          Boolean(s?.video || s?.video_url || s?.image || s?.media_url),
        )
        .map((s, slideIdx) => {
          const explicitVideo =
            (typeof s.video === 'string' && s.video) ||
            (typeof s.video_url === 'string' && s.video_url) ||
            '';
          const fallbackMedia =
            (typeof s.media_url === 'string' && s.media_url) ||
            (typeof s.image === 'string' && s.image) ||
            '';
          const mediaSrc = normalizeBlogImageUrl(explicitVideo || fallbackMedia);
          const isVideo =
            s.media_type === 'video' ||
            Boolean(explicitVideo) ||
            VIDEO_EXT_REGEX.test(mediaSrc);

          const finalSrc = isVideo
            ? mediaSrc
            : normalizeBlogImageUrl(
                (typeof s.image === 'string' && s.image) ||
                  (typeof s.media_url === 'string' && s.media_url) ||
                  explicitVideo ||
                  fallbackMedia,
              );

          const posterSrc = isVideo
            ? normalizeBlogImageUrl(
                (typeof s.poster === 'string' && s.poster) ||
                  (typeof s.image === 'string' && s.image) ||
                  (typeof cat.thumbnail === 'string' ? cat.thumbnail : null),
              )
            : undefined;

          const durationSec = Number(s.duration_seconds);
          const durationMs =
            !isVideo && Number.isFinite(durationSec) && durationSec > 0
              ? durationSec * 1000
              : !isVideo
                ? 9000
                : undefined;

          const rawNumericId =
            typeof s.id === 'number'
              ? s.id
              : typeof s.id === 'string' && /^\d+$/.test(s.id.trim())
                ? Number(s.id.trim())
                : undefined;

          return {
            id: `api-story-${catId}-${s.id ?? slideIdx}`,
            backendId:
              typeof rawNumericId === 'number' && Number.isFinite(rawNumericId)
                ? rawNumericId
                : undefined,
            mediaType: isVideo ? ('video' as const) : ('image' as const),
            src: finalSrc,
            poster: posterSrc || undefined,
            durationMs,
            caption:
              typeof s.caption === 'string' && s.caption.trim()
                ? s.caption.trim()
                : undefined,
            hotelCard: mapStoryHotelCard(s.hotel),
          };
        })
        .filter((slide) => Boolean(slide.src));

      if (slides.length === 0) return null;

      return {
        id: catId,
        title: catTitle,
        image: coverImage,
        citySlug: String(catId),
        slides,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

type HomeBlogArticle = {
  id: string;
  title: string;
  slug: string;
  image: string;
  dateLabel: string;
  publishedTimestamp: number;
  categoryTitle: string;
  isPopular: boolean;
  isNew: boolean;
  viewCount: number;
};

function mapHomeArticle(
  raw: RawRecord,
  index: number,
  forcePopular = false,
): HomeBlogArticle {
  const slug = safeDecode(String(raw.slug ?? `article-${index + 1}`));
  const id = String(raw.id ?? slug);
  const title = String(raw.title ?? '').trim() || 'مقاله گردشگری';

  const rawCategory = raw.category as
    | { title?: string; slug?: string }
    | string
    | undefined;
  const tags = Array.isArray(raw.tags)
    ? (raw.tags as Array<{ title?: string }>)
    : [];

  const categoryTitle =
    (typeof rawCategory === 'object' && rawCategory?.title) ||
    (typeof raw.category_title === 'string' && raw.category_title) ||
    (typeof rawCategory === 'string' && rawCategory) ||
    tags[0]?.title ||
    'مجله گردشگری';

  const publishedDate =
    typeof raw.published_date === 'string' ? raw.published_date : null;
  const publishedDateJalali =
    typeof raw.published_date_jalali === 'string'
      ? raw.published_date_jalali
      : null;

  const publishedTimestamp = parseTimestamp(publishedDate, publishedDateJalali);
  const isNew =
    publishedTimestamp > 0 && Date.now() - publishedTimestamp <= SEVEN_DAYS_MS;

  const viewCount = Number(raw.view_count ?? raw.views ?? 0) || 0;
  const isPopular =
    forcePopular ||
    raw.is_popular === true ||
    raw.popular === true ||
    raw.is_popular === 'true';

  const image = normalizeBlogImageUrl(
    typeof raw.thumbnail === 'string'
      ? raw.thumbnail
      : typeof raw.image === 'string'
        ? raw.image
        : null,
  );

  return {
    id,
    title,
    slug,
    image,
    dateLabel: formatShamsiParenthesizedDate(
      publishedDateJalali,
      publishedDate,
    ),
    publishedTimestamp,
    categoryTitle,
    isPopular,
    isNew,
    viewCount,
  };
}

function pickFeaturedDeterministic(
  allNewest: HomeBlogArticle[],
  maxCount = 6,
): HomeBlogArticle[] {
  if (allNewest.length === 0) return [];
  const popularPool = allNewest.filter((a) => a.isPopular);
  const sourcePool = popularPool.length > 0 ? popularPool : allNewest;

  const picked: HomeBlogArticle[] = [];
  const pickedIds = new Set<string>();
  const seenCategories = new Set<string>();

  for (const item of sourcePool) {
    const key = item.categoryTitle || 'general';
    if (!seenCategories.has(key) && !pickedIds.has(item.id)) {
      picked.push(item);
      pickedIds.add(item.id);
      seenCategories.add(key);
    }
    if (picked.length >= maxCount) return picked;
  }

  for (const item of [...popularPool, ...allNewest]) {
    if (picked.length >= maxCount) break;
    if (!pickedIds.has(item.id)) {
      picked.push(item);
      pickedIds.add(item.id);
    }
  }

  return picked.slice(0, maxCount);
}

/**
 * پیش‌واکشی سمت سرور صفحه /blog تا همه لینک‌های مقالات و تیترهای H2
 * مستقیم در HTML اولیه (SSR) برای گوگل رندر شوند.
 */
export async function prefetchBlogHome(queryClient: QueryClient): Promise<void> {
  const [categoriesRaw, storiesRaw, popularRaw, engagingRaw, latestRaw] =
    await Promise.all([
      fetchBackendJson<unknown>('/blog/categories/', 0, 5000),
      fetchBackendJson<unknown>('/blog/stories/', 0, 5000),
      fetchBackendJson<unknown>('/blog/articles/?is_popular=true', 0, 5000),
      fetchBackendJson<unknown>(
        '/blog/articles/?is_engaging=true&page_size=20',
        0,
        5000,
      ),
      fetchBackendJson<unknown>('/blog/articles/?page_size=20', 0, 5000),
    ]);

  const catList = extractList(categoriesRaw);
  if (catList.length > 0) {
    const normalized: CategoryTab[] = normalizeApiCategoriesTree(catList);
    queryClient.setQueryData(['blog-banner-categories'], normalized);
  }

  const storyList = extractList(storiesRaw);
  queryClient.setQueryData(
    ['blog-stories-categories'],
    storyList.length > 0 ? mapStoryCategories(storyList) : [],
  );

  const popularList = extractList(popularRaw);
  const latestList = extractList(latestRaw);
  const resolvedPopular = popularList.length > 0 ? popularList : latestList;
  queryClient.setQueryData(
    ['blog-popular-articles', '', ''],
    resolvedPopular.map(mapPopularArticle),
  );

  const engagingList = extractList(engagingRaw);
  const resolvedEngaging = engagingList.length > 0 ? engagingList : latestList;
  const mappedEngaging: EngagingBlogItem[] = sortArticlesNewestFirst(
    resolvedEngaging.map(mapApiEngagingArticle),
  );
  queryClient.setQueryData(['blog-engaging-articles', '', ''], mappedEngaging);
}

/**
 * پیش‌واکشی سمت سرور ماژول مجله گردشگری در صفحه اصلی (/)
 * تا لینک‌سازی داخلی از صفحه اصلی به /blog/[slug] در HTML اولیه دیده شود.
 */
export async function prefetchHomeMagazine(
  queryClient: QueryClient,
): Promise<void> {
  const [latestRes, popularRes] = await Promise.allSettled([
    fetchBackendJson<unknown>(
      '/blog/articles/?page_size=30&ordering=-published_date,-id',
      0,
      4500,
    ),
    fetchBackendJson<unknown>(
      '/blog/articles/?is_popular=true&page_size=30',
      0,
      4500,
    ),
  ]);

  const merged = new Map<string, HomeBlogArticle>();

  if (latestRes.status === 'fulfilled') {
    extractList(latestRes.value).forEach((raw, idx) => {
      const item = mapHomeArticle(raw, idx, false);
      merged.set(item.slug || item.id, item);
    });
  }

  if (popularRes.status === 'fulfilled') {
    extractList(popularRes.value).forEach((raw, idx) => {
      const item = mapHomeArticle(raw, idx, true);
      const key = item.slug || item.id;
      const existing = merged.get(key);
      merged.set(key, existing ? { ...existing, isPopular: true } : item);
    });
  }

  const combined = Array.from(merged.values()).sort((a, b) => {
    if (b.publishedTimestamp !== a.publishedTimestamp) {
      return b.publishedTimestamp - a.publishedTimestamp;
    }
    const idA = Number(a.id);
    const idB = Number(b.id);
    if (Number.isFinite(idA) && Number.isFinite(idB) && idB !== idA) {
      return idB - idA;
    }
    return 0;
  });

  if (combined.length === 0) return;

  const featuredArticles = pickFeaturedDeterministic(combined, 6);
  const firstFeatured = featuredArticles[0];
  const leftArticles =
    combined.length >= 5 && firstFeatured
      ? combined.filter(
          (a) => a.id !== firstFeatured.id && a.slug !== firstFeatured.slug,
        )
      : combined;

  queryClient.setQueryData(['home-tourism-magazine'], {
    featuredArticles,
    leftArticles,
    totalCount: combined.length,
  });
}
