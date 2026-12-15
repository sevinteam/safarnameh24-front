'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import moment from 'jalali-moment';
import { BookOpen } from 'lucide-react';
import { generalInstance } from '@/utils/services';

export type BlogArticleItem = {
  id: string | number;
  title: string;
  slug: string;
  image: string;
  dateLabel: string;
  categoryTitle: string;
  categorySlug?: string;
};

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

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

function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
}

function normalizeBlogImageUrl(rawUrl?: string | null): string {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return '/image/blog/tourism_magazine_hero_1795580516177.jpg';
  }
  if (trimmed.startsWith('/image/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  if (trimmed.startsWith('http://cps.safarnameh24.com')) {
    return trimmed.replace('http://cps.safarnameh24.com', 'https://cps.safarnameh24.com');
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `https://cps.safarnameh24.com${cleanPath}`;
}

function formatArticleJalaliDate(
  publishedDateJalali?: string | null,
  publishedDate?: string | null,
): string {
  if (publishedDateJalali?.trim()) {
    const cleaned = publishedDateJalali.trim();
    const numericMatch = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (numericMatch) {
      const year = numericMatch[1];
      const monthIdx = Number(numericMatch[2]) - 1;
      const day = Number(numericMatch[3]);
      const monthName = PERSIAN_MONTHS[monthIdx];
      if (monthName) {
        return `${toPersianDigits(day)} ${monthName} ماه ${toPersianDigits(year)}`;
      }
    }
    return toPersianDigits(cleaned);
  }

  if (publishedDate?.trim()) {
    const parsed = moment(publishedDate);
    if (parsed.isValid()) {
      const year = parsed.jYear();
      const monthName = PERSIAN_MONTHS[parsed.jMonth()] ?? '';
      const day = parsed.jDate();
      return `${toPersianDigits(day)} ${monthName} ماه ${toPersianDigits(year)}`;
    }
  }

  return '۲۳ شهریور ماه ۱۴۰۳';
}

const CATEGORY_LABELS: Record<string, string> = {
  irangardi: 'ایرانگردی',
  jahangardi: 'جهانگردی',
  tourgardi: 'تورگردی',
  eghamat: 'اقامت کشور',
  danestani: 'دانستنی سفر',
  mag: 'مجله گردشگری',
};

export const DEFAULT_POPULAR_ARTICLES: BlogArticleItem[] = [
  {
    id: 'featured-top-right',
    title: 'هتل های جذاب و تاریخی بوشهر (قلب بهشت)',
    slug: 'bushehr-historic-hotels-guide',
    image: '/image/blog/shiraz_garden_hotel_1795580545644.jpg',
    dateLabel: '۲۳ شهریور ماه ۱۴۰۳',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
  },
  {
    id: 'featured-bottom-right',
    title: 'هتل بزرگ داریوش یکی از خاص ترین هتل ها در جزیره زیبای کیش',
    slug: 'dariush-grand-hotel-kish-review',
    image: '/image/blog/kish_resort_1795580532648.jpg',
    dateLabel: '۲۳ شهریور ماه ۱۴۰۳',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
  },
  {
    id: 'featured-center',
    title: 'سفر به جزیره ای بهشتی قشم در دل تاریخی ترین هتل',
    slug: 'qeshm-island-historic-hotel-travel',
    image: '/image/blog/tourism_magazine_hero_1795580516177.jpg',
    dateLabel: '۲۳ شهریور ماه ۱۴۰۳',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
  },
  {
    id: 'list-1',
    title: 'بهترین کشور های دنیا برای سفرهای ماه عسل کجاست؟',
    slug: 'best-honeymoon-countries-guide',
    image: '/image/city/antalia.png',
    dateLabel: '۳۱ شهریور ماه ۱۴۰۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
  },
  {
    id: 'list-2',
    title: 'نکات مهم برای رزرو آنلاین هتل و اقامتگاه های ساحلی',
    slug: 'coastal-hotel-booking-tips',
    image: '/image/city/hormozgan.png',
    dateLabel: '۳۱ شهریور ماه ۱۴۰۳',
    categoryTitle: 'دانستنی های سفر',
    categorySlug: 'danestani',
  },
  {
    id: 'list-3',
    title: 'معرفی بهترین هتل های لوکس تهران با دسترسی عالی',
    slug: 'best-luxury-hotels-tehran',
    image: '/image/city/tehran.png',
    dateLabel: '۳۱ شهریور ماه ۱۴۰۳',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
  },
  {
    id: 'list-4',
    title: 'راهنمای کامل گردشگری و اقامت در باغ شهر شیراز',
    slug: 'shiraz-travel-and-accommodation-guide',
    image: '/image/city/shiraz.png',
    dateLabel: '۳۱ شهریور ماه ۱۴۰۳',
    categoryTitle: 'مجله گردشگری',
    categorySlug: 'mag',
  },
  {
    id: 'list-5',
    title: 'تجربه اقامت آرام در نزدیک ترین هتل های پنج ستاره مشهد',
    slug: 'mashhad-five-star-hotels-experience',
    image: '/image/city/mashhad.png',
    dateLabel: '۳۱ شهریور ماه ۱۴۰۳',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
  },
  {
    id: 'list-6',
    title: 'سفر به طبیعت سرسبز شمال و اقامت در بومگردی های گیلان',
    slug: 'gilan-nature-and-ecolodge-guide',
    image: '/image/city/rasht.png',
    dateLabel: '۲۸ شهریور ماه ۱۴۰۳',
    categoryTitle: 'دانستنی های سفر',
    categorySlug: 'danestani',
  },
  {
    id: 'irangardi-extra-1',
    title: 'گشت‌وگذار در کویرهای رویایی ایران و اقامتگاه‌های سنتی یزد',
    slug: 'iran-desert-and-yazd-ecolodge-guide',
    image: '/image/hotel/hotel-1.png',
    dateLabel: '۲۷ شهریور ماه ۱۴۰۳',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
  },
  {
    id: 'irangardi-extra-2',
    title: 'بهترین مسیرهای طبیعت‌گردی بهاره در جنگل‌های شمال',
    slug: 'northern-iran-spring-forest-routes',
    image: '/image/city/rasht.png',
    dateLabel: '۲۵ شهریور ماه ۱۴۰۳',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
  },
  {
    id: 'irangardi-extra-3',
    title: 'معرفی جاذبه‌های تاریخی نصف جهان و هتل‌های سنتی اصفهان',
    slug: 'isfahan-historic-sights-and-hotels',
    image: '/image/city/shiraz.png',
    dateLabel: '۲۴ شهریور ماه ۱۴۰۳',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
  },
  // جهانگردی
  {
    id: 'jahangardi-pop-1',
    title: 'معروف ترین هتل های ساحلی آنتالیا در ترکیه',
    slug: 'famous-hotels-antalya-turkey',
    image: '/image/hotel/hotel-4.png',
    dateLabel: '۲۹ شهریور ماه ۱۴۰۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
  },
  {
    id: 'jahangardi-pop-2',
    title: 'بهترین محله‌های استانبول برای اقامت و خرید',
    slug: 'best-istanbul-neighborhoods-for-hotels',
    image: '/image/background/hero-2.jpg',
    dateLabel: '۲۷ شهریور ماه ۱۴۰۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
  },
  {
    id: 'jahangardi-pop-3',
    title: 'راهنمای کامل سفر به دبی و معرفی جاذبه‌های مدرن',
    slug: 'dubai-travel-and-stay-guide',
    image: '/image/hotel/hotel-2.png',
    dateLabel: '۲۴ شهریور ماه ۱۴۰۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
  },
  {
    id: 'jahangardi-pop-4',
    title: 'مقاصد بدون ویزا برای سفرهای پاییزی ایرانیان',
    slug: 'visa-free-autumn-destinations',
    image: '/image/background/hero-1.jpg',
    dateLabel: '۲۰ شهریور ماه ۱۴۰۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
  },
  {
    id: 'jahangardi-pop-5',
    title: 'تفلیس یا باتومی؛ کدام شهر گرجستان برای سفر بهتر است؟',
    slug: 'tbilisi-vs-batumi-travel-comparison',
    image: '/image/background/hero-3.jpg',
    dateLabel: '۱۸ شهریور ماه ۱۴۰۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
  },
  {
    id: 'jahangardi-pop-6',
    title: 'نکات ضروری پیش از رزرو هتل در کشورهای اروپایی',
    slug: 'europe-hotel-booking-essential-tips',
    image: '/image/hotel/hotel-3.png',
    dateLabel: '۱۵ شهریور ماه ۱۴۰۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
  },
  {
    id: 'jahangardi-pop-7',
    title: 'تجربه اقامت در ریزورت‌های لوکس مدیترانه و قبرس',
    slug: 'mediterranean-and-cyprus-luxury-resorts',
    image: '/image/blog/kish_resort_1795580532648.jpg',
    dateLabel: '۱۲ شهریور ماه ۱۴۰۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
  },
  // تورگردی
  {
    id: 'tourgardi-pop-1',
    title: 'راهنمای انتخاب بهترین تورهای فصلی داخلی و خارجی',
    slug: 'how-to-choose-best-seasonal-tour',
    image: '/image/background/hero-1.jpg',
    dateLabel: '۲۹ شهریور ماه ۱۴۰۳',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
  },
  {
    id: 'tourgardi-pop-2',
    title: 'مقایسه تورهای لحظه آخری و رزرو زودهنگام',
    slug: 'last-minute-vs-early-booking-tours',
    image: '/image/background/hero-3.jpg',
    dateLabel: '۲۶ شهریور ماه ۱۴۰۳',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
  },
  {
    id: 'tourgardi-pop-3',
    title: 'بهترین تورهای طبیعت‌گردی بهاره و پاییزی در شمال',
    slug: 'spring-nature-tours-northern-iran',
    image: '/image/city/rasht.png',
    dateLabel: '۲۴ شهریور ماه ۱۴۰۳',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
  },
  {
    id: 'tourgardi-pop-4',
    title: 'چک‌لیست وسایل ضروری در تورهای گروهی و کویرنوردی',
    slug: 'group-tour-essential-packing-checklist',
    image: '/image/blog/tourism_magazine_hero_1795580516177.jpg',
    dateLabel: '۲۰ شهریور ماه ۱۴۰۳',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
  },
  {
    id: 'tourgardi-pop-5',
    title: 'شرایط بیمه مسافرتی و کنسلی در تورهای هوایی',
    slug: 'travel-insurance-and-cancellation-in-tours',
    image: '/image/hotel/hotel-2.png',
    dateLabel: '۱۷ شهریور ماه ۱۴۰۳',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
  },
  {
    id: 'tourgardi-pop-6',
    title: 'تجربه تورهای ریلی لوکس و قطارهای پنج‌ستاره ایران',
    slug: 'luxury-rail-tours-in-iran',
    image: '/image/city/mashhad.png',
    dateLabel: '۱۴ شهریور ماه ۱۴۰۳',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
  },
  {
    id: 'tourgardi-pop-7',
    title: 'راهنمای تورهای ترکیبی کیش و قشم در نیمه دوم سال',
    slug: 'kish-qeshm-combined-tours-guide',
    image: '/image/city/hormozgan.png',
    dateLabel: '۱۰ شهریور ماه ۱۴۰۳',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
  },
  {
    id: 'tourgardi-pop-8',
    title: 'چگونه از خدمات کامل لیدر و گشت شهری در تور استفاده کنیم؟',
    slug: 'making-most-of-guided-city-tours',
    image: '/image/city/shiraz.png',
    dateLabel: '۰۸ شهریور ماه ۱۴۰۳',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
  },
  // اقامت کشور
  {
    id: 'eghamat-pop-1',
    title: 'بهترین هتل‌های پنج ستاره تهران با دسترسی عالی',
    slug: 'best-five-star-hotels-tehran',
    image: '/image/city/tehran.png',
    dateLabel: '۲۸ شهریور ماه ۱۴۰۳',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
  },
  {
    id: 'eghamat-pop-2',
    title: 'هتل‌های نزدیک حرم مطهر با بالاترین امتیاز مسافران',
    slug: 'top-rated-mashhad-hotels-near-shrine',
    image: '/image/city/mashhad.png',
    dateLabel: '۲۵ شهریور ماه ۱۴۰۳',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
  },
  {
    id: 'eghamat-pop-3',
    title: 'تجربه اقامت در بوتیک‌هتل‌ها و خانه‌های تاریخی ایران',
    slug: 'traditional-boutique-hotels-in-iran',
    image: '/image/hotel/hotel-1.png',
    dateLabel: '۲۳ شهریور ماه ۱۴۰۳',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
  },
  {
    id: 'eghamat-pop-4',
    title: 'نکات طلایی رزرو آنلاین هتل با تضمین بهترین قیمت',
    slug: 'golden-tips-online-hotel-booking',
    image: '/image/hotel/hotel-3.png',
    dateLabel: '۱۹ شهریور ماه ۱۴۰۳',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
  },
  {
    id: 'eghamat-pop-5',
    title: 'مقایسه هتل‌آپارتمان‌ها و سوئیت‌های خانوادگی در شمال',
    slug: 'family-hotel-apartments-northern-iran',
    image: '/image/city/rasht.png',
    dateLabel: '۱۶ شهریور ماه ۱۴۰۳',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
  },
  {
    id: 'eghamat-pop-6',
    title: 'لوکس‌ترین باغ‌هتل‌های شیراز و اصفهان برای اقامت بهاره',
    slug: 'luxury-garden-hotels-shiraz-isfahan',
    image: '/image/blog/shiraz_garden_hotel_1795580545644.jpg',
    dateLabel: '۱۳ شهریور ماه ۱۴۰۳',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
  },
  {
    id: 'eghamat-pop-7',
    title: 'بهترین هتل‌های ساحلی و تفریحی کیش برای سفر خانوادگی',
    slug: 'best-family-beach-hotels-kish',
    image: '/image/blog/kish_resort_1795580532648.jpg',
    dateLabel: '۱۱ شهریور ماه ۱۴۰۳',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
  },
  {
    id: 'eghamat-pop-8',
    title: 'بومگردی‌های محبوب جنوب ایران در جزایر خلیج فارس',
    slug: 'popular-southern-iran-ecolodges',
    image: '/image/city/hormozgan.png',
    dateLabel: '۰۹ شهریور ماه ۱۴۰۳',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
  },
];

function ResilientArticleImage({
  src,
  alt,
  sizes,
  className,
  priority = false,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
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
        className={`size-full object-cover ${className ?? ''}`}
      />
    );
  }

  return (
    <Image
      fill
      src={src}
      alt={alt}
      sizes={sizes}
      priority={priority}
      referrerPolicy="no-referrer"
      onError={() => setUsePlainImg(true)}
      className={`object-cover ${className ?? ''}`}
    />
  );
}

function mapApiArticle(raw: Record<string, unknown>, index: number): BlogArticleItem {
  const slug = String(raw.slug ?? `article-${index + 1}`);
  const title = String(raw.title ?? 'مقاله گردشگری سفرنامه ۲۴');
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

function OverlayArticleCard({
  article,
  className = '',
  sizes,
  priority = false,
}: {
  article: BlogArticleItem;
  className?: string;
  sizes: string;
  priority?: boolean;
}) {
  return (
    <Link
      href={`/blog/${encodeURIComponent(article.slug)}`}
      className={`group relative block overflow-hidden rounded-2xl bg-zinc-200 ${className}`}
    >
      <ResilientArticleImage
        src={article.image}
        alt={article.title}
        sizes={sizes}
        priority={priority}
        className="transition-transform duration-500 ease-out group-hover:scale-105"
      />

      {/* Contrast Scrim */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/5 transition-opacity duration-300 group-hover:from-black/85" />

      {/* Top-Right Category Pill */}
      <span className="absolute right-3.5 top-3.5 z-10 inline-flex items-center justify-center rounded-lg bg-[#4E5EE8] px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-sm sm:right-4 sm:top-4">
        {article.categoryTitle}
      </span>

      {/* Bottom-Right Title & Jalali Date */}
      <div className="absolute inset-x-4 bottom-4 z-10 text-right sm:inset-x-5 sm:bottom-5">
        <h3 className="line-clamp-2 text-sm font-bold leading-6 text-white drop-shadow-sm sm:text-[15px]">
          {article.title}
        </h3>
        <p className="mt-1.5 text-[11px] font-medium text-white/90 sm:text-xs">
          {article.dateLabel}
        </p>
      </div>
    </Link>
  );
}

export default function PopularArticlesSection() {
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get('category')?.trim() || '';
  const searchQuery = searchParams.get('q')?.trim() || '';

  const { data: apiCategories } = useQuery<
    Array<{ title: string; slug: string }>
  >({
    queryKey: ['blog-banner-categories'],
    queryFn: async () => {
      try {
        const response = await generalInstance.get('/blog/categories/');
        const rawList = Array.isArray(response.data?.results)
          ? response.data.results
          : Array.isArray(response.data)
            ? response.data
            : [];
        return rawList.map((cat: Record<string, unknown>, idx: number) => ({
          title: String(cat.title ?? 'دسته‌بندی'),
          slug: String(cat.slug ?? cat.id ?? idx),
        }));
      } catch {
        return [];
      }
    },
    staleTime: 1000 * 60 * 10,
    retry: false,
  });

  const activeCategoryTitle = useMemo(() => {
    if (!activeCategory) return '';
    const fromApi = apiCategories?.find((cat) => cat.slug === activeCategory);
    if (fromApi?.title) return fromApi.title;
    return CATEGORY_LABELS[activeCategory] || activeCategory;
  }, [activeCategory, apiCategories]);

  const { data: apiArticles } = useQuery<BlogArticleItem[]>({
    queryKey: ['blog-popular-articles', activeCategory, searchQuery],
    queryFn: async () => {
      try {
        const baseParams: Record<string, string | boolean> = {};
        if (activeCategory) baseParams.category = activeCategory;
        if (searchQuery) baseParams.q = searchQuery;

        const popularRes = await generalInstance.get('/blog/articles/', {
          params: { ...baseParams, popular: true },
        });
        const popularList = Array.isArray(popularRes.data?.results)
          ? popularRes.data.results
          : Array.isArray(popularRes.data)
            ? popularRes.data
            : [];

        if (popularList.length > 0) {
          return popularList.map(mapApiArticle);
        }

        const mostViewedRes = await generalInstance.get('/blog/articles/', {
          params: { ...baseParams, sort: 'view' },
        });
        const mostViewedList = Array.isArray(mostViewedRes.data?.results)
          ? mostViewedRes.data.results
          : Array.isArray(mostViewedRes.data)
            ? mostViewedRes.data
            : [];

        if (mostViewedList.length > 0) {
          return mostViewedList.map(mapApiArticle);
        }

        const generalRes = await generalInstance.get('/blog/articles/', {
          params: baseParams,
        });
        const generalList = Array.isArray(generalRes.data?.results)
          ? generalRes.data.results
          : Array.isArray(generalRes.data)
            ? generalRes.data
            : [];

        return generalList.map(mapApiArticle);
      } catch {
        return [];
      }
    },
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  const articles = useMemo<BlogArticleItem[]>(() => {
    if (apiArticles && apiArticles.length > 0) {
      return apiArticles;
    }

    let fallback = DEFAULT_POPULAR_ARTICLES;
    if (activeCategory) {
      const catFiltered = fallback.filter(
        (item) =>
          item.categorySlug === activeCategory ||
          item.categoryTitle === activeCategoryTitle ||
          item.categoryTitle.includes(activeCategory),
      );
      if (catFiltered.length > 0) {
        fallback = catFiltered;
      }
    }

    if (searchQuery) {
      const normalizedQuery = searchQuery.toLowerCase();
      const queryFiltered = fallback.filter(
        (item) =>
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.categoryTitle.toLowerCase().includes(normalizedQuery),
      );
      if (queryFiltered.length > 0) {
        fallback = queryFiltered;
      }
    }

    return fallback;
  }, [apiArticles, activeCategory, activeCategoryTitle, searchQuery]);

  const topRightArticle = articles[0];
  const bottomRightArticle = articles[1] ?? articles[0];
  const centerFeaturedArticle = articles[2] ?? articles[0];
  const sidebarArticles = (
    articles.length > 3 ? articles.slice(3) : articles
  ).slice(0, 5);

  const sectionHeading = activeCategoryTitle
    ? `محبوب ترین مقالات ${activeCategoryTitle}`
    : 'محبوب ترین مقاله ها';

  const sectionSubtitle = activeCategoryTitle
    ? `پربازدیدترین و محبوب ترین مقالات دسته‌بندی ${activeCategoryTitle} در سفرنامه ۲۴`
    : 'جدیدترین و خواندنی ترین مقاله های مجله گردشگری سفرنامه ۲۴';

  return (
    <section aria-labelledby="popular-articles-heading" className="mt-8 w-full sm:mt-10">
      {/* Section Header (Right-Aligned in RTL) */}
      <div className="mb-5 text-right sm:mb-6">
        <h2
          id="popular-articles-heading"
          className="text-lg font-extrabold tracking-tight text-zinc-900 sm:text-xl"
        >
          {sectionHeading}
        </h2>
        <p className="mt-1.5 text-xs font-medium text-zinc-400 sm:text-sm">
          {sectionSubtitle}
        </p>
      </div>

      {/* 3-Column Bento Grid (RTL: Right Stacked -> Center Tall -> Left Compact List) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.06fr_1fr]">
        {/* Column 1 (Rightmost in RTL): 2 Vertically Stacked Overlay Cards */}
        <div className="flex flex-col gap-5 lg:h-[430px] xl:h-[464px]">
          {topRightArticle && (
            <OverlayArticleCard
              article={topRightArticle}
              sizes="(max-width: 1024px) 100vw, 33vw"
              priority
              className="h-[210px] w-full sm:h-[230px] lg:h-auto lg:min-h-0 lg:flex-1"
            />
          )}
          {bottomRightArticle && (
            <OverlayArticleCard
              article={bottomRightArticle}
              sizes="(max-width: 1024px) 100vw, 33vw"
              className="h-[210px] w-full sm:h-[230px] lg:h-auto lg:min-h-0 lg:flex-1"
            />
          )}
        </div>

        {/* Column 2 (Middle in RTL): 1 Tall Featured Overlay Card */}
        {centerFeaturedArticle && (
          <OverlayArticleCard
            article={centerFeaturedArticle}
            sizes="(max-width: 1024px) 100vw, 36vw"
            priority
            className="h-[340px] w-full sm:h-[400px] lg:h-[430px] xl:h-[464px]"
          />
        )}

        {/* Column 3 (Leftmost in RTL): Vertical List of up to 5 Compact Article Rows (No Scroll) */}
        <div className="flex flex-col gap-4 lg:h-[430px] lg:gap-[15px] xl:h-[464px] xl:gap-[18.5px]">
          {sidebarArticles.map((article) => (
            <Link
              key={article.id}
              href={`/blog/${encodeURIComponent(article.slug)}`}
              className="group flex shrink-0 items-center gap-3.5 text-right"
            >
              {/* Square Thumbnail (Right edge in RTL) */}
              <div className="relative size-[74px] shrink-0 overflow-hidden rounded-xl bg-zinc-100 xl:size-[78px]">
                <ResilientArticleImage
                  src={article.image}
                  alt={article.title}
                  sizes="84px"
                  className="transition-transform duration-300 ease-out group-hover:scale-105"
                />
              </div>

              {/* Title, Date, Category (Left of thumbnail in RTL) */}
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                <h3 className="truncate text-[13px] font-extrabold text-zinc-900 transition-colors duration-200 group-hover:text-[#4E5EE8] xl:text-[13.5px]">
                  {article.title}
                </h3>
                <span className="text-[11px] font-medium text-zinc-400 xl:text-xs">
                  {article.dateLabel}
                </span>
                <span className="text-[11px] font-medium text-zinc-400 xl:text-xs">
                  {article.categoryTitle}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
