'use client';

import 'swiper/css';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import moment from 'jalali-moment';
import { BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';
import { Autoplay, Navigation } from 'swiper/modules';
import { generalInstance } from '@/utils/services';

type EngagingBlogItem = {
  id: string | number;
  title: string;
  slug: string;
  summary: string;
  image: string;
  dateNumeric: string;
  categoryTitle: string;
  categorySlug?: string;
};

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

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

function formatNumericJalaliDate(
  publishedDateJalali?: string | null,
  publishedDate?: string | null,
): string {
  if (publishedDateJalali?.trim()) {
    const cleaned = publishedDateJalali.trim().replace(/-/g, '/');
    const numericMatch = cleaned.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/);
    if (numericMatch) {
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

  return '۱۴۰۳/۰۲/۲۳';
}

const CATEGORY_LABELS: Record<string, string> = {
  irangardi: 'ایرانگردی',
  jahangardi: 'جهانگردی',
  tourgardi: 'تورگردی',
  eghamat: 'اقامت کشور',
  danestani: 'دانستنی سفر',
  mag: 'مجله گردشگری',
};

export const DEFAULT_ENGAGING_BLOGS: EngagingBlogItem[] = [
  // جهانگردی
  {
    id: 'jahangardi-1',
    title: 'معروف ترین هتل های آنتالیا در ترکیه',
    slug: 'famous-hotels-antalya-turkey',
    summary:
      'آشنایی با پرطرفدارترین هتل‌های پنج ستاره و ریزورت‌های ساحلی آنتالیا با خدمات آل و یوآل، پارک‌های آبی اختصاصی، رستوران‌های بین‌المللی و دسترسی عالی به مراکز خرید و سواحل مدیترانه.',
    image: '/image/city/antalia.png',
    dateNumeric: '۱۴۰۳/۰۲/۲۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
  },
  {
    id: 'jahangardi-2',
    title: 'کشور های برتر از لحاظ توریستی',
    slug: 'top-tourist-countries-to-visit',
    summary:
      'معرفی محبوب‌ترین مقاصد گردشگری جهان از نظر مسافران بین‌المللی؛ مقایسه جاذبه‌های تاریخی، طبیعت منحصربه‌فرد، فرهنگ محلی و بهترین فصل سفر به هر کشور برای برنامه‌ریزی دقیق‌تر.',
    image: '/image/hotel/hotel-2.png',
    dateNumeric: '۱۴۰۳/۰۲/۲۳',
    categoryTitle: 'جهانگردی',
    categorySlug: 'jahangardi',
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
  },

  // ایرانگردی
  {
    id: 'irangardi-1',
    title: 'مکان های گردشگری اصفهان',
    slug: 'isfahan-historical-tourist-attractions',
    summary:
      'سفر به نصف جهان و گشت‌وگذار در عمارت‌های صفوی، میدان نقش جهان، کاخ چهلستون، پل‌های تاریخی زاینده‌رود و معرفی بهترین هتل‌های سنتی و مدرن برای اقامتی دلپذیر در اصفهان.',
    image: '/image/blog/shiraz_garden_hotel_1795580545644.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۲۳',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
  },
  {
    id: 'irangardi-2',
    title: 'بهترین اقامتگاه کیش کجاست ؟',
    slug: 'best-kish-resort-stay-guide',
    summary:
      'بررسی کامل لوکس‌ترین اقامتگاه‌ها و هتل‌های ساحلی جزیره کیش با دسترسی مستقیم به خلیج فارس، اسکله‌های تفریحی، امکانات کامل ورزشی و فضای آرام برای یک سفر خاطره‌انگیز.',
    image: '/image/blog/kish_resort_1795580532648.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۲۳',
    categoryTitle: 'ایرانگردی',
    categorySlug: 'irangardi',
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
  },

  // تورگردی
  {
    id: 'tourgardi-1',
    title: 'راهنمای انتخاب تور مناسب برای سفرهای نوروزی و تابستانی',
    slug: 'how-to-choose-best-seasonal-tour',
    summary:
      'نکات کلیدی در بررسی خدمات تورهای هوایی و زمینی، انتخاب پرواز، موقعیت مکانی هتل، لیدر تخصصی و بیمه مسافرتی برای داشتن سفری بی‌دغدغه.',
    image: '/image/background/hero-1.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۲۲',
    categoryTitle: 'تورگردی',
    categorySlug: 'tourgardi',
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
  },

  // اقامت کشور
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
  },
  {
    id: 'eghamat-4',
    title: 'نکات طلایی رزرو آنلاین هتل با تضمین بهترین قیمت',
    slug: 'golden-tips-online-hotel-booking',
    summary:
      'چگونه در زمان‌های اوج سفر بهترین اتاق را با مناسب‌ترین نرخ رزرو کنیم؟ بررسی قوانین کنسلی، مقایسه امتیاز مسافران و زمان مناسب رزرو هتل در سفرنامه ۲۴.',
    image: '/image/hotel/hotel-3.png',
    dateNumeric: '۱۴۰۳/۰۲/۱۰',
    categoryTitle: 'اقامت کشور',
    categorySlug: 'eghamat',
  },

  // دانستنی سفر و مجله گردشگری (برای لینک‌های منوی بالا)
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
    id: 'mag-1',
    title: 'اصول برنامه‌ریزی سفر اقتصادی بدون افت کیفیت اقامت',
    slug: 'budget-friendly-travel-planning-guide',
    summary:
      'راهکارهای هوشمندانه برای کاهش هزینه‌های سفر، انتخاب زمان خلوت‌تر مقصد و بهره‌مندی از تخفیف‌های فصلی اقامت.',
    image: '/image/blog/tourism_magazine_hero_1795580516177.jpg',
    dateNumeric: '۱۴۰۳/۰۲/۰۸',
    categoryTitle: 'مجله گردشگری',
    categorySlug: 'mag',
  },
];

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

function mapApiEngagingArticle(
  raw: Record<string, unknown>,
  index: number,
): EngagingBlogItem {
  const slug = String(raw.slug ?? `engaging-article-${index + 1}`);
  const title = String(raw.title ?? 'مقاله گردشگری سفرنامه ۲۴');
  const summary = String(
    raw.summary ??
      raw.description ??
      'مطالعه راهنمای کامل سفر، معرفی جاذبه‌های دیدنی و بهترین گزینه‌های اقامت در مجله گردشگری سفرنامه ۲۴.',
  );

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

  const categorySlug =
    (typeof rawCategory === 'object' && rawCategory?.slug) || undefined;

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
      typeof raw.published_date === 'string' ? raw.published_date : null,
    ),
    categoryTitle,
    categorySlug,
  };
}

export default function InterestingBlogsSection() {
  const swiperRef = useRef<SwiperType | null>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);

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

  const { data: apiBlogs } = useQuery<EngagingBlogItem[]>({
    queryKey: ['blog-engaging-articles', activeCategory, searchQuery],
    queryFn: async () => {
      try {
        if (!activeCategory && !searchQuery) {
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
        if (activeCategory) params.category = activeCategory;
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
      return apiBlogs;
    }

    let fallback = DEFAULT_ENGAGING_BLOGS;
    if (activeCategory) {
      fallback = fallback.filter(
        (item) =>
          item.categorySlug === activeCategory ||
          item.categoryTitle === activeCategoryTitle ||
          item.categoryTitle.includes(activeCategory),
      );
    }

    if (searchQuery) {
      const normalizedQuery = searchQuery.toLowerCase();
      fallback = fallback.filter(
        (item) =>
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.summary.toLowerCase().includes(normalizedQuery) ||
          item.categoryTitle.toLowerCase().includes(normalizedQuery),
      );
    }

    return fallback;
  }, [apiBlogs, activeCategory, activeCategoryTitle, searchQuery]);

  const syncNavigationState = (swiper: SwiperType) => {
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  };

  const sectionHeading = activeCategoryTitle
    ? `مقاله‌های ${activeCategoryTitle}`
    : 'بلاگ های جذاب';

  const sectionSubtitle = activeCategoryTitle
    ? `جدیدترین و خواندنی‌ترین مقاله‌های دسته‌بندی ${activeCategoryTitle} در سفرنامه ۲۴`
    : 'بلاگ های محبوب و جذاب سفرنامه ۲۴ حتما بخون!';

  return (
    <section
      aria-labelledby="engaging-blogs-heading"
      className="mt-12 w-full sm:mt-14"
    >
      {/* Top Header: Right Title/Subtitle + Left Prev/Next Buttons */}
      <div className="mb-5 flex items-center justify-between gap-4 sm:mb-6">
        <div className="text-right">
          <h2
            id="engaging-blogs-heading"
            className="text-lg font-extrabold tracking-tight text-zinc-900 sm:text-xl"
          >
            {sectionHeading}
          </h2>
          <p className="mt-1.5 text-xs font-medium text-zinc-400 sm:text-sm">
            {sectionSubtitle}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => swiperRef.current?.slidePrev()}
            disabled={isBeginning}
            aria-label="اسلاید قبلی"
            className="flex size-10 items-center justify-center rounded-xl bg-zinc-200/60 text-zinc-700 transition-colors duration-200 hover:bg-zinc-200 active:scale-95 disabled:cursor-default disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => swiperRef.current?.slideNext()}
            disabled={isEnd}
            aria-label="اسلاید بعدی"
            className="flex size-10 items-center justify-center rounded-xl bg-zinc-200/60 text-zinc-700 transition-colors duration-200 hover:bg-zinc-200 active:scale-95 disabled:cursor-default disabled:opacity-40"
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
          key={`${activeCategory || 'all'}-${searchQuery}`}
          dir="rtl"
          modules={[Navigation, Autoplay]}
          speed={500}
          spaceBetween={20}
          autoplay={{
            delay: 4500,
            pauseOnMouseEnter: true,
          }}
          breakpoints={{
            0: { slidesPerView: 1.15 },
            520: { slidesPerView: 1.85 },
            768: { slidesPerView: 2.5 },
            1024: { slidesPerView: 3.35 },
            1280: { slidesPerView: 3.65 },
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
            <article className="group flex h-full flex-col rounded-2xl bg-white p-3 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.03)]">
              {/* Top Image + Category Badge */}
              <Link
                href={`/blog/${encodeURIComponent(blog.slug)}`}
                className="relative block h-48 w-full overflow-hidden rounded-xl bg-zinc-100"
              >
                <ResilientBlogCardImage
                  src={blog.image}
                  alt={blog.title}
                  sizes="(max-width: 640px) 85vw, (max-width: 1024px) 42vw, 28vw"
                />
                <span className="absolute right-3 top-3 z-10 inline-flex items-center justify-center rounded-lg bg-[#4E5EE8] px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-sm">
                  {blog.categoryTitle}
                </span>
              </Link>

              {/* Title + Summary */}
              <div className="mt-3.5 flex flex-1 flex-col gap-2 px-1.5 text-right">
                <Link href={`/blog/${encodeURIComponent(blog.slug)}`}>
                  <h3 className="truncate text-[14px] font-extrabold text-zinc-900 transition-colors duration-200 group-hover:text-[#4E5EE8] sm:text-[15px]">
                    {blog.title}
                  </h3>
                </Link>

                <p className="line-clamp-4 h-[5.25rem] overflow-hidden text-justify text-xs font-medium leading-[1.3125rem] text-zinc-400">
                  {blog.summary}
                </p>

                {/* Read More Button + Numeric Date */}
                <div className="mt-3 flex items-center justify-between pt-1">
                  <Link
                    href={`/blog/${encodeURIComponent(blog.slug)}`}
                    className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-100 px-5 text-xs font-bold text-zinc-800 transition-colors duration-200 hover:bg-[#252525] hover:text-white"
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
