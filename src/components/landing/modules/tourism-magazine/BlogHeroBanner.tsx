'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  CornerDownLeft,
  LayoutGrid,
  Search,
  X,
} from 'lucide-react';
import { generalInstance } from '@/utils/services';
import {
  CategoryTab,
  DEFAULT_BANNER_CATEGORIES,
  normalizeApiCategoriesTree,
  pushBlogQueryUrl,
  SubcategoryTab,
  toPersianDigits,
} from './blogArticlesData';

const ALL_ARTICLES_TAB: CategoryTab = DEFAULT_BANNER_CATEGORIES[0];

export default function BlogHeroBanner() {
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();
  const activeCategorySlug = searchParams.get('category')?.trim() || '';
  const activeSubcategorySlug = searchParams.get('subcategory')?.trim() || '';
  const activeQuery = searchParams.get('q')?.trim() || '';
  const isArticlesView = searchParams.get('view') === 'articles';
  const prefersReducedMotion = useReducedMotion();

  const [isSearchOpen, setIsSearchOpen] = useState(Boolean(activeQuery));
  const [queryInput, setQueryInput] = useState(activeQuery);
  const [collapsedForSlug, setCollapsedForSlug] = useState<string | null>(null);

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

  const { activeParentTab, activeSubcategoryTab } = useMemo<{
    activeParentTab: CategoryTab;
    activeSubcategoryTab: SubcategoryTab | null;
  }>(() => {
    const directParent = tabs.find((tab) => tab.slug === activeCategorySlug);
    if (directParent) {
      const subMatch = activeSubcategorySlug
        ? directParent.subcategories?.find(
            (sub) => sub.slug === activeSubcategorySlug,
          ) ?? null
        : null;
      return {
        activeParentTab: directParent,
        activeSubcategoryTab: subMatch,
      };
    }

    if (activeCategorySlug) {
      for (const tab of tabs) {
        const matchedSub = tab.subcategories?.find(
          (sub) => sub.slug === activeCategorySlug,
        );
        if (matchedSub) {
          return {
            activeParentTab: tab,
            activeSubcategoryTab: matchedSub,
          };
        }
      }

      return {
        activeParentTab: {
          id: activeCategorySlug,
          title: activeCategorySlug,
          slug: activeCategorySlug,
          description: DEFAULT_BANNER_CATEGORIES[0].description,
        },
        activeSubcategoryTab: null,
      };
    }

    return {
      activeParentTab: tabs[0],
      activeSubcategoryTab: null,
    };
  }, [tabs, activeCategorySlug, activeSubcategorySlug]);

  const effectiveApiCategorySlug =
    activeSubcategoryTab?.slug || activeSubcategorySlug || activeParentTab.slug;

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

  const displayedTitle = activeSubcategoryTab
    ? `${activeParentTab.title} — ${activeSubcategoryTab.title}`
    : activeParentTab.slug === ''
      ? 'مجله گردشگری'
      : activeParentTab.title;

  const displayedDescription =
    activeSubcategoryTab?.description ||
    activeParentTab.description ||
    'راهنماهای کاربردی، تحلیل تجربه و ایده‌هایی که دانسته‌ها را به خروجی حرفه‌ای تبدیل می‌کنند.';

  const displayedCount =
    liveArticlesCount ??
    (!activeQuery &&
    !activeSubcategoryTab &&
    typeof activeParentTab.articleCount === 'number'
      ? activeParentTab.articleCount
      : !activeQuery &&
          activeSubcategoryTab &&
          typeof activeSubcategoryTab.articleCount === 'number'
        ? activeSubcategoryTab.articleCount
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
    const params = new URLSearchParams(paramsKey);
    if (slug) {
      params.set('category', slug);
    } else {
      params.delete('category');
    }
    params.delete('subcategory');
    params.delete('page');
    pushBlogQueryUrl(params);
  };

  const handleSubcategorySelect = (subSlug: string) => {
    const params = new URLSearchParams(paramsKey);
    if (activeParentTab.slug) {
      params.set('category', activeParentTab.slug);
    }
    if (subSlug) {
      params.set('subcategory', subSlug);
    } else {
      params.delete('subcategory');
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
  const isSubdrawerOpen =
    activeSubcategories.length > 0 && collapsedForSlug !== activeParentTab.slug;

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

          {/* Row 2: Smooth GPU-Composited Contextual Subcategory Strip */}
          <div
            aria-hidden={!isSubdrawerOpen}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isSubdrawerOpen
                ? 'grid-rows-[1fr] opacity-100'
                : 'pointer-events-none grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="min-h-0 overflow-hidden">
              {activeSubcategories.length > 0 && (
                <div className="pt-2.5 sm:pt-3">
                  <motion.div
                    key={activeParentTab.slug || 'empty'}
                    initial={prefersReducedMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    className="subcat-slim-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto overscroll-x-contain rounded-2xl border border-zinc-200/75 bg-zinc-50/85 px-3 pb-1.5 pt-2 sm:px-3.5"
                  >
                    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap pl-0.5 text-[11px] font-bold text-zinc-500 sm:pl-1">
                      <CornerDownLeft className="size-3.5 text-[#F30F26]" />
                      <span className="sm:hidden">زیردسته‌ها:</span>
                      <span className="hidden sm:inline">
                        زیردسته‌های {activeParentTab.title}:
                      </span>
                    </span>

                    <button
                      type="button"
                      onClick={() => handleSubcategorySelect('')}
                      className={`inline-flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-lg border px-3 py-1.5 text-[11px] transition-colors duration-150 active:scale-95 sm:min-h-0 ${
                        !activeSubcategoryTab
                          ? 'border-[#252525] bg-[#252525] font-bold text-white shadow-xs'
                          : 'border-zinc-200/80 bg-white font-semibold text-zinc-600 hover:border-zinc-300 hover:text-zinc-900'
                      }`}
                    >
                      همه {activeParentTab.title}
                    </button>

                    {activeSubcategories.map((sub) => {
                      const isSubActive = activeSubcategoryTab?.slug === sub.slug;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => handleSubcategorySelect(sub.slug)}
                          className={`inline-flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-lg border px-3 py-1.5 text-[11px] transition-colors duration-150 active:scale-95 sm:min-h-0 ${
                            isSubActive
                              ? 'border-[#252525] bg-[#252525] font-bold text-white shadow-xs'
                              : 'border-zinc-200/80 bg-white font-semibold text-zinc-600 hover:border-zinc-300 hover:text-zinc-900'
                          }`}
                        >
                          {sub.title}
                        </button>
                      );
                    })}
                  </motion.div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

