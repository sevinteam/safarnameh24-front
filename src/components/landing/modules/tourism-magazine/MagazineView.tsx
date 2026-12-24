'use client';

import 'swiper/css';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';
import { Navigation } from 'swiper/modules';
import { generalInstance } from '@/utils/services';
import StoryModal, { StoryHotelCard, StoryItem, StorySlide } from './StoryModal';
import BlogHeroBanner from './BlogHeroBanner';
import PopularArticlesSection from './PopularArticlesSection';
import InterestingBlogsSection from './InterestingBlogsSection';
import BlogArticlesGridSection from './BlogArticlesGridSection';
import { normalizeBlogImageUrl, toPersianDigits } from './blogArticlesData';

// استوری‌ها فقط از API (/blog/stories/) دریافت می‌شوند.

type BackendStorySlide = {
  id?: number | string;
  media_type?: 'image' | 'video' | string | null;
  image?: string | null;
  video?: string | null;
  video_url?: string | null;
  poster?: string | null;
  media_url?: string | null;
  caption?: string | null;
  duration_seconds?: number | null;
  order?: number | null;
  created?: string | null;
  created_jalali?: string | null;
  hotel?:
    | number
    | {
        id?: number;
        name?: string;
        title?: string;
        slug?: string;
        city?: { name?: string; slug?: string } | string | null;
        stars?: number;
        star?: number;
        min_price?: number | string | null;
        main_image?: string | null;
      }
    | null;
};

type BackendStoryCategory = {
  id?: number;
  title?: string;
  thumbnail?: string | null;
  order?: number;
  stories?: BackendStorySlide[];
};

const VIDEO_EXT_REGEX = /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i;

function mapApiStoryHotelCard(
  rawHotel: BackendStorySlide['hotel'],
): StoryHotelCard | undefined {
  if (!rawHotel || typeof rawHotel !== 'object') return undefined;
  const name = rawHotel.name || rawHotel.title;
  if (!name) return undefined;

  const citySlug =
    typeof rawHotel.city === 'object'
      ? rawHotel.city?.slug
      : typeof rawHotel.city === 'string'
        ? rawHotel.city
        : undefined;
  const href =
    rawHotel.slug && citySlug
      ? `/hotel/${encodeURIComponent(citySlug)}/${encodeURIComponent(rawHotel.slug)}`
      : rawHotel.slug
        ? `/hotel/${encodeURIComponent(rawHotel.slug)}`
        : '/hotel';

  const rawPrice = Number(rawHotel.min_price);
  const priceLabel =
    Number.isFinite(rawPrice) && rawPrice > 0
      ? `${toPersianDigits(rawPrice.toLocaleString('en-US'))} تومان`
      : 'مشاهده و رزرو هتل';

  return {
    name,
    stars: Number(rawHotel.stars ?? rawHotel.star) || 5,
    priceLabel,
    href,
  };
}

function mapApiStoryCategories(rawList: BackendStoryCategory[]): StoryItem[] {
  return [...rawList]
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .map((cat, catIdx): StoryItem | null => {
      const catId =
        typeof cat.id === 'number' && Number.isFinite(cat.id)
          ? cat.id
          : catIdx + 1;
      const catTitle = cat.title?.trim() || 'استوری';
      const coverImage = normalizeBlogImageUrl(cat.thumbnail);
      const rawStories = Array.isArray(cat.stories) ? cat.stories : [];

      const slides: StorySlide[] = [...rawStories]
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
        .filter((s) =>
          Boolean(s?.video || s?.video_url || s?.image || s?.media_url),
        )
        .map((s, slideIdx): StorySlide => {
          const explicitVideo = s.video || s.video_url || '';
          const rawCandidate =
            s.media_type === 'video'
              ? explicitVideo || s.media_url || s.image || ''
              : explicitVideo || s.media_url || s.image || '';
          const mediaSrc = normalizeBlogImageUrl(rawCandidate);
          const isVideo =
            s.media_type === 'video' ||
            Boolean(explicitVideo) ||
            VIDEO_EXT_REGEX.test(mediaSrc);

          const finalSrc = isVideo
            ? mediaSrc
            : normalizeBlogImageUrl(s.image || s.media_url || rawCandidate);

          const posterSrc = isVideo
            ? normalizeBlogImageUrl(s.poster || s.image || cat.thumbnail)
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
            mediaType: isVideo ? 'video' : 'image',
            src: finalSrc,
            poster: posterSrc || undefined,
            durationMs,
            caption: s.caption?.trim() || undefined,
            hotelCard: mapApiStoryHotelCard(s.hotel),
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
    .filter((item): item is StoryItem => item !== null);
}

export default function MagazineView() {
  const searchParams = useSearchParams();
  const isArticlesView =
    searchParams.get('view') === 'articles' || Boolean(searchParams.get('q'));

  const swiperRef = useRef<SwiperType | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);
  const [selectedStoryId, setSelectedStoryId] = useState<number | null>(null);
  const [loadingStoryId, setLoadingStoryId] = useState<number | null>(null);

  const { data: apiStories, isLoading: storiesLoading } = useQuery<StoryItem[]>({
    queryKey: ['blog-stories-categories'],
    queryFn: async () => {
      try {
        const res = await generalInstance.get('/blog/stories/');
        const rawList = Array.isArray(res.data?.results)
          ? res.data.results
          : Array.isArray(res.data?.data)
            ? res.data.data
            : Array.isArray(res.data)
              ? res.data
              : [];
        if (rawList.length === 0) return [];
        return mapApiStoryCategories(rawList as BackendStoryCategory[]);
      } catch {
        return [];
      }
    },
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });

  const storyCategories = useMemo<StoryItem[]>(
    () => apiStories ?? [],
    [apiStories],
  );

  useEffect(() => {
    return () => {
      if (openTimerRef.current) {
        clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  const syncNavigationState = (swiper: SwiperType) => {
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
  };

  const handleStoryClick = (id: number) => {
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
    }
    setLoadingStoryId(id);
    openTimerRef.current = setTimeout(() => {
      setLoadingStoryId(null);
      setSelectedStoryId(id);
      openTimerRef.current = null;
    }, 700);
  };

  const hasMoreThanTen = storyCategories.length > 10;

  return (
    <div className="w-full">
      {/* ======================================================== */}
      {/* 0. Top Editorial Category Banner (Always Visible at Top) */}
      {/* ======================================================== */}
      <BlogHeroBanner />

      {isArticlesView ? (
        /* Paginated 4-Column Blog Cards Grid */
        <BlogArticlesGridSection />
      ) : (
        <>
          {/* ======================================================== */}
          {/* 1. Circular Stories / Destinations Bar (Swiper) */}
          {/* ======================================================== */}
          {storyCategories.length > 0 ? (
          <div className="relative pb-2 pt-5 sm:pb-4 sm:pt-6">
            <div className="relative flex items-center gap-1 sm:gap-3">
              {/* Navigation Arrow Right (Previous in RTL) - hidden on mobile, visible on sm+ */}
              {hasMoreThanTen && (
                <button
                  type="button"
                  onClick={() => swiperRef.current?.slidePrev()}
                  disabled={isBeginning}
                  aria-label="اسلاید قبلی"
                  className="z-10 hidden size-8 shrink-0 items-center justify-center rounded-full text-zinc-600 transition hover:text-zinc-900 active:scale-95 disabled:cursor-default disabled:opacity-30 sm:flex"
                >
                  <ChevronRight className="size-5" />
                </button>
              )}

              {/* Swiper Stories Container */}
              <div className="min-w-0 flex-1">
                <Swiper
                  dir="rtl"
                  modules={[Navigation]}
                  speed={450}
                  spaceBetween={10}
                  slidesPerView={3.6}
                  breakpoints={{
                    420: { slidesPerView: 4.3, spaceBetween: 12 },
                    640: { slidesPerView: 6, spaceBetween: 18 },
                    768: { slidesPerView: 7, spaceBetween: 20 },
                    1024: { slidesPerView: 9, spaceBetween: 20 },
                    1280: { slidesPerView: 10, spaceBetween: 20 },
                  }}
                  onSwiper={(swiper) => {
                    swiperRef.current = swiper;
                    syncNavigationState(swiper);
                  }}
                  onSlideChange={syncNavigationState}
                  onResize={syncNavigationState}
                  className="!py-1.5 sm:!py-2"
                >
                  {storyCategories.map((story) => {
                    const isLoading = loadingStoryId === story.id;
                    const isOpen = selectedStoryId === story.id;
                    const isDashed = isLoading || isOpen;

                    return (
                      <SwiperSlide key={story.id} className="select-none">
                        <div
                          onClick={() => handleStoryClick(story.id)}
                          className="relative flex cursor-pointer flex-col items-center gap-1.5 focus:outline-none sm:gap-2"
                        >
                          {/* Circular Image Container with Gap + SVG Stroke */}
                          <div className="relative flex size-[66px] items-center justify-center rounded-full sm:size-[84px]">
                            {/* Inner Image with clear white gap from outer stroke */}
                            <div className="relative z-10 size-[calc(100%-12px)] overflow-hidden rounded-full bg-zinc-100 sm:size-[calc(100%-14px)]">
                              <Image
                                fill
                                sizes="(max-width: 768px) 66px, 84px"
                                src={story.image}
                                alt={story.title}
                                referrerPolicy="no-referrer"
                                className="object-cover"
                              />
                            </div>

                            {/* SVG Stroke Ring with space around photo */}
                            <svg
                              className={`pointer-events-none absolute inset-0 z-20 size-full ${
                                isLoading ? 'animate-[spin_2.5s_linear_infinite]' : ''
                              }`}
                              viewBox="0 0 100 100"
                            >
                              <circle
                                cx="50"
                                cy="50"
                                r="47.5"
                                fill="none"
                                stroke="#ef4444"
                                strokeWidth="3.2"
                                strokeLinecap="round"
                                strokeDasharray={isDashed ? '13 11.87' : undefined}
                              />
                            </svg>
                          </div>

                          {/* City/Province Title */}
                          <span className="max-w-[76px] truncate text-center text-[11px] font-bold tracking-tight text-zinc-800 sm:max-w-[96px] sm:text-xs">
                            {story.title}
                          </span>
                        </div>
                      </SwiperSlide>
                    );
                  })}
                </Swiper>
              </div>

              {/* Navigation Arrow Left (Next in RTL) - hidden on mobile, visible on sm+ */}
              {hasMoreThanTen && (
                <button
                  type="button"
                  onClick={() => swiperRef.current?.slideNext()}
                  disabled={isEnd}
                  aria-label="اسلاید بعدی"
                  className="z-10 hidden size-8 shrink-0 items-center justify-center rounded-full text-zinc-600 transition hover:text-zinc-900 active:scale-95 disabled:cursor-default disabled:opacity-30 sm:flex"
                >
                  <ChevronLeft className="size-5" />
                </button>
              )}
            </div>
          </div>
          ) : null}

          {/* 2. Popular Articles Section (Below Stories) */}
          <PopularArticlesSection />

          {/* 3. Engaging / Interesting Blogs Carousel Section */}
          <InterestingBlogsSection />

          {/* Story Modal Viewer */}
          {storyCategories.length > 0 && (
            <StoryModal
              isOpen={selectedStoryId !== null}
              initialStoryId={selectedStoryId ?? storyCategories[0].id}
              onClose={() => setSelectedStoryId(null)}
              stories={storyCategories}
            />
          )}
        </>
      )}
    </div>
  );
}
