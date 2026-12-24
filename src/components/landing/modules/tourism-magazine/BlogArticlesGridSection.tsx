'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { generalInstance } from '@/utils/services';
import { Skeleton } from '@/components/ui/skeleton';
import {
  CATEGORY_LABELS,
  CategoryTab,
  DEFAULT_BANNER_CATEGORIES,
  EngagingBlogItem,
  mapApiEngagingArticle,
  normalizeApiCategoriesTree,
  pushBlogQueryUrl,
  sortArticlesNewestFirst,
  SubcategoryTab,
  toPersianDigits,
} from './blogArticlesData';

const PAGE_SIZE = 12;

function ResilientGridCardImage({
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
      <div className="flex size-full items-center justify-center bg-gradient-to-br from-zinc-200 to-zinc-300 text-zinc-500">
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
      referrerPolicy="no-referrer"
      onError={() => setUsePlainImg(true)}
      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
    />
  );
}

function BlogCardSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-zinc-100/80 bg-white p-2.5 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.03)] sm:p-3">
      <Skeleton className="h-44 w-full rounded-xl bg-zinc-200/70 sm:h-48" />
      <div className="mt-3 flex flex-1 flex-col gap-2.5 px-1 sm:mt-3.5 sm:px-1.5">
        <Skeleton className="h-4 w-4/5 rounded-md bg-zinc-200/70" />
        <div className="space-y-2 pt-1">
          <Skeleton className="h-3 w-full rounded-md bg-zinc-200/60" />
          <Skeleton className="h-3 w-11/12 rounded-md bg-zinc-200/60" />
          <Skeleton className="h-3 w-4/5 rounded-md bg-zinc-200/60" />
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <Skeleton className="h-10 w-24 rounded-lg bg-zinc-200/70" />
          <Skeleton className="h-4 w-16 rounded-md bg-zinc-200/70" />
        </div>
      </div>
    </div>
  );
}

function buildPaginationItems(
  currentPage: number,
  totalPages: number,
): Array<number | 'ellipsis'> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 'ellipsis', totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis', totalPages - 2, totalPages - 1, totalPages];
  }

  return [
    1,
    'ellipsis',
    currentPage - 1,
    currentPage,
    currentPage + 1,
    'ellipsis',
    totalPages,
  ];
}

export default function BlogArticlesGridSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const [isPageTransitioning, setIsPageTransitioning] = useState(false);

  const activeCategory = searchParams.get('category')?.trim() || '';
  const activeSubcategory = searchParams.get('subcategory')?.trim() || '';
  const searchQuery = searchParams.get('q')?.trim() || '';
  const rawPage = Number(searchParams.get('page') || '1');
  const requestedPage =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const { data: apiCategories } = useQuery<CategoryTab[]>({
    queryKey: ['blog-banner-categories'],
    queryFn: async () => {
      try {
        const response = await generalInstance.get('/blog/categories/');
        const rawList = Array.isArray(response.data?.results)
          ? response.data.results
          : Array.isArray(response.data)
            ? response.data
            : [];
        if (rawList.length === 0) return [];
        return normalizeApiCategoriesTree(
          rawList as Array<Record<string, unknown>>,
        );
      } catch {
        return [];
      }
    },
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });

  const allCategoryTabs = useMemo<CategoryTab[]>(() => {
    if (apiCategories && apiCategories.length > 0) {
      return [DEFAULT_BANNER_CATEGORIES[0], ...apiCategories];
    }
    return [DEFAULT_BANNER_CATEGORIES[0]];
  }, [apiCategories]);

  const { activeParentTab, activeSubcategoryTab } = useMemo<{
    activeParentTab: CategoryTab | null;
    activeSubcategoryTab: SubcategoryTab | null;
  }>(() => {
    if (!activeCategory && !activeSubcategory) {
      return { activeParentTab: null, activeSubcategoryTab: null };
    }

    const directParent = allCategoryTabs.find(
      (cat) => cat.slug === activeCategory && cat.slug !== '',
    );
    if (directParent) {
      const subMatch = activeSubcategory
        ? directParent.subcategories?.find(
            (sub) => sub.slug === activeSubcategory,
          ) ?? null
        : null;
      return { activeParentTab: directParent, activeSubcategoryTab: subMatch };
    }

    for (const tab of allCategoryTabs) {
      const matchedSub = tab.subcategories?.find(
        (sub) =>
          sub.slug === activeSubcategory || sub.slug === activeCategory,
      );
      if (matchedSub) {
        return { activeParentTab: tab, activeSubcategoryTab: matchedSub };
      }
    }

    return { activeParentTab: null, activeSubcategoryTab: null };
  }, [allCategoryTabs, activeCategory, activeSubcategory]);

  const activeCategoryTitle = useMemo(() => {
    if (activeParentTab?.title) return activeParentTab.title;
    if (!activeCategory) return '';
    return CATEGORY_LABELS[activeCategory] || activeCategory;
  }, [activeParentTab, activeCategory]);

  const activeSubcategoryTitle = useMemo(() => {
    if (activeSubcategoryTab?.title) return activeSubcategoryTab.title;
    return activeSubcategory;
  }, [activeSubcategoryTab, activeSubcategory]);

  const effectiveCategorySlug =
    activeSubcategoryTab?.slug || activeSubcategory || activeParentTab?.slug || activeCategory;

  const { data: apiPaginatedData, isFetching, isLoading } = useQuery<{
    items: EngagingBlogItem[];
    totalCount: number;
    totalPages: number;
  } | null>({
    queryKey: [
      'blog-archive-grid',
      effectiveCategorySlug,
      searchQuery,
      requestedPage,
    ],
    queryFn: async () => {
      try {
        const params: Record<string, string | number> = {
          page: requestedPage,
          page_size: PAGE_SIZE,
          ordering: '-published_date,-id',
        };
        if (effectiveCategorySlug) params.category = effectiveCategorySlug;
        if (searchQuery) params.search = searchQuery;

        const response = await generalInstance.get('/blog/articles/', {
          params,
        });
        const results = Array.isArray(response.data?.results)
          ? response.data.results
          : Array.isArray(response.data)
            ? response.data
            : [];

        if (results.length === 0) {
          return null;
        }

        const totalCount =
          typeof response.data?.count === 'number' && response.data.count > 0
            ? response.data.count
            : results.length;
        const totalPages =
          typeof response.data?.total_pages === 'number' &&
          response.data.total_pages > 0
            ? response.data.total_pages
            : Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

        return {
          items: sortArticlesNewestFirst(results.map(mapApiEngagingArticle)),
          totalCount,
          totalPages,
        };
      } catch {
        return null;
      }
    },
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });

  const { items, totalCount, totalPages, currentPage } = useMemo(() => {
    if (apiPaginatedData && apiPaginatedData.items.length > 0) {
      const safePage = Math.min(requestedPage, apiPaginatedData.totalPages);
      return {
        items: apiPaginatedData.items,
        totalCount: apiPaginatedData.totalCount,
        totalPages: apiPaginatedData.totalPages,
        currentPage: safePage,
      };
    }

    return {
      items: [] as EngagingBlogItem[],
      totalCount: 0,
      totalPages: 1,
      currentPage: 1,
    };
  }, [apiPaginatedData, requestedPage]);

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages || nextPage === currentPage) {
      return;
    }

    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
    }

    setIsPageTransitioning(true);

    const params = new URLSearchParams(searchParams.toString());
    params.set('view', 'articles');
    if (nextPage === 1) {
      params.delete('page');
    } else {
      params.set('page', String(nextPage));
    }
    pushBlogQueryUrl(params);

    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    transitionTimerRef.current = setTimeout(() => {
      setIsPageTransitioning(false);
      transitionTimerRef.current = null;
    }, 240);
  };

  const handleClearSubcategory = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('view', 'articles');
    if (activeParentTab?.slug) {
      params.set('category', activeParentTab.slug);
    }
    params.delete('subcategory');
    params.delete('page');
    pushBlogQueryUrl(params);
  };

  const handleBackToMagazine = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('view');
    params.delete('page');
    pushBlogQueryUrl(params);
  };

  const paginationItems = useMemo(
    () => buildPaginationItems(currentPage, totalPages),
    [currentPage, totalPages],
  );

  const sectionHeading = activeSubcategoryTitle
    ? `مقاله‌های ${activeCategoryTitle} — ${activeSubcategoryTitle}`
    : activeCategoryTitle
      ? `مقاله‌های ${activeCategoryTitle}`
      : 'همه مقالات وبلاگ';

  const startIndex = totalCount === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(currentPage * PAGE_SIZE, totalCount);
  const showSkeleton = isLoading || isFetching || isPageTransitioning;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="blog-articles-grid-heading"
      className="mt-6 w-full scroll-mt-24 sm:mt-10"
    >
      {/* Top Bar: Heading & Count (Right) + Subcategory Reset & Return to Magazine Button (Left) */}
      <div className="mb-5 flex flex-col items-stretch justify-between gap-3 sm:mb-6 sm:flex-row sm:items-center sm:gap-4">
        <div className="text-right">
          <h2
            id="blog-articles-grid-heading"
            className="text-base font-extrabold tracking-tight text-zinc-900 sm:text-xl"
          >
            {sectionHeading}
          </h2>
          <div className="mt-1 text-xs font-medium text-zinc-500 sm:mt-1.5 sm:text-sm sm:text-zinc-400 tabular-nums">
            {showSkeleton ? (
              <Skeleton className="mt-1 inline-block h-4 w-44 rounded-md bg-zinc-200/70" />
            ) : totalCount > 0 ? (
              `نمایش ${toPersianDigits(startIndex)} تا ${toPersianDigits(endIndex)} از ${toPersianDigits(totalCount)} مقاله (مرتب‌شده از جدیدترین)`
            ) : (
              'مقاله‌ای یافت نشد'
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {activeSubcategoryTitle && activeParentTab && (
            <button
              type="button"
              onClick={handleClearSubcategory}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#4E5EE8]/25 bg-[#EEF0FF]/70 px-3.5 text-xs font-bold text-[#4E5EE8] transition hover:bg-[#EEF0FF] active:scale-95 sm:h-10 sm:min-h-0 sm:flex-initial sm:px-4"
            >
              <Layers className="size-4 shrink-0" />
              <span>همه {activeParentTab.title}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleBackToMagazine}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-zinc-200/80 bg-white px-3.5 text-xs font-bold text-zinc-700 shadow-xs transition hover:bg-zinc-50 active:scale-95 sm:h-10 sm:min-h-0 sm:flex-initial sm:px-4"
          >
            <ArrowRight className="size-4 shrink-0" />
            <span>بازگشت به نمای مجله</span>
          </button>
        </div>
      </div>

      {/* 4-Column Blog Cards Grid with Smooth Transition & Site Skeleton */}
      <AnimatePresence mode="wait" initial={false}>
        {showSkeleton ? (
          <motion.div
            key={`skeleton-${effectiveCategorySlug}-${currentPage}`}
            initial={prefersReducedMotion ? false : { opacity: 0.4 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4"
          >
            {Array.from({ length: PAGE_SIZE }).map((_, idx) => (
              <BlogCardSkeleton key={idx} />
            ))}
          </motion.div>
        ) : items.length === 0 ? (
          <motion.div
            key="empty-articles"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="rounded-2xl bg-white px-6 py-14 text-center text-sm font-semibold text-zinc-400 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.03)]"
          >
            مقاله‌ای با این مشخصات یافت نشد.
          </motion.div>
        ) : (
          <motion.div
            key={`grid-${effectiveCategorySlug}-${searchQuery}-${currentPage}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4"
          >
            {items.map((blog) => (
              <article
                key={blog.id}
                className="group flex h-full flex-col rounded-2xl border border-zinc-100/80 bg-white p-2.5 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.03)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_0.75rem_1.5rem_rgba(0,0,0,0.06)] sm:p-3"
              >
                {/* Top Image + Category/Subcategory Badge */}
                <Link
                  href={`/blog/${encodeURIComponent(blog.slug)}`}
                  className="relative block h-44 w-full overflow-hidden rounded-xl bg-zinc-100 sm:h-48"
                >
                  <ResilientGridCardImage
                    src={blog.image}
                    alt={blog.title}
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 23vw"
                  />
                  <span className="absolute right-2.5 top-2.5 z-10 inline-flex items-center justify-center rounded-lg bg-[#4E5EE8] px-3 py-1 text-[11px] font-semibold text-white shadow-sm sm:right-3 sm:top-3 sm:px-3.5 sm:py-1.5">
                    {blog.subcategoryTitle || blog.categoryTitle}
                  </span>
                </Link>

                {/* Title + Summary */}
                <div className="mt-3 flex flex-1 flex-col gap-2 px-1 text-right sm:mt-3.5 sm:px-1.5">
                  <Link href={`/blog/${encodeURIComponent(blog.slug)}`}>
                    <h3 className="line-clamp-2 text-[14px] font-extrabold leading-6 text-zinc-900 transition-colors duration-200 group-hover:text-[#4E5EE8] sm:line-clamp-1 sm:truncate sm:text-[15px]">
                      {blog.title}
                    </h3>
                  </Link>

                  <p className="line-clamp-3 h-[3.95rem] overflow-hidden text-justify text-xs font-medium leading-[1.3125rem] text-zinc-400 sm:line-clamp-4 sm:h-[5.25rem]">
                    {blog.summary}
                  </p>

                  {/* Read More Button + Numeric Date */}
                  <div className="mt-auto flex items-center justify-between pt-2.5 sm:pt-3">
                    <Link
                      href={`/blog/${encodeURIComponent(blog.slug)}`}
                      className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-zinc-100 px-4 text-xs font-bold text-zinc-800 transition-colors duration-200 hover:bg-[#252525] hover:text-white sm:h-10 sm:min-h-0 sm:px-5"
                    >
                      مطالعه بیشتر
                    </Link>

                    <span className="text-xs font-bold tracking-wide text-zinc-700 tabular-nums">
                      {blog.dateNumeric}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Centered Pagination Bar (< 1 2 3 ... 6 >) */}
      {totalPages > 1 && (
        <nav
          aria-label="صفحه‌بندی مقالات"
          dir="ltr"
          className="mt-8 flex flex-wrap items-center justify-center gap-1.5 sm:mt-10 sm:gap-2"
        >
          <button
            type="button"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage <= 1 || showSkeleton}
            aria-label="صفحه قبلی"
            className="flex size-10 items-center justify-center rounded-lg border border-zinc-200/80 bg-white text-zinc-600 transition-all duration-200 hover:bg-zinc-50 active:scale-95 disabled:cursor-default disabled:opacity-40 sm:size-9"
          >
            <ChevronLeft className="size-4" />
          </button>

          {paginationItems.map((entry, idx) =>
            entry === 'ellipsis' ? (
              <span
                key={`ellipsis-${idx}`}
                className="flex size-10 select-none items-center justify-center rounded-lg border border-zinc-200/80 bg-white text-xs font-bold text-zinc-500 sm:size-9"
              >
                ...
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                onClick={() => handlePageChange(entry)}
                disabled={showSkeleton}
                aria-label={`صفحه ${toPersianDigits(entry)}`}
                aria-current={entry === currentPage ? 'page' : undefined}
                className={`flex size-10 items-center justify-center rounded-lg border text-xs font-bold transition-all duration-200 active:scale-95 tabular-nums sm:size-9 ${
                  entry === currentPage
                    ? 'border-[#252525] bg-[#252525] text-white shadow-sm'
                    : 'border-zinc-200/80 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
                }`}
              >
                {toPersianDigits(entry)}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage >= totalPages || showSkeleton}
            aria-label="صفحه بعدی"
            className="flex size-10 items-center justify-center rounded-lg border border-zinc-200/80 bg-white text-zinc-600 transition-all duration-200 hover:bg-zinc-50 active:scale-95 disabled:cursor-default disabled:opacity-40 sm:size-9"
          >
            <ChevronRight className="size-4" />
          </button>
        </nav>
      )}
    </section>
  );
}

