'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import { Search, X } from 'lucide-react';
import { generalInstance } from '@/utils/services';
import { DEFAULT_POPULAR_ARTICLES } from './PopularArticlesSection';
import { DEFAULT_ENGAGING_BLOGS } from './InterestingBlogsSection';

type CategoryTab = {
  id: string | number;
  title: string;
  slug: string;
  description?: string;
  articleCount?: number;
};

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

const DEFAULT_BANNER_CATEGORIES: CategoryTab[] = [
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
  },
  {
    id: 'jahangardi',
    title: 'جهانگردی',
    slug: 'jahangardi',
    description:
      'معرفی مقاصد دیدنی جهان، بهترین هتل‌های بین‌المللی و نکات کاربردی برنامه‌ریزی سفر خارجی.',
  },
  {
    id: 'tourgardi',
    title: 'تورگردی',
    slug: 'tourgardi',
    description:
      'تجربه تورهای داخلی و خارجی، زمان مناسب سفر و راهنمای انتخاب بهترین برنامه سفر.',
  },
  {
    id: 'eghamat',
    title: 'اقامت کشور',
    slug: 'eghamat',
    description:
      'بررسی و معرفی بهترین هتل‌ها، اقامتگاه‌های بوم‌گردی و بوتیک‌هتل‌های منتخب ایران.',
  },
];

function countFallbackArticlesForCategory(
  categorySlug: string,
  categoryTitle: string,
  searchQuery: string,
): number {
  const uniqueBySlug = new Map<
    string,
    { title: string; summary?: string; categoryTitle: string; categorySlug?: string }
  >();

  for (const item of [...DEFAULT_POPULAR_ARTICLES, ...DEFAULT_ENGAGING_BLOGS]) {
    if (!uniqueBySlug.has(item.slug)) {
      uniqueBySlug.set(item.slug, {
        title: item.title,
        summary: 'summary' in item ? item.summary : undefined,
        categoryTitle: item.categoryTitle,
        categorySlug: item.categorySlug,
      });
    }
  }

  let items = Array.from(uniqueBySlug.values());

  if (categorySlug) {
    items = items.filter(
      (item) =>
        item.categorySlug === categorySlug ||
        item.categoryTitle === categoryTitle ||
        item.categoryTitle.includes(categorySlug),
    );
  }

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    items = items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.summary?.toLowerCase().includes(q) ?? false) ||
        item.categoryTitle.toLowerCase().includes(q),
    );
  }

  return items.length;
}

export default function BlogHeroBanner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeCategorySlug = searchParams.get('category')?.trim() || '';
  const activeQuery = searchParams.get('q')?.trim() || '';
  const prefersReducedMotion = useReducedMotion();

  const [isSearchOpen, setIsSearchOpen] = useState(Boolean(activeQuery));
  const [queryInput, setQueryInput] = useState(activeQuery);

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

        return rawList.map(
          (cat: Record<string, unknown>, idx: number): CategoryTab => ({
            id: String(cat.id ?? idx),
            title: String(cat.title ?? 'دسته‌بندی'),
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
          }),
        );
      } catch {
        return [];
      }
    },
    staleTime: 1000 * 60 * 10,
    retry: false,
  });

  const { data: liveArticlesCount } = useQuery<number | null>({
    queryKey: ['blog-banner-articles-count', activeCategorySlug, activeQuery],
    queryFn: async () => {
      try {
        const params: Record<string, string> = {};
        if (activeCategorySlug) params.category = activeCategorySlug;
        if (activeQuery) params.q = activeQuery;
        const response = await generalInstance.get('/blog/articles/', {
          params,
        });
        if (typeof response.data?.count === 'number' && response.data.count > 0) {
          return response.data.count;
        }
        if (Array.isArray(response.data?.results) && response.data.results.length > 0) {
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
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  const tabs = useMemo<CategoryTab[]>(() => {
    if (apiCategories && apiCategories.length > 0) {
      return [
        DEFAULT_BANNER_CATEGORIES[0],
        ...apiCategories,
      ];
    }
    return DEFAULT_BANNER_CATEGORIES;
  }, [apiCategories]);

  const activeTab = useMemo<CategoryTab>(() => {
    const matched = tabs.find((tab) => tab.slug === activeCategorySlug);
    if (matched) return matched;
    if (activeCategorySlug) {
      return {
        id: activeCategorySlug,
        title: activeCategorySlug,
        slug: activeCategorySlug,
        description: DEFAULT_BANNER_CATEGORIES[0].description,
      };
    }
    return tabs[0];
  }, [tabs, activeCategorySlug]);

  const displayedTitle =
    activeTab.slug === '' ? 'مجله گردشگری' : activeTab.title;
  const displayedDescription =
    activeTab.description ||
    'راهنماهای کاربردی، تحلیل تجربه و ایده‌هایی که دانسته‌ها را به خروجی حرفه‌ای تبدیل می‌کنند.';
  const fallbackCategoryCount = useMemo(
    () =>
      countFallbackArticlesForCategory(
        activeCategorySlug,
        activeTab.title,
        activeQuery,
      ),
    [activeCategorySlug, activeTab.title, activeQuery],
  );

  const displayedCount =
    liveArticlesCount ??
    (!activeQuery &&
    typeof activeTab.articleCount === 'number' &&
    activeTab.articleCount > 0
      ? activeTab.articleCount
      : fallbackCategoryCount);

  const handleCategorySelect = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (slug) {
      params.set('category', slug);
    } else {
      params.delete('category');
    }
    const qs = params.toString();
    router.push(qs ? `/blog?${qs}` : '/blog', { scroll: false });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    const trimmed = queryInput.trim();
    if (trimmed) {
      params.set('q', trimmed);
    } else {
      params.delete('q');
    }
    const qs = params.toString();
    router.push(qs ? `/blog?${qs}` : '/blog', { scroll: false });
  };

  const handleClearSearch = () => {
    setQueryInput('');
    setIsSearchOpen(false);
    if (activeQuery) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete('q');
      const qs = params.toString();
      router.push(qs ? `/blog?${qs}` : '/blog', { scroll: false });
    }
  };

  return (
    <section
      aria-label="معرفی دسته‌بندی مجله گردشگری"
      className="relative mt-2 w-full overflow-hidden rounded-[22px] border border-zinc-200/75 bg-white px-5 py-6 shadow-[0_6px_28px_rgba(0,0,0,0.03)] sm:rounded-[26px] sm:px-8 sm:py-7"
    >
      {/* Background Soft Red Glow & Architectural Grid with On-Line White Highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute -left-16 -top-20 h-[340px] w-[480px] rounded-full blur-2xl sm:w-[600px]"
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
      <div className="relative z-10 flex flex-col justify-between gap-5">
        {/* Top Area: Title + Badge (Right) & Search Article Action (Left) */}
        <div className="flex flex-col-reverse items-start justify-between gap-4 sm:flex-row sm:items-start">
          {/* Right: Heading + Count Badge + Subtitle */}
          <div className="text-right">
            <div className="flex flex-wrap items-center gap-3">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full bg-[#F30F26] ring-4 ring-[#F30F26]/20"
              />
              <h1 className="text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl">
                {displayedTitle}
              </h1>
              <span className="inline-flex items-center justify-center rounded-lg bg-[#F30F26] px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_6px_16px_rgba(243,15,38,0.28)] tabular-nums">
                {toPersianDigits(displayedCount)} مقاله
              </span>
            </div>

            <p className="mt-2.5 max-w-2xl text-xs font-medium leading-6 text-zinc-400 sm:text-sm">
              {displayedDescription}
            </p>
          </div>

          {/* Left: Search Article Button / Inline Search Bar */}
          <div className="shrink-0 self-end sm:self-start">
            {isSearchOpen ? (
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center gap-1.5 rounded-xl border border-zinc-200/80 bg-white px-3 py-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.06)]"
              >
                <Search className="size-4 shrink-0 text-zinc-500" />
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="عنوان مقاله..."
                  autoFocus
                  className="w-36 bg-transparent text-xs font-semibold text-zinc-800 outline-none placeholder:text-zinc-400 sm:w-44"
                />
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="بستن جستجو"
                  className="flex size-6 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
                >
                  <X className="size-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/80 bg-white px-4 py-2.5 text-xs font-bold text-zinc-700 shadow-[0_6px_20px_rgba(0,0,0,0.05)] transition hover:bg-zinc-50 active:scale-95"
              >
                <Search className="size-4 text-zinc-600" />
                <span>جستجو مقاله</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Area: Category Filter Tabs (Right-Aligned in RTL) */}
        <div className="flex flex-wrap items-start gap-2.5 pt-1">
          {tabs.map((tab) => {
            const isActive = tab.slug === activeTab.slug;
            return (
              <div key={tab.id} className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => handleCategorySelect(tab.slug)}
                  className={`whitespace-nowrap rounded-xl border px-4 py-2 text-xs transition-all duration-200 active:scale-95 ${
                    isActive
                      ? 'border-[#F30F26] bg-[#FFF1F2] font-bold text-[#F30F26]'
                      : 'border-zinc-200/80 bg-zinc-50/70 font-semibold text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100/80'
                  }`}
                >
                  {tab.title}
                </button>
                <span
                  aria-hidden="true"
                  className={`mt-1.5 block h-[3px] w-6 rounded-full transition-opacity duration-200 ${
                    isActive ? 'bg-[#F30F26] opacity-100' : 'opacity-0'
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
