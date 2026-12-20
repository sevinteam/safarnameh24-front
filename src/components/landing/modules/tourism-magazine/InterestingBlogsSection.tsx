'use client';

import 'swiper/css';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';
import { Autoplay, Navigation } from 'swiper/modules';
import { generalInstance } from '@/utils/services';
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
} from './blogArticlesData';

function ResilientBlogCardImage({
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

export default function InterestingBlogsSection() {
  const swiperRef = useRef<SwiperType | null>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);

  const searchParams = useSearchParams();
  const activeCategory = searchParams.get('category')?.trim() || '';
  const activeSubcategory = searchParams.get('subcategory')?.trim() || '';
  const searchQuery = searchParams.get('q')?.trim() || '';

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
    staleTime: 1000 * 60 * 10,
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

  const { data: apiBlogs } = useQuery<EngagingBlogItem[]>({
    queryKey: ['blog-engaging-articles', effectiveCategorySlug, searchQuery],
    queryFn: async () => {
      try {
        if (!effectiveCategorySlug && !searchQuery) {
          const engagingNoPagRes = await generalInstance.get(
            '/blog/articles/engaging-no-pagination/',
          );
          const directList = Array.isArray(engagingNoPagRes.data)
            ? engagingNoPagRes.data
            : Array.isArray(engagingNoPagRes.data?.results)
              ? engagingNoPagRes.data.results
              : [];
          if (directList.length > 0) {
            return directList.map(mapApiEngagingArticle);
          }

          const engagingRes = await generalInstance.get('/blog/articles/', {
            params: { engaging: true },
          });
          const engagingList = Array.isArray(engagingRes.data?.results)
            ? engagingRes.data.results
            : Array.isArray(engagingRes.data)
              ? engagingRes.data
              : [];
          if (engagingList.length > 0) {
            return engagingList.map(mapApiEngagingArticle);
          }
        }

        const params: Record<string, string> = {};
        if (effectiveCategorySlug) params.category = effectiveCategorySlug;
        if (searchQuery) params.q = searchQuery;
        const generalRes = await generalInstance.get('/blog/articles/', {
          params,
        });
        const generalList = Array.isArray(generalRes.data?.results)
          ? generalRes.data.results
          : Array.isArray(generalRes.data)
            ? generalRes.data
            : [];
        return generalList.map(mapApiEngagingArticle);
      } catch {
        return [];
      }
    },
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  const blogs = useMemo<EngagingBlogItem[]>(() => {
    if (apiBlogs && apiBlogs.length > 0) {
      return sortArticlesNewestFirst(apiBlogs);
    }
    return [];
  }, [apiBlogs]);

  const syncNavigationState = (swiper: SwiperType) => {
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  };

  const sectionHeading = activeSubcategoryTitle
    ? `مقاله‌های ${activeCategoryTitle} — ${activeSubcategoryTitle}`
    : activeCategoryTitle
      ? `مقاله‌های ${activeCategoryTitle}`
      : 'بلاگ های جذاب';

  const sectionSubtitle = activeSubcategoryTitle
    ? `جدیدترین مقاله‌های زیردسته ${activeSubcategoryTitle} در بخش ${activeCategoryTitle}`
    : activeCategoryTitle
      ? `جدیدترین و خواندنی‌ترین مقاله‌های دسته‌بندی ${activeCategoryTitle} در زروان تریپ`
      : 'بلاگ های محبوب و جذاب زروان تریپ حتما بخون!';

  const handleViewMoreArticles = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('view', 'articles');
    params.delete('page');
    pushBlogQueryUrl(params);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section
      aria-labelledby="engaging-blogs-heading"
      className="mt-10 w-full sm:mt-14"
    >
      {/* Top Header: Right Title/Subtitle + Left View More & Prev/Next Buttons */}
      <div className="mb-4 flex items-start justify-between gap-3 sm:mb-6 sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1 text-right">
          <h2
            id="engaging-blogs-heading"
            className="text-base font-extrabold tracking-tight text-zinc-900 sm:text-xl"
          >
            {sectionHeading}
          </h2>
          <p className="mt-1 text-xs font-medium text-zinc-500 sm:mt-1.5 sm:text-sm sm:text-zinc-400">
            {sectionSubtitle}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={handleViewMoreArticles}
            className="inline-flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-xl bg-zinc-200/70 px-3.5 text-xs font-bold text-zinc-800 transition-colors duration-200 hover:bg-zinc-200 active:scale-95 sm:h-10 sm:bg-zinc-200/60 sm:px-4"
          >
            <span>مشاهده بیشتر</span>
          </button>

          <button
            type="button"
            onClick={() => swiperRef.current?.slidePrev()}
            disabled={isBeginning}
            aria-label="اسلاید قبلی"
            className="hidden size-10 items-center justify-center rounded-xl bg-zinc-200/60 text-zinc-700 transition-colors duration-200 hover:bg-zinc-200 active:scale-95 disabled:cursor-default disabled:opacity-40 sm:flex"
          >
            <ChevronRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => swiperRef.current?.slideNext()}
            disabled={isEnd}
            aria-label="اسلاید بعدی"
            className="hidden size-10 items-center justify-center rounded-xl bg-zinc-200/60 text-zinc-700 transition-colors duration-200 hover:bg-zinc-200 active:scale-95 disabled:cursor-default disabled:opacity-40 sm:flex"
          >
            <ChevronLeft className="size-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Carousel Cards */}
      {blogs.length === 0 ? (
        <div className="rounded-2xl bg-white px-6 py-12 text-center text-sm font-semibold text-zinc-400 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.03)]">
          مقاله‌ای در این دسته‌بندی یافت نشد.
        </div>
      ) : (
        <Swiper
          key={`${effectiveCategorySlug || 'all'}-${searchQuery}`}
          dir="rtl"
          modules={[Navigation, Autoplay]}
          speed={500}
          spaceBetween={14}
          autoplay={{
            delay: 4500,
            pauseOnMouseEnter: true,
          }}
          breakpoints={{
            0: { slidesPerView: 1.15, spaceBetween: 14 },
            520: { slidesPerView: 1.85, spaceBetween: 16 },
            768: { slidesPerView: 2.5, spaceBetween: 20 },
            1024: { slidesPerView: 3.35, spaceBetween: 20 },
            1280: { slidesPerView: 3.65, spaceBetween: 20 },
          }}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
            syncNavigationState(swiper);
          }}
          onSlideChange={syncNavigationState}
          onResize={syncNavigationState}
          className="overflow-hidden rounded-2xl [&>.swiper-wrapper]:rounded-2xl"
        >
          {blogs.map((blog) => (
            <SwiperSlide key={blog.id} className="!h-auto select-none">
              <article className="group flex h-full flex-col rounded-2xl bg-white p-2.5 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.03)] sm:p-3">
                {/* Top Image + Category/Subcategory Badge */}
                <Link
                  href={`/blog/${encodeURIComponent(blog.slug)}`}
                  className="relative block h-44 w-full overflow-hidden rounded-xl bg-zinc-100 sm:h-48"
                >
                  <ResilientBlogCardImage
                    src={blog.image}
                    alt={blog.title}
                    sizes="(max-width: 640px) 85vw, (max-width: 1024px) 42vw, 28vw"
                  />
                  <span className="absolute right-2.5 top-2.5 z-10 inline-flex items-center justify-center rounded-lg bg-[#4E5EE8] px-3 py-1 text-[11px] font-semibold text-white shadow-sm sm:right-3 sm:top-3 sm:px-3.5 sm:py-1.5">
                    {blog.subcategoryTitle || blog.categoryTitle}
                  </span>
                </Link>

                {/* Title + Summary */}
                <div className="mt-3 flex flex-1 flex-col gap-2 px-1 text-right sm:mt-3.5 sm:px-1.5">
                  <Link href={`/blog/${encodeURIComponent(blog.slug)}`}>
                    <h3 className="line-clamp-2 min-h-[2.75rem] text-[14px] font-extrabold leading-[1.375rem] text-zinc-900 transition-colors duration-200 group-hover:text-[#4E5EE8] sm:line-clamp-1 sm:min-h-0 sm:truncate sm:text-[15px]">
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
                      className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-zinc-100 px-4 text-xs font-bold text-zinc-800 transition-colors duration-200 hover:bg-[#252525] hover:text-white sm:h-10 sm:px-5"
                    >
                      مطالعه بیشتر
                    </Link>

                    <span className="text-xs font-bold tracking-wide text-zinc-700 tabular-nums">
                      {blog.dateNumeric}
                    </span>
                  </div>
                </div>
              </article>
            </SwiperSlide>
          ))}
        </Swiper>
      )}
    </section>
  );
}

