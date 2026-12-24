'use client';

import 'swiper/css';
import '@/styles/swiper.css';
import 'swiper/css/pagination';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import moment from 'jalali-moment';
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import { Skeleton } from '@/components/ui/skeleton';
import { generalInstance } from '@/utils/services';
import { safeDecode } from '@/lib/seo';
import {
  normalizeBlogImageUrl,
  toPersianDigits,
} from '../tourism-magazine/blogArticlesData';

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

function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (char) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(char)))
    .replace(/[٠-٩]/g, (char) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(char)));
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

function mapRawArticle(
  raw: Record<string, unknown>,
  index: number,
  forcePopular = false,
): HomeBlogArticle {
  const rawSlug = String(raw.slug ?? `article-${index + 1}`);
  const slug = safeDecode(rawSlug);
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

function extractList(payload: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(payload)) return payload as Array<Record<string, unknown>>;
  if (
    payload &&
    typeof payload === 'object' &&
    Array.isArray((payload as { results?: unknown }).results)
  ) {
    return (payload as { results: Array<Record<string, unknown>> }).results;
  }
  return [];
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(arr.length / size) }, (_, i) =>
    arr.slice(i * size, i * size + size),
  );
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickFeaturedPopularByCategory(
  allNewest: HomeBlogArticle[],
  maxCount = 6,
): HomeBlogArticle[] {
  if (allNewest.length === 0) return [];

  const popularPool = allNewest.filter((a) => a.isPopular);
  const sourcePool = popularPool.length > 0 ? popularPool : allNewest;

  // Group by category and pick 1 random article per distinct category
  const byCategory = new Map<string, HomeBlogArticle[]>();
  for (const item of sourcePool) {
    const key = item.categoryTitle || 'general';
    const group = byCategory.get(key) ?? [];
    group.push(item);
    byCategory.set(key, group);
  }

  const picked: HomeBlogArticle[] = [];
  const pickedIds = new Set<string>();

  for (const group of byCategory.values()) {
    const chosen = group[Math.floor(Math.random() * group.length)];
    if (chosen && !pickedIds.has(chosen.id)) {
      picked.push(chosen);
      pickedIds.add(chosen.id);
    }
  }

  // If fewer than maxCount categories exist, fill from remaining newest popular (then newest overall)
  if (picked.length < maxCount) {
    const fallbackOrder = [...popularPool, ...allNewest];
    for (const item of fallbackOrder) {
      if (picked.length >= maxCount) break;
      if (!pickedIds.has(item.id)) {
        picked.push(item);
        pickedIds.add(item.id);
      }
    }
  }

  return shuffleArray(picked).slice(0, maxCount);
}

function sortNewestFirst(items: HomeBlogArticle[]): HomeBlogArticle[] {
  return [...items].sort((a, b) => {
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
}

function ArticleImage({
  src,
  alt,
  sizes,
}: {
  src: string;
  alt: string;
  sizes: string;
}) {
  const [usePlainImg, setUsePlainImg] = useState(false);
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className="flex size-full items-center justify-center bg-gradient-to-br from-zinc-100 to-zinc-200 text-zinc-400">
        <BookOpen className="size-7 opacity-60" />
      </div>
    );
  }

  if (usePlainImg) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
      />
    );
  }

  return (
    <Image
      fill
      src={src}
      alt={alt}
      sizes={sizes}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setUsePlainImg(true)}
      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
    />
  );
}

function FeaturedBlogCard({ article }: { article: HomeBlogArticle }) {
  const href = `/blog/${encodeURIComponent(article.slug)}`;

  return (
    <Link
      href={href}
      className="group flex h-[23rem] flex-col rounded-2xl border border-zinc-100 bg-white p-3.5 shadow-[0_0.5rem_1.2rem_rgba(0,0,0,0.025)] transition-shadow duration-200 hover:shadow-[0_0.75rem_1.6rem_rgba(0,0,0,0.05)]"
    >
      <div className="relative h-[12.25rem] w-full shrink-0 overflow-hidden rounded-xl bg-zinc-100">
        <ArticleImage
          src={article.image}
          alt={article.title}
          sizes="(max-width: 1280px) 320px, 380px"
        />
      </div>

      <div className="flex flex-1 flex-col pt-3.5 text-right">
        <h3 className="line-clamp-2 text-[15px] font-extrabold leading-6 text-zinc-900 transition-colors duration-200 group-hover:text-[#4B5BCE]">
          {article.title}
        </h3>

        {article.dateLabel && (
          <p className="mt-2 text-xs font-medium text-zinc-400">
            {article.dateLabel}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="inline-flex items-center justify-center rounded-lg bg-[#FFF2EC] px-3 py-1.5 text-[11px] font-bold text-[#FF6B3D]">
            {article.categoryTitle}
          </span>

          <span className="inline-flex h-9 items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 text-xs font-bold text-zinc-800 transition-colors duration-200 group-hover:border-zinc-900 group-hover:bg-zinc-900 group-hover:text-white">
            مطالعه بیشتر
          </span>
        </div>
      </div>
    </Link>
  );
}

function CompactBlogCard({
  article,
  badge,
}: {
  article: HomeBlogArticle;
  badge?: 'popular' | 'new' | null;
}) {
  const href = `/blog/${encodeURIComponent(article.slug)}`;

  return (
    <Link
      href={href}
      className="group relative flex h-[10.85rem] gap-3.5 rounded-2xl border border-zinc-100 bg-white p-3.5 shadow-[0_0.5rem_1.2rem_rgba(0,0,0,0.025)] transition-shadow duration-200 hover:shadow-[0_0.75rem_1.6rem_rgba(0,0,0,0.05)]"
    >
      {/* Thumbnail on right in RTL */}
      <div className="relative h-full w-[7.5rem] shrink-0 overflow-hidden rounded-xl bg-zinc-100">
        <ArticleImage
          src={article.image}
          alt={article.title}
          sizes="130px"
        />
      </div>

      {badge && (
        <span className="absolute right-2 top-2 z-10 inline-flex items-center justify-center rounded-lg bg-[#4B5BCE] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
          {badge === 'popular' ? 'پربازدید!' : 'جدید'}
        </span>
      )}

      {/* Text content on left in RTL */}
      <div className="flex min-w-0 flex-1 flex-col pt-1 text-right">
        <h3 className="line-clamp-2 text-[14px] font-extrabold leading-6 text-zinc-900 transition-colors duration-200 group-hover:text-[#4B5BCE]">
          {article.title}
        </h3>

        {article.dateLabel && (
          <p className="mt-2 text-xs font-medium text-zinc-400">
            {article.dateLabel}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="max-w-[9rem] truncate rounded-lg bg-[#FFF2EC] px-2.5 py-1 text-[11px] font-bold text-[#FF6B3D]">
            {article.categoryTitle}
          </span>

          <ArrowLeft
            className="size-4 shrink-0 text-zinc-700 transition-transform duration-200 group-hover:-translate-x-1 group-hover:text-[#4B5BCE]"
            aria-hidden="true"
          />
        </div>
      </div>
    </Link>
  );
}

export function HomeTourismMagazine() {
  const leftSwiperRef = useRef<SwiperType | null>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);

  const { data: queryResult, status } = useQuery<{
    featuredArticles: HomeBlogArticle[];
    leftArticles: HomeBlogArticle[];
    totalCount: number;
  }>({
    queryKey: ['home-tourism-magazine'],
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
    queryFn: async () => {
      const [latestResult, popularResult] = await Promise.allSettled([
        generalInstance.get('/blog/articles/', {
          params: { page_size: 30, ordering: '-published_date,-id' },
        }),
        generalInstance.get('/blog/articles/', {
          params: { is_popular: true, page_size: 30 },
        }),
      ]);

      const merged = new Map<string, HomeBlogArticle>();

      if (latestResult.status === 'fulfilled') {
        const list = extractList(latestResult.value?.data);
        list.forEach((raw, idx) => {
          const item = mapRawArticle(raw, idx, false);
          merged.set(item.slug || item.id, item);
        });
      }

      if (popularResult.status === 'fulfilled') {
        const list = extractList(popularResult.value?.data);
        list.forEach((raw, idx) => {
          const item = mapRawArticle(raw, idx, true);
          const key = item.slug || item.id;
          const existing = merged.get(key);
          merged.set(key, existing ? { ...existing, isPopular: true } : item);
        });
      }

      const combined = sortNewestFirst(Array.from(merged.values()));

      const featuredArticles = pickFeaturedPopularByCategory(combined, 6);
      const firstFeatured = featuredArticles[0];
      const leftArticles =
        combined.length >= 5 && firstFeatured
          ? combined.filter(
              (a) => a.id !== firstFeatured.id && a.slug !== firstFeatured.slug,
            )
          : combined;

      return {
        featuredArticles,
        leftArticles,
        totalCount: combined.length,
      };
    },
  });

  const featuredArticles = useMemo(
    () => queryResult?.featuredArticles ?? [],
    [queryResult],
  );
  const leftArticles = useMemo(
    () => queryResult?.leftArticles ?? [],
    [queryResult],
  );
  const totalCount = queryResult?.totalCount ?? 0;

  const groupedLeftArticles = useMemo(
    () => chunkArray(leftArticles, 2),
    [leftArticles],
  );

  const mobileArticles = useMemo(() => {
    const seen = new Set<string>();
    return [...featuredArticles.slice(0, 1), ...leftArticles].filter(
      (article) => {
        const uniqueKey = String(article.id || article.slug);
        if (seen.has(uniqueKey)) return false;
        seen.add(uniqueKey);
        return true;
      },
    );
  }, [featuredArticles, leftArticles]);

  const showLeftNavArrows = leftArticles.length > 4;

  const topViewedId = useMemo(() => {
    if (leftArticles.length === 0) return null;
    const sorted = [...leftArticles].sort((a, b) => b.viewCount - a.viewCount);
    return sorted[0]?.viewCount > 0 ? sorted[0].id : null;
  }, [leftArticles]);

  const syncNav = (swiper: SwiperType) => {
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  };

  if (status === 'success' && totalCount === 0) {
    return null;
  }

  return (
    <section aria-labelledby="home-tourism-magazine-heading" className="-ml-5 lg:ml-0">
      {/* Header Row */}
      <div className="mb-5 ml-5 flex items-center justify-between gap-4 lg:ml-0">
        <div className="space-y-1.5 text-right">
          <h2
            id="home-tourism-magazine-heading"
            className="text-[clamp(1.05rem,3vw,1.25rem)] font-extrabold text-zinc-900"
          >
            مجله گردشگری
          </h2>
          <p className="hidden text-sm font-medium text-zinc-500 sm:block">
            جدیدترین اخبار و مقالات منتشر شده در مجله گردشگری
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <Link
            href="/blog"
            className="flex-center h-10 whitespace-nowrap rounded-xl border border-zinc-200 bg-white px-5 text-xs font-bold text-zinc-800 transition-colors duration-200 hover:bg-zinc-50"
          >
            مشاهده همه
          </Link>

          {showLeftNavArrows && (
            <div className="hidden items-center gap-2 xl:flex">
              <button
                type="button"
                onClick={() => leftSwiperRef.current?.slidePrev()}
                disabled={isBeginning}
                aria-label="اسلاید قبلی"
                className="flex-center size-10 rounded-xl border border-zinc-200 bg-white text-zinc-700 transition-colors duration-200 hover:bg-zinc-50 active:scale-95 disabled:cursor-default disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => leftSwiperRef.current?.slideNext()}
                disabled={isEnd}
                aria-label="اسلاید بعدی"
                className="flex-center size-10 rounded-xl border border-zinc-200 bg-white text-zinc-700 transition-colors duration-200 hover:bg-zinc-50 active:scale-95 disabled:cursor-default disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {status === 'pending' ? (
        <div className="ml-5 grid gap-5 lg:ml-0 xl:grid-cols-[31%_66.5%] xl:justify-between">
          <Skeleton className="h-[23rem] w-full rounded-2xl" />
          <div className="hidden gap-4 sm:grid sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[10.85rem] rounded-2xl" />
            ))}
          </div>
        </div>
      ) : (
        <div className="xl:grid xl:grid-cols-[31%_66.5%] xl:justify-between">
          {/* Mobile / Tablet Carousel */}
          <div className="xl:hidden">
            <Swiper
              dir="rtl"
              spaceBetween={16}
              slidesPerView="auto"
              pagination={{ clickable: true, dynamicBullets: true }}
              breakpoints={{
                0: { slidesOffsetAfter: 20 },
                640: { slidesOffsetAfter: 22 },
              }}
              modules={[Pagination, Navigation]}
              className="!pb-11 [&_.swiper-pagination-bullet-active]:!bg-zinc-900 [&_.swiper-pagination-bullet]:!bg-zinc-300"
              watchOverflow
            >
              {mobileArticles.map((article) => (
                <SwiperSlide
                  key={article.id}
                  className="!w-[18.5rem] select-none sm:!w-[20.5rem]"
                >
                  <FeaturedBlogCard article={article} />
                </SwiperSlide>
              ))}
            </Swiper>
          </div>

          {/* Desktop Right Column: Popular / Featured Article(s) */}
          <div className="hidden xl:block">
            <Swiper
              dir="rtl"
              spaceBetween={20}
              slidesPerView={1}
              speed={1200}
              loop={featuredArticles.length > 1}
              autoplay={
                featuredArticles.length > 1
                  ? {
                      delay: 7500,
                      disableOnInteraction: false,
                      pauseOnMouseEnter: true,
                    }
                  : false
              }
              pagination={{ clickable: true }}
              modules={[Pagination, Autoplay]}
              watchOverflow
              className="!pb-10 [&_.swiper-pagination]:!bottom-0 [&_.swiper-pagination]:flex [&_.swiper-pagination]:items-center [&_.swiper-pagination]:justify-center [&_.swiper-pagination]:gap-1.5 [&_.swiper-pagination-bullet]:cursor-pointer [&_.swiper-pagination-bullet]:transition-all [&_.swiper-pagination-bullet]:duration-500 [&_.swiper-pagination-bullet:not(.swiper-pagination-bullet-active)]:!size-1.5 [&_.swiper-pagination-bullet:not(.swiper-pagination-bullet-active)]:!bg-zinc-300 [&_.swiper-pagination-bullet:not(.swiper-pagination-bullet-active)]:!opacity-100 [&_.swiper-pagination-bullet.swiper-pagination-bullet-active]:!h-2.5 [&_.swiper-pagination-bullet.swiper-pagination-bullet-active]:!w-2.5 [&_.swiper-pagination-bullet.swiper-pagination-bullet-active]:!bg-zinc-900 [&_.swiper-pagination-bullet.swiper-pagination-bullet-active]:!opacity-100"
            >
              {featuredArticles.map((article) => (
                <SwiperSlide key={article.id} className="select-none">
                  <FeaturedBlogCard article={article} />
                </SwiperSlide>
              ))}
            </Swiper>
          </div>

          {/* Desktop Left Column: Up to 4 Articles in Balanced Grid (Slides if > 4) */}
          {leftArticles.length > 0 && (
            <div className="hidden xl:block">
              {leftArticles.length <= 4 ? (
                <div className="grid grid-cols-2 gap-4">
                  {leftArticles.map((article, idx) => {
                    const badge =
                      topViewedId && article.id === topViewedId
                        ? 'popular'
                        : article.isNew
                          ? 'new'
                          : null;
                    return (
                      <CompactBlogCard
                        key={article.id || `left-${idx}`}
                        article={article}
                        badge={badge}
                      />
                    );
                  })}
                </div>
              ) : (
                <Swiper
                  dir="rtl"
                  spaceBetween={20}
                  slidesPerView={2}
                  modules={[Navigation]}
                  watchOverflow
                  onSwiper={(swiper) => {
                    leftSwiperRef.current = swiper;
                    syncNav(swiper);
                  }}
                  onSlideChange={syncNav}
                  onResize={syncNav}
                >
                  {groupedLeftArticles.map((group, groupIndex) => (
                    <SwiperSlide
                      key={`blog-group-${groupIndex}`}
                      className="select-none pb-2"
                    >
                      <div className="grid gap-4">
                        {group.map((article, idx) => {
                          const badge =
                            topViewedId && article.id === topViewedId
                              ? 'popular'
                              : article.isNew
                                ? 'new'
                                : null;
                          return (
                            <CompactBlogCard
                              key={article.id || `${groupIndex}-${idx}`}
                              article={article}
                              badge={badge}
                            />
                          );
                        })}
                      </div>
                    </SwiperSlide>
                  ))}
                </Swiper>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
