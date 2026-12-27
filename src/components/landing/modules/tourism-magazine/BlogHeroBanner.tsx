'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  FolderTree,
  LayoutGrid,
  ListFilter,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { generalInstance } from '@/utils/services';
import {
  CategoryTab,
  DEFAULT_BANNER_CATEGORIES,
  findCategoryPathBySlugs,
  normalizeApiCategoriesTree,
  pushBlogQueryUrl,
  SubcategoryTab,
  toPersianDigits,
} from './blogArticlesData';

const ALL_ARTICLES_TAB: CategoryTab = DEFAULT_BANNER_CATEGORIES[0];

function HorizontalChipRail({
  children,
  expanded,
  fadeFromClass = 'from-white',
  activeKey,
  itemCount,
  scrollPaddingClass = '',
}: {
  children: React.ReactNode;
  expanded: boolean;
  fadeFromClass?: string;
  activeKey: string;
  itemCount: number;
  scrollPaddingClass?: string;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollStart, setCanScrollStart] = useState(false);
  const [canScrollEnd, setCanScrollEnd] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el || expanded) {
      setCanScrollStart(false);
      setCanScrollEnd(false);
      return;
    }
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const current = Math.abs(el.scrollLeft);
    setCanScrollStart(maxScroll > 6 && current > 4);
    setCanScrollEnd(maxScroll > 6 && current < maxScroll - 4);
  }, [expanded]);

  useEffect(() => {
    updateScrollState();
    const el = scrollRef.current;
    if (!el) return;

    const onResize = () => updateScrollState();
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', onResize);
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateScrollState)
        : null;
    ro?.observe(el);

    return () => {
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [updateScrollState, itemCount]);

  useEffect(() => {
    if (expanded) return;
    const el = scrollRef.current;
    if (!el) return;
    const activeBtn = el.querySelector<HTMLElement>('[data-active-chip="true"]');
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeKey, expanded]);

  const scrollRail = (direction: 'start' | 'end') => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = Math.max(220, Math.round(el.clientWidth * 0.65));
    // In RTL, "start" (right) is positive delta and "end" (left) is negative delta
    el.scrollBy({
      left: direction === 'start' ? distance : -distance,
      behavior: 'smooth',
    });
  };

  if (expanded) {
    return (
      <div
        className={`flex flex-wrap items-center gap-2 pt-0.5 ${scrollPaddingClass}`}
      >
        {children}
      </div>
    );
  }

  return (
    <div className="relative flex items-center">
      {canScrollStart && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l ${fadeFromClass} to-transparent`}
          />
          <button
            type="button"
            onClick={() => scrollRail('start')}
            aria-label="اسکرول به راست"
            className="absolute right-0 z-20 hidden size-7 items-center justify-center rounded-lg border border-zinc-200/90 bg-white text-zinc-700 shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition hover:border-zinc-300 hover:text-zinc-950 active:scale-95 sm:flex"
          >
            <ChevronRight className="size-3.5" />
          </button>
        </>
      )}

      <div
        ref={scrollRef}
        className={`scrollbar-hide flex w-full flex-nowrap items-center gap-2 overflow-x-auto overscroll-x-contain py-0.5 ${scrollPaddingClass}`}
      >
        {children}
      </div>

      {canScrollEnd && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r ${fadeFromClass} to-transparent`}
          />
          <button
            type="button"
            onClick={() => scrollRail('end')}
            aria-label="اسکرول به چپ"
            className="absolute left-0 z-20 hidden size-7 items-center justify-center rounded-lg border border-zinc-200/90 bg-white text-zinc-700 shadow-[0_2px_8px_rgba(0,0,0,0.08)] transition hover:border-zinc-300 hover:text-zinc-950 active:scale-95 sm:flex"
          >
            <ChevronLeft className="size-3.5" />
          </button>
        </>
      )}
    </div>
  );
}

export default function BlogHeroBanner() {
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();
  const activeCategorySlug = searchParams.get('category')?.trim() || '';
  const activeSubcategorySlug = searchParams.get('subcategory')?.trim() || '';
  const activeChildSlug = searchParams.get('child')?.trim() || '';
  const activeQuery = searchParams.get('q')?.trim() || '';
  const isArticlesView = searchParams.get('view') === 'articles';
  const prefersReducedMotion = useReducedMotion();

  const [isSearchOpen, setIsSearchOpen] = useState(Boolean(activeQuery));
  const [queryInput, setQueryInput] = useState(activeQuery);
  const [collapsedForSlug, setCollapsedForSlug] = useState<string | null>(null);
  const [collapsedSubForSlug, setCollapsedSubForSlug] = useState<string | null>(
    null,
  );
  const [isSubExpanded, setIsSubExpanded] = useState(false);
  const [subFilterQuery, setSubFilterQuery] = useState('');
  const [isChildExpanded, setIsChildExpanded] = useState(false);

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

  const tabs = useMemo<CategoryTab[]>(() => {
    if (apiCategories && apiCategories.length > 0) {
      return [ALL_ARTICLES_TAB, ...apiCategories];
    }
    return [ALL_ARTICLES_TAB];
  }, [apiCategories]);

  const { activeParentTab, activeSubcategoryTab, activeChildTab } = useMemo<{
    activeParentTab: CategoryTab;
    activeSubcategoryTab: SubcategoryTab | null;
    activeChildTab: SubcategoryTab | null;
  }>(() => {
    const resolved = findCategoryPathBySlugs(
      tabs,
      activeCategorySlug,
      activeSubcategorySlug,
      activeChildSlug,
    );
    if (resolved.parentTab) {
      return {
        activeParentTab: resolved.parentTab,
        activeSubcategoryTab: resolved.subcategoryTab,
        activeChildTab: resolved.childTab,
      };
    }

    if (activeCategorySlug) {
      return {
        activeParentTab: {
          id: activeCategorySlug,
          title: activeCategorySlug,
          slug: activeCategorySlug,
          description: DEFAULT_BANNER_CATEGORIES[0].description,
        },
        activeSubcategoryTab: null,
        activeChildTab: null,
      };
    }

    return {
      activeParentTab: tabs[0],
      activeSubcategoryTab: null,
      activeChildTab: null,
    };
  }, [tabs, activeCategorySlug, activeSubcategorySlug, activeChildSlug]);

  const effectiveApiCategorySlug =
    activeChildTab?.slug ||
    activeChildSlug ||
    activeSubcategoryTab?.slug ||
    activeSubcategorySlug ||
    activeParentTab.slug;

  const { data: liveArticlesCount } = useQuery<number | null>({
    queryKey: ['blog-banner-articles-count', effectiveApiCategorySlug, activeQuery],
    queryFn: async () => {
      try {
        const params: Record<string, string> = {};
        if (effectiveApiCategorySlug) params.category = effectiveApiCategorySlug;
        if (activeQuery) params.search = activeQuery;
        const response = await generalInstance.get('/blog/articles/', {
          params,
        });
        if (typeof response.data?.count === 'number' && response.data.count > 0) {
          return response.data.count;
        }
        if (
          Array.isArray(response.data?.results) &&
          response.data.results.length > 0
        ) {
          return response.data.results.length;
        }
        if (Array.isArray(response.data) && response.data.length > 0) {
          return response.data.length;
        }
        return null;
      } catch {
        return null;
      }
    },
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });

  const displayedTitle = activeChildTab
    ? `${activeSubcategoryTab?.title || activeParentTab.title} — ${activeChildTab.title}`
    : activeSubcategoryTab
      ? `${activeParentTab.title} — ${activeSubcategoryTab.title}`
      : activeParentTab.slug === ''
        ? 'مجله گردشگری'
        : activeParentTab.title;

  const displayedDescription =
    activeChildTab?.description ||
    activeSubcategoryTab?.description ||
    activeParentTab.description ||
    'راهنماهای کاربردی، تحلیل تجربه و ایده‌هایی که دانسته‌ها را به خروجی حرفه‌ای تبدیل می‌کنند.';

  const displayedCount =
    liveArticlesCount ??
    (!activeQuery && activeChildTab && typeof activeChildTab.articleCount === 'number'
      ? activeChildTab.articleCount
      : !activeQuery &&
          activeSubcategoryTab &&
          typeof activeSubcategoryTab.articleCount === 'number'
        ? activeSubcategoryTab.articleCount
        : !activeQuery &&
            !activeSubcategoryTab &&
            typeof activeParentTab.articleCount === 'number'
          ? activeParentTab.articleCount
          : 0);

  const handleCategorySelect = (slug: string) => {
    const targetTab = tabs.find((tab) => tab.slug === slug);
    const hasSubcategories =
      Boolean(targetTab?.subcategories && targetTab.subcategories.length > 0);

    if (slug && slug === activeParentTab.slug && hasSubcategories) {
      setCollapsedForSlug((prev) => (prev === slug ? null : slug));
      return;
    }

    setCollapsedForSlug(null);
    setCollapsedSubForSlug(null);
    setSubFilterQuery('');
    setIsSubExpanded(false);
    setIsChildExpanded(false);
    const params = new URLSearchParams(paramsKey);
    if (slug) {
      params.set('category', slug);
    } else {
      params.delete('category');
    }
    params.delete('subcategory');
    params.delete('child');
    params.delete('page');
    pushBlogQueryUrl(params);
  };

  const handleSubcategorySelect = (subSlug: string) => {
    const targetSub = activeParentTab.subcategories?.find(
      (sub) => sub.slug === subSlug,
    );
    const hasChildren = Boolean(
      targetSub?.children && targetSub.children.length > 0,
    );

    if (subSlug && subSlug === activeSubcategoryTab?.slug && hasChildren) {
      setCollapsedSubForSlug((prev) => (prev === subSlug ? null : subSlug));
      return;
    }

    setCollapsedSubForSlug(null);
    setIsChildExpanded(false);
    const params = new URLSearchParams(paramsKey);
    if (activeParentTab.slug) {
      params.set('category', activeParentTab.slug);
    }
    if (subSlug) {
      params.set('subcategory', subSlug);
    } else {
      params.delete('subcategory');
    }
    params.delete('child');
    params.delete('page');
    pushBlogQueryUrl(params);
  };

  const handleChildCategorySelect = (childSlug: string) => {
    const params = new URLSearchParams(paramsKey);
    if (activeParentTab.slug) {
      params.set('category', activeParentTab.slug);
    }
    if (activeSubcategoryTab?.slug) {
      params.set('subcategory', activeSubcategoryTab.slug);
    }
    if (childSlug) {
      params.set('child', childSlug);
    } else {
      params.delete('child');
    }
    params.delete('page');
    pushBlogQueryUrl(params);
  };

  const handleToggleArticlesView = () => {
    const params = new URLSearchParams(paramsKey);
    if (isArticlesView) {
      params.delete('view');
    } else {
      params.set('view', 'articles');
    }
    params.delete('page');
    pushBlogQueryUrl(params);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(paramsKey);
    const trimmed = queryInput.trim();
    if (trimmed) {
      params.set('q', trimmed);
    } else {
      params.delete('q');
    }
    params.delete('page');
    pushBlogQueryUrl(params);
  };

  const handleClearSearch = () => {
    setQueryInput('');
    setIsSearchOpen(false);
    if (activeQuery) {
      const params = new URLSearchParams(paramsKey);
      params.delete('q');
      params.delete('page');
      pushBlogQueryUrl(params);
    }
  };

  const activeSubcategories = activeParentTab.subcategories ?? [];
  const activeChildCategories = activeSubcategoryTab?.children ?? [];
  const isSubdrawerOpen =
    activeSubcategories.length > 0 && collapsedForSlug !== activeParentTab.slug;
  const isChildDrawerOpen =
    activeChildCategories.length > 0 &&
    collapsedSubForSlug !== activeSubcategoryTab?.slug;

  return (
    <section
      aria-label="معرفی دسته‌بندی مجله گردشگری"
      className="relative mt-1 w-full overflow-hidden rounded-[20px] border border-zinc-200/75 bg-white px-4 py-5 shadow-[0_6px_28px_rgba(0,0,0,0.03)] sm:mt-2 sm:rounded-[26px] sm:px-8 sm:py-7"
    >
      {/* Background Soft Red Glow & Architectural Grid with On-Line White Highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute -left-20 -top-24 h-[230px] w-[300px] transform-gpu rounded-full opacity-45 blur-2xl will-change-transform sm:-left-16 sm:-top-20 sm:h-[340px] sm:w-[600px] sm:opacity-100"
          style={{
            background:
              'radial-gradient(circle at 28% 35%, rgba(243, 15, 38, 0.72) 0%, rgba(243, 15, 38, 0.42) 40%, rgba(243, 15, 38, 0.14) 65%, rgba(255, 255, 255, 0) 85%)',
          }}
        />
        <div
          className="absolute inset-y-0 left-0 w-3/5"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255, 255, 255, 0.55) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.55) 1px, transparent 1px)',
            backgroundSize: '88px 60px',
            maskImage:
              'linear-gradient(to right, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.5) 55%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to right, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.5) 55%, transparent 100%)',
          }}
        >
          <motion.span
            className="absolute left-[184px] top-[59.5px] hidden h-[2px] w-8 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] sm:block"
            animate={
              prefersReducedMotion
                ? undefined
                : { x: [0, 40, 0], opacity: [0.45, 1, 0.45] }
            }
            transition={{
              duration: 3.6,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
          <motion.span
            className="absolute left-[87.5px] top-[66px] hidden h-6 w-[2px] rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] sm:block"
            animate={
              prefersReducedMotion
                ? undefined
                : { y: [0, 24, 0], opacity: [0.4, 1, 0.4] }
            }
            transition={{
              duration: 4.2,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 0.6,
            }}
          />
          <motion.span
            className="absolute left-[175.5px] top-[154px] hidden h-5 w-[2px] rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] sm:block"
            animate={
              prefersReducedMotion
                ? undefined
                : { y: [0, -28, 0], opacity: [0.5, 1, 0.5] }
            }
            transition={{
              duration: 3.8,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 1.1,
            }}
          />
          <motion.span
            className="absolute left-[312px] top-[179.5px] hidden h-[2px] w-8 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] sm:block"
            animate={
              prefersReducedMotion
                ? undefined
                : { x: [0, -40, 0], opacity: [0.45, 1, 0.45] }
            }
            transition={{
              duration: 4.4,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 0.3,
            }}
          />
        </div>
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col justify-between gap-4 sm:gap-5">
        {/* Top Area: Title + Badge (Right) & View Articles + Search Article Action (Left) */}
        <div className="flex flex-col items-stretch justify-between gap-3.5 sm:flex-row sm:items-start sm:gap-4">
          {/* Right: Heading + Count Badge + Subtitle */}
          <div className="text-right">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full bg-[#F30F26] ring-4 ring-[#F30F26]/20"
              />
              <h1 className="text-xl font-black tracking-tight text-zinc-900 sm:text-3xl">
                {displayedTitle}
              </h1>
              <span className="inline-flex items-center justify-center rounded-lg bg-[#F30F26] px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_6px_16px_rgba(243,15,38,0.28)] tabular-nums">
                {toPersianDigits(displayedCount)} مقاله
              </span>
            </div>

            <p className="mt-2 max-w-2xl text-xs font-medium leading-6 text-zinc-500 sm:mt-2.5 sm:text-sm sm:text-zinc-400">
              {displayedDescription}
            </p>
          </div>

          {/* Left: View All Articles + Search Article Buttons */}
          <div className="grid w-full shrink-0 grid-cols-2 items-center gap-2 sm:flex sm:w-auto sm:flex-wrap sm:gap-2.5 sm:self-start">
            <button
              type="button"
              onClick={handleToggleArticlesView}
              className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold shadow-[0_6px_20px_rgba(0,0,0,0.05)] transition active:scale-95 sm:min-h-0 sm:px-4 ${
                isArticlesView
                  ? 'border-[#252525] bg-[#252525] text-white hover:bg-zinc-800'
                  : 'border-[#F30F26]/20 bg-white text-zinc-800 hover:border-[#F30F26]/40 hover:bg-[#FFF1F2]/70'
              } ${isSearchOpen ? 'col-span-2 sm:col-span-1' : ''}`}
            >
              {isArticlesView ? (
                <>
                  <ArrowRight className="size-4 shrink-0" />
                  <span className="whitespace-nowrap">بازگشت به مجله</span>
                </>
              ) : (
                <>
                  <LayoutGrid className="size-4 shrink-0 text-[#F30F26]" />
                  <span className="whitespace-nowrap">مشاهده مقالات</span>
                </>
              )}
            </button>

            {isSearchOpen ? (
              <form
                onSubmit={handleSearchSubmit}
                className="col-span-2 flex min-h-[42px] items-center gap-2 rounded-xl border border-zinc-200/80 bg-white px-3 py-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.06)] sm:col-span-1 sm:min-h-0"
              >
                <Search className="size-4 shrink-0 text-zinc-500" />
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="عنوان مقاله..."
                  autoFocus
                  className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-zinc-800 outline-none placeholder:text-zinc-400 sm:w-44 sm:flex-initial"
                />
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="بستن جستجو"
                  className="flex size-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 sm:size-6"
                >
                  <X className="size-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-white/80 bg-white px-3.5 py-2.5 text-xs font-bold text-zinc-700 shadow-[0_6px_20px_rgba(0,0,0,0.05)] transition hover:bg-zinc-50 active:scale-95 sm:min-h-0 sm:px-4"
              >
                <Search className="size-4 shrink-0 text-zinc-600" />
                <span className="whitespace-nowrap">جستجو مقاله</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Area: Two-Level Category & Subcategory Filter Tabs (Right-Aligned in RTL) */}
        <div className="flex flex-col pt-0.5 sm:pt-1">
          {/* Row 1: Main Parent Categories (Single-Row Swipeable on Mobile, Wrap on Desktop) */}
          <div className="scrollbar-hide -mx-1 flex flex-nowrap items-start gap-2 overflow-x-auto px-1 pb-0.5 sm:mx-0 sm:flex-wrap sm:gap-2.5 sm:overflow-visible sm:px-0 sm:pb-0">
            {tabs.map((tab) => {
              const isActive = tab.slug === activeParentTab.slug;
              const hasSubcategories =
                Array.isArray(tab.subcategories) && tab.subcategories.length > 0;

              return (
                <div key={tab.id} className="flex shrink-0 flex-col items-center">
                  <button
                    type="button"
                    onClick={() => handleCategorySelect(tab.slug)}
                    aria-expanded={
                      hasSubcategories ? isActive && isSubdrawerOpen : undefined
                    }
                    className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs transition-colors duration-150 active:scale-95 sm:min-h-0 sm:px-4 ${
                      isActive
                        ? 'border-[#F30F26] bg-[#FFF1F2] font-bold text-[#F30F26]'
                        : 'border-zinc-200/80 bg-zinc-50/70 font-semibold text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100/80'
                    }`}
                  >
                    <span>{tab.title}</span>
                    {hasSubcategories && (
                      <ChevronDown
                        className={`size-3.5 transition-transform duration-200 ${
                          isActive && isSubdrawerOpen
                            ? 'rotate-180 text-[#F30F26]'
                            : 'text-zinc-400'
                        }`}
                      />
                    )}
                  </button>
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 block h-[3px] w-6 rounded-full transition-opacity duration-150 ${
                      isActive ? 'bg-[#F30F26] opacity-100' : 'opacity-0'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Row 2: Scalable Multi-Level Subcategory & Child Category Panel */}
          <div
            aria-hidden={!isSubdrawerOpen}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isSubdrawerOpen
                ? 'grid-rows-[1fr] opacity-100'
                : 'pointer-events-none grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="min-h-0 overflow-hidden">
              {activeSubcategories.length > 0 && (() => {
                const normalizedSubQuery = subFilterQuery.trim().toLowerCase();
                const visibleSubcategories = normalizedSubQuery
                  ? activeSubcategories.filter((sub) =>
                      sub.title.toLowerCase().includes(normalizedSubQuery),
                    )
                  : activeSubcategories;
                const canToggleSubExpand = activeSubcategories.length > 6;
                const canToggleChildExpand = activeChildCategories.length > 5;

                return (
                  <div className="pt-2.5 sm:pt-3">
                    <motion.div
                      key={activeParentTab.slug || 'empty'}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                      className="rounded-2xl border border-zinc-200/75 bg-white/95 p-3 shadow-[0_6px_24px_rgba(15,23,42,0.03)] backdrop-blur-sm sm:px-4 sm:py-3.5"
                    >
                      {/* Header Row: Breadcrumb + Compact Actions */}
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[11px] font-bold text-zinc-600 sm:text-xs">
                          <FolderTree className="size-3.5 shrink-0 text-[#F30F26]" aria-hidden="true" />
                          <span className="truncate">زیردسته‌های {activeParentTab.title}</span>
                          <span className="inline-flex shrink-0 items-center rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-500 tabular-nums">
                            {toPersianDigits(activeSubcategories.length)}
                          </span>
                          {activeSubcategoryTab && (
                            <>
                              <ChevronLeft className="size-3 shrink-0 text-zinc-300" aria-hidden="true" />
                              <span className="text-zinc-900">{activeSubcategoryTab.title}</span>
                            </>
                          )}
                          {activeChildTab && (
                            <>
                              <ChevronLeft className="size-3 shrink-0 text-zinc-300" aria-hidden="true" />
                              <span className="text-[#F30F26]">{activeChildTab.title}</span>
                            </>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {isSubExpanded && activeSubcategories.length > 6 && (
                            <label className="relative flex items-center">
                              <Search
                                className="pointer-events-none absolute right-2 size-3 text-zinc-400"
                                aria-hidden="true"
                              />
                              <input
                                type="text"
                                value={subFilterQuery}
                                onChange={(e) => setSubFilterQuery(e.target.value)}
                                placeholder="فیلتر سریع..."
                                className="h-7 w-32 rounded-lg border border-zinc-200 bg-zinc-50/80 pl-6 pr-6 text-[11px] font-medium text-zinc-700 outline-none transition placeholder:text-zinc-400 focus:border-[#F30F26]/40 focus:bg-white sm:w-36"
                              />
                              {subFilterQuery && (
                                <button
                                  type="button"
                                  onClick={() => setSubFilterQuery('')}
                                  aria-label="پاک کردن جستجو"
                                  className="absolute left-1.5 text-zinc-400 hover:text-zinc-700"
                                >
                                  <X className="size-3" />
                                </button>
                              )}
                            </label>
                          )}

                          {activeSubcategoryTab && (
                            <button
                              type="button"
                              onClick={() => handleSubcategorySelect('')}
                              className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-zinc-500 transition-colors hover:bg-[#FFF1F2] hover:text-[#F30F26]"
                            >
                              <RotateCcw className="size-3" aria-hidden="true" />
                              <span className="hidden sm:inline">پاک‌سازی</span>
                            </button>
                          )}

                          {canToggleSubExpand && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsSubExpanded((prev) => !prev);
                                if (isSubExpanded) setSubFilterQuery('');
                              }}
                              className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                                isSubExpanded
                                  ? 'border-zinc-900 bg-zinc-900 text-white'
                                  : 'border-zinc-200/80 bg-zinc-50/80 text-zinc-600 hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900'
                              }`}
                            >
                              <ListFilter className="size-3" aria-hidden="true" />
                              <span>{isSubExpanded ? 'نمای جمع‌وجور' : 'نمایش همه'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Level 2 Subcategories: Single Clean Scroll Rail by Default, Wrapping Grid When Expanded */}
                      <HorizontalChipRail
                        expanded={isSubExpanded}
                        fadeFromClass="from-white"
                        activeKey={activeSubcategoryTab?.slug || ''}
                        itemCount={visibleSubcategories.length}
                      >
                        <button
                          type="button"
                          data-active-chip={!activeSubcategoryTab ? 'true' : undefined}
                          onClick={() => handleSubcategorySelect('')}
                          className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs transition-all duration-150 active:scale-[0.98] sm:h-8 sm:text-[11px] ${
                            !activeSubcategoryTab
                              ? 'bg-zinc-900 font-bold text-white'
                              : 'bg-zinc-100/80 font-semibold text-zinc-700 hover:bg-zinc-200/75 hover:text-zinc-900'
                          }`}
                        >
                          <span>همه {activeParentTab.title}</span>
                        </button>

                        {visibleSubcategories.map((sub) => {
                          const isSubActive = activeSubcategoryTab?.slug === sub.slug;
                          const hasChildren =
                            Array.isArray(sub.children) && sub.children.length > 0;
                          const count =
                            typeof sub.articleCount === 'number' && sub.articleCount > 0
                              ? sub.articleCount
                              : null;

                          return (
                            <button
                              key={sub.id}
                              type="button"
                              data-active-chip={isSubActive ? 'true' : undefined}
                              onClick={() => handleSubcategorySelect(sub.slug)}
                              aria-expanded={
                                hasChildren
                                  ? isSubActive && isChildDrawerOpen
                                  : undefined
                              }
                              className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs transition-all duration-150 active:scale-[0.98] sm:h-8 sm:text-[11px] ${
                                isSubActive
                                  ? 'bg-zinc-900 font-bold text-white'
                                  : 'bg-zinc-100/80 font-semibold text-zinc-700 hover:bg-[#FFF1F2] hover:text-[#F30F26]'
                              }`}
                            >
                              <span>{sub.title}</span>
                              {count !== null && (
                                <span
                                  className={`inline-flex min-w-[18px] items-center justify-center rounded-md px-1 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                                    isSubActive
                                      ? 'bg-white/20 text-white'
                                      : 'bg-white/90 text-zinc-500'
                                  }`}
                                >
                                  {toPersianDigits(count)}
                                </span>
                              )}
                              {hasChildren && (
                                <ChevronDown
                                  className={`size-3 shrink-0 transition-transform duration-200 ${
                                    isSubActive && isChildDrawerOpen
                                      ? 'rotate-180 text-white/80'
                                      : 'text-zinc-400'
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}

                        {normalizedSubQuery && visibleSubcategories.length === 0 && (
                          <span className="px-2 py-1 text-[11px] font-medium text-zinc-400">
                            زیردسته‌ای با این عنوان پیدا نشد.
                          </span>
                        )}
                      </HorizontalChipRail>

                      {/* Level 3 Child Categories: Nested Quiet Surface with Same Scalable Scroll Rail */}
                      <div
                        aria-hidden={!isChildDrawerOpen}
                        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isChildDrawerOpen
                            ? 'grid-rows-[1fr] opacity-100'
                            : 'pointer-events-none grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="min-h-0 overflow-hidden">
                          {activeChildCategories.length > 0 && activeSubcategoryTab && (
                            <motion.div
                              key={activeSubcategoryTab.slug}
                              initial={prefersReducedMotion ? false : { opacity: 0, y: -3 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.18, ease: 'easeOut' }}
                              className="mt-2.5 rounded-xl bg-zinc-50/90 px-2.5 py-2 ring-1 ring-zinc-200/60 sm:px-3 sm:py-2.5"
                            >
                              <div className="mb-1.5 flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-zinc-500">
                                  <CornerDownLeft className="size-3.5 text-[#F30F26]" aria-hidden="true" />
                                  <span>بخش‌های {activeSubcategoryTab.title}</span>
                                  <span className="inline-flex items-center rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-zinc-400 ring-1 ring-zinc-200/70 tabular-nums">
                                    {toPersianDigits(activeChildCategories.length)}
                                  </span>
                                </span>

                                {canToggleChildExpand && (
                                  <button
                                    type="button"
                                    onClick={() => setIsChildExpanded((prev) => !prev)}
                                    className="text-[10px] font-bold text-zinc-500 transition-colors hover:text-[#F30F26]"
                                  >
                                    {isChildExpanded ? 'نمای یک‌ردیفه' : 'مشاهده همه'}
                                  </button>
                                )}
                              </div>

                              <HorizontalChipRail
                                expanded={isChildExpanded}
                                fadeFromClass="from-zinc-50"
                                activeKey={activeChildTab?.slug || ''}
                                itemCount={activeChildCategories.length}
                                scrollPaddingClass="px-px"
                              >
                                <button
                                  type="button"
                                  data-active-chip={!activeChildTab ? 'true' : undefined}
                                  onClick={() => handleChildCategorySelect('')}
                                  className={`inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-lg px-3 text-[11px] transition-all duration-150 active:scale-[0.98] sm:h-7 ${
                                    !activeChildTab
                                      ? 'bg-[#FFF1F2] font-bold text-[#F30F26] ring-1 ring-[#F30F26]/40'
                                      : 'bg-white font-semibold text-zinc-600 ring-1 ring-zinc-200/75 hover:text-[#F30F26] hover:ring-[#F30F26]/30'
                                  }`}
                                >
                                  همه {activeSubcategoryTab.title}
                                </button>

                                {activeChildCategories.map((child) => {
                                  const isChildActive = activeChildTab?.slug === child.slug;
                                  const childCount =
                                    typeof child.articleCount === 'number' && child.articleCount > 0
                                      ? child.articleCount
                                      : null;
                                  return (
                                    <button
                                      key={child.id}
                                      type="button"
                                      data-active-chip={isChildActive ? 'true' : undefined}
                                      onClick={() => handleChildCategorySelect(child.slug)}
                                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[11px] transition-all duration-150 active:scale-[0.98] sm:h-7 ${
                                        isChildActive
                                          ? 'bg-[#FFF1F2] font-bold text-[#F30F26] ring-1 ring-[#F30F26]/40'
                                          : 'bg-white font-semibold text-zinc-600 ring-1 ring-zinc-200/75 hover:text-[#F30F26] hover:ring-[#F30F26]/30'
                                      }`}
                                    >
                                      <span>{child.title}</span>
                                      {childCount !== null && (
                                        <span
                                          className={`inline-flex min-w-[16px] items-center justify-center rounded px-1 py-0.5 text-[9px] font-bold leading-none tabular-nums ${
                                            isChildActive
                                              ? 'bg-[#F30F26]/10 text-[#F30F26]'
                                              : 'bg-zinc-100 text-zinc-500'
                                          }`}
                                        >
                                          {toPersianDigits(childCount)}
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </HorizontalChipRail>
                            </motion.div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

