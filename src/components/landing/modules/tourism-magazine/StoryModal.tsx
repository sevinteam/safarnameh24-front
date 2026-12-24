'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';
import { Navigation } from 'swiper/modules';
import { generalInstance } from '@/utils/services';
import 'swiper/css';

export type StoryHotelCard = {
  name: string;
  stars: number;
  priceLabel: string;
  href: string;
};

export type StorySlide = {
  id: string;
  backendId?: number;
  mediaType: 'image' | 'video';
  src: string;
  poster?: string;
  durationMs?: number;
  caption?: string;
  hotelCard?: StoryHotelCard;
};

export type StoryItem = {
  id: number;
  title: string;
  image: string;
  citySlug: string;
  slides: StorySlide[];
};

type Props = {
  isOpen: boolean;
  initialStoryId: number;
  onClose: () => void;
  stories: StoryItem[];
};

const DEFAULT_IMAGE_DURATION_MS = 9000;

export default function StoryModal({
  isOpen,
  initialStoryId,
  onClose,
  stories,
}: Props) {
  const [activeStoryIndex, setActiveStoryIndex] = useState(0);
  const [activeSubIndex, setActiveSubIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [videoErrorMap, setVideoErrorMap] = useState<Record<string, boolean>>({});
  const [swiperInstance, setSwiperInstance] = useState<SwiperType | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const elapsedRef = useRef(0);
  const lastFrameTimeRef = useRef<number | null>(null);
  const autoAdvanceLockRef = useRef(false);
  const pendingSubIndexRef = useRef<number | null>(null);
  const viewedStoryIdsRef = useRef<Set<number>>(new Set());

  // Sync initial story when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const index = stories.findIndex((s) => s.id === initialStoryId);
    const safeIndex = index !== -1 ? index : 0;
    setActiveStoryIndex(safeIndex);
    setActiveSubIndex(0);
    setProgress(0);
    setIsPaused(false);
    elapsedRef.current = 0;
    lastFrameTimeRef.current = null;
    autoAdvanceLockRef.current = false;
    swiperInstance?.slideTo(safeIndex, 0);
  }, [initialStoryId, isOpen, swiperInstance, stories]);

  // Recalculate Swiper spacing cleanly when active slide width changes
  useEffect(() => {
    if (!swiperInstance || !isOpen) return;
    const rafId = requestAnimationFrame(() => {
      swiperInstance.update();
    });
    return () => cancelAnimationFrame(rafId);
  }, [activeStoryIndex, swiperInstance, isOpen]);

  const currentStory = stories[activeStoryIndex] || stories[0];
  const slides = currentStory?.slides ?? [];
  const currentSlide = slides[activeSubIndex] || slides[0];
  const isCurrentVideo =
    currentSlide?.mediaType === 'video' && !videoErrorMap[currentSlide.id];

  const resetSlideTimer = useCallback(() => {
    elapsedRef.current = 0;
    lastFrameTimeRef.current = null;
    autoAdvanceLockRef.current = false;
    setProgress(0);
  }, []);

  const handleNext = useCallback(() => {
    resetSlideTimer();
    if (activeSubIndex < slides.length - 1) {
      setActiveSubIndex((prev) => prev + 1);
    } else if (activeStoryIndex < stories.length - 1) {
      const nextStoryIdx = activeStoryIndex + 1;
      setActiveStoryIndex(nextStoryIdx);
      setActiveSubIndex(0);
      swiperInstance?.slideTo(nextStoryIdx);
    } else {
      onClose();
    }
  }, [
    activeSubIndex,
    activeStoryIndex,
    slides.length,
    stories.length,
    swiperInstance,
    onClose,
    resetSlideTimer,
  ]);

  const handlePrev = useCallback(() => {
    resetSlideTimer();
    if (activeSubIndex > 0) {
      setActiveSubIndex((prev) => prev - 1);
    } else if (activeStoryIndex > 0) {
      const prevStoryIdx = activeStoryIndex - 1;
      const prevSlides = stories[prevStoryIdx]?.slides ?? [];
      const targetSub = Math.max(0, prevSlides.length - 1);
      pendingSubIndexRef.current = targetSub;
      setActiveStoryIndex(prevStoryIdx);
      setActiveSubIndex(targetSub);
      swiperInstance?.slideTo(prevStoryIdx);
    }
  }, [
    activeSubIndex,
    activeStoryIndex,
    stories,
    swiperInstance,
    resetSlideTimer,
  ]);

  const handleNextStoryCard = useCallback(() => {
    resetSlideTimer();
    if (activeStoryIndex < stories.length - 1) {
      const nextIdx = activeStoryIndex + 1;
      setActiveStoryIndex(nextIdx);
      setActiveSubIndex(0);
      swiperInstance?.slideTo(nextIdx);
    } else {
      onClose();
    }
  }, [activeStoryIndex, stories.length, swiperInstance, onClose, resetSlideTimer]);

  const handlePrevStoryCard = useCallback(() => {
    resetSlideTimer();
    if (activeStoryIndex > 0) {
      const prevIdx = activeStoryIndex - 1;
      setActiveStoryIndex(prevIdx);
      setActiveSubIndex(0);
      swiperInstance?.slideTo(prevIdx);
    }
  }, [activeStoryIndex, swiperInstance, resetSlideTimer]);

  // Smooth progress timer for image slides
  useEffect(() => {
    if (!isOpen || !currentSlide || isCurrentVideo || isPaused) {
      lastFrameTimeRef.current = null;
      return;
    }

    const duration = currentSlide.durationMs || DEFAULT_IMAGE_DURATION_MS;
    let frameId = 0;

    const tick = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const delta = now - lastFrameTimeRef.current;
      lastFrameTimeRef.current = now;
      elapsedRef.current += delta;

      const ratio = Math.min(1, elapsedRef.current / duration);
      setProgress(ratio);

      if (ratio >= 1) {
        if (!autoAdvanceLockRef.current) {
          autoAdvanceLockRef.current = true;
          handleNext();
        }
        return;
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isOpen, currentSlide, isCurrentVideo, isPaused, handleNext]);

  // Sync video playback with pause / mute state
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!isOpen || !isCurrentVideo || !videoEl) return;

    videoEl.muted = isMuted;
    if (isPaused) {
      videoEl.pause();
    } else {
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Ignore browser autoplay block edge-cases
        });
      }
    }
  }, [isOpen, isCurrentVideo, isPaused, isMuted, activeStoryIndex, activeSubIndex]);

  // Reset and reload video when switching slide
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!isOpen || !isCurrentVideo || !videoEl) return;
    videoEl.currentTime = 0;
  }, [isOpen, isCurrentVideo, activeStoryIndex, activeSubIndex]);

  // Record story view once per session when the slide is shown
  useEffect(() => {
    const backendId = currentSlide?.backendId;
    if (!isOpen || typeof backendId !== 'number' || !Number.isFinite(backendId)) {
      return;
    }
    if (viewedStoryIdsRef.current.has(backendId)) {
      return;
    }

    const storageKey = 'blog_viewed_stories';
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      const parsed: number[] = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed) && parsed.includes(backendId)) {
        viewedStoryIdsRef.current.add(backendId);
        return;
      }
      viewedStoryIdsRef.current.add(backendId);
      const next = Array.isArray(parsed) ? [...parsed, backendId] : [backendId];
      window.sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      viewedStoryIdsRef.current.add(backendId);
    }

    generalInstance.post(`/blog/stories/${backendId}/view/`).catch(() => {
      // Silent fallback while endpoint is pending deployment
    });
  }, [isOpen, currentSlide?.backendId]);

  // Keyboard navigation & ESC close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') handlePrev();
      if (e.key === 'ArrowLeft') handleNext();
      if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handlePrev, handleNext, onClose]);

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
    >
      {/* Top-Left Close Button ("بستن صفحه" matching Figma design) */}
      <button
        type="button"
        onClick={onClose}
        className="fixed left-4 top-4 z-50 inline-flex items-center justify-center rounded-lg border border-white/10 bg-[#2C2C2C]/95 px-4 py-2 text-xs font-bold text-white shadow-lg transition hover:bg-[#3A3A3A] active:scale-95 sm:left-8 sm:top-6"
      >
        بستن صفحه
      </button>

      {/* Main Centered Carousel Container */}
      <div className="relative flex h-[92dvh] w-full max-w-[1340px] items-center justify-center px-2 sm:h-[90vh] sm:px-6">
        <Swiper
          dir="rtl"
          modules={[Navigation]}
          initialSlide={activeStoryIndex}
          centeredSlides={true}
          slidesPerView="auto"
          slideToClickedSlide={true}
          spaceBetween={10}
          breakpoints={{
            640: { spaceBetween: 14 },
            1024: { spaceBetween: 16 },
          }}
          onSwiper={(swiper) => setSwiperInstance(swiper)}
          onSlideChange={(swiper) => {
            const targetSub = pendingSubIndexRef.current;
            pendingSubIndexRef.current = null;
            if (swiper.activeIndex !== activeStoryIndex) {
              setActiveStoryIndex(swiper.activeIndex);
              setActiveSubIndex(targetSub ?? 0);
              resetSlideTimer();
            } else if (targetSub !== null) {
              setActiveSubIndex(targetSub);
              resetSlideTimer();
            }
          }}
          className="!flex h-full w-full !items-center !overflow-visible !py-4 sm:!overflow-hidden sm:!py-6"
        >
          {stories.map((story, idx) => {
            const isActive = idx === activeStoryIndex;
            const storySlides = story.slides || [];
            const activeSlide = isActive
              ? storySlides[activeSubIndex] || storySlides[0]
              : storySlides[0];

            const renderAsVideo =
              isActive &&
              activeSlide?.mediaType === 'video' &&
              !videoErrorMap[activeSlide.id];

            const previewPoster =
              activeSlide?.poster ||
              (activeSlide?.mediaType === 'image' ? activeSlide.src : story.image);

            return (
              <SwiperSlide
                key={story.id}
                className={`!flex items-center justify-center transition-all duration-300 ${
                  isActive
                    ? 'z-20 !w-[min(86vw,310px)] sm:mx-5 sm:!w-[310px] lg:!w-[326px]'
                    : 'z-10 !w-[180px] cursor-pointer sm:!w-[205px] lg:!w-[225px]'
                }`}
              >
                {isActive ? (
                  /* ================= ACTIVE CENTER STORY CARD ================= */
                  <div
                    onPointerDown={() => setIsPaused(true)}
                    onPointerUp={() => setIsPaused(false)}
                    onPointerCancel={() => setIsPaused(false)}
                    className="relative flex h-[min(78dvh,550px)] w-full select-none flex-col justify-between overflow-hidden rounded-[20px] border border-white/20 bg-zinc-950 shadow-[0_20px_50px_rgba(0,0,0,0.55)] sm:h-[550px] lg:h-[575px]"
                  >
                    {/* Background Photo or Video Layer */}
                    <div className="absolute inset-0">
                      {renderAsVideo && activeSlide ? (
                        <video
                          ref={videoRef}
                          key={activeSlide.id}
                          src={activeSlide.src}
                          poster={activeSlide.poster || story.image}
                          autoPlay
                          playsInline
                          muted={isMuted}
                          onTimeUpdate={(e) => {
                            const el = e.currentTarget;
                            if (el.duration && Number.isFinite(el.duration)) {
                              setProgress(Math.min(1, el.currentTime / el.duration));
                            }
                          }}
                          onEnded={() => {
                            if (!autoAdvanceLockRef.current) {
                              autoAdvanceLockRef.current = true;
                              handleNext();
                            }
                          }}
                          onError={() =>
                            setVideoErrorMap((prev) => ({
                              ...prev,
                              [activeSlide.id]: true,
                            }))
                          }
                          className="size-full object-cover"
                        />
                      ) : (
                        <Image
                          fill
                          src={previewPoster || story.image}
                          alt={story.title}
                          sizes="(max-width: 640px) 86vw, 330px"
                          priority
                          className="object-cover"
                        />
                      )}

                      {/* Top & Bottom Scrim Gradients */}
                      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 via-black/35 to-transparent" />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                    </div>

                    {/* Tap Zones (Right = Previous Slide, Left = Next Slide in RTL) */}
                    <div className="absolute inset-x-0 bottom-32 top-20 z-10 flex">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePrev();
                        }}
                        aria-label="اسلاید قبلی استوری"
                        className="h-full w-1/3 bg-transparent focus:outline-none"
                      />
                      <div className="h-full w-1/3" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNext();
                        }}
                        aria-label="اسلاید بعدی استوری"
                        className="h-full w-1/3 bg-transparent focus:outline-none"
                      />
                    </div>

                    {/* Top Area: Segmented Animated Progress Bars & City Avatar Header */}
                    <div className="relative z-20 flex flex-col gap-3 p-4">
                      {/* Progress Segments */}
                      <div className="flex w-full items-center gap-1.5">
                        {storySlides.map((slideItem, i) => {
                          const barScale =
                            i < activeSubIndex
                              ? 1
                              : i === activeSubIndex
                                ? progress
                                : 0;

                          return (
                            <div
                              key={slideItem.id}
                              className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35"
                            >
                              <div
                                className="h-full w-full origin-right rounded-full bg-white"
                                style={{
                                  transform: `scaleX(${barScale})`,
                                }}
                              />
                            </div>
                          );
                        })}
                      </div>

                      {/* Header Row: Right = City Name & Avatar, Left = Video Mute & Pause Controls */}
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="relative size-9 shrink-0 overflow-hidden rounded-full border-2 border-[#F30F26] shadow-md">
                            <Image
                              fill
                              src={story.image}
                              alt={story.title}
                              sizes="36px"
                              className="object-cover"
                            />
                          </div>
                          <span className="truncate text-xs font-extrabold text-white drop-shadow">
                            {story.title}
                          </span>
                        </div>

                        <div
                          className="flex shrink-0 items-center gap-1.5"
                          onPointerDown={(e) => e.stopPropagation()}
                        >
                          {renderAsVideo && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsMuted((prev) => !prev);
                              }}
                              aria-label={isMuted ? 'وصل صدا' : 'قطع صدا'}
                              className="flex size-7 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60"
                            >
                              {isMuted ? (
                                <VolumeX className="size-3.5" />
                              ) : (
                                <Volume2 className="size-3.5" />
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsPaused((prev) => !prev);
                            }}
                            aria-label={isPaused ? 'ادامه پخش' : 'توقف موقت'}
                            className="flex size-7 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60"
                          >
                            {isPaused ? (
                              <Play className="size-3.5" />
                            ) : (
                              <Pause className="size-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Area: Figma Hotel Showcase Card OR Clean Caption */}
                    <div
                      className="relative z-20 p-3.5 sm:p-4"
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      {activeSlide?.hotelCard ? (
                        <div className="flex flex-col items-center gap-2">
                          {/* Centered White CTA Button ("مشاهده هتل") */}
                          <Link
                            href={activeSlide.hotelCard.href}
                            onClick={onClose}
                            className="inline-flex items-center justify-center rounded-[9px] bg-white px-4 py-1.5 text-[11px] font-extrabold text-zinc-900 shadow-[0_6px_18px_rgba(0,0,0,0.3)] transition hover:bg-zinc-100 active:scale-95"
                          >
                            مشاهده هتل
                          </Link>

                          {/* White Hotel Info Card + Vivid Red Price Bar */}
                          <Link
                            href={activeSlide.hotelCard.href}
                            onClick={onClose}
                            className="block w-full rounded-[14px] bg-white p-2 shadow-[0_12px_28px_rgba(0,0,0,0.35)] transition hover:bg-zinc-50"
                          >
                            <div className="flex items-center justify-between gap-2 px-1 pb-2 pt-0.5">
                              <span className="truncate text-[11px] font-extrabold text-zinc-900">
                                {activeSlide.hotelCard.name}
                              </span>

                              <div
                                className="flex shrink-0 items-center gap-0.5"
                                dir="ltr"
                                aria-label={`${activeSlide.hotelCard.stars} ستاره`}
                              >
                                {Array.from({
                                  length: activeSlide.hotelCard.stars,
                                }).map((_, sIdx) => (
                                  <Star
                                    key={sIdx}
                                    className="size-3 fill-[#F30F26] text-[#F30F26]"
                                  />
                                ))}
                              </div>
                            </div>

                            <div
                              className={`flex items-center rounded-[9px] bg-[#F30F26] px-3 py-1.5 text-white ${
                                activeSlide.hotelCard.priceLabel.includes('تومان')
                                  ? 'justify-between'
                                  : 'justify-center'
                              }`}
                            >
                              {activeSlide.hotelCard.priceLabel.includes('تومان') && (
                                <span className="text-[10px] font-semibold">
                                  شروع قیمت از :
                                </span>
                              )}
                              <span className="text-[11px] font-extrabold tabular-nums">
                                {activeSlide.hotelCard.priceLabel}
                              </span>
                            </div>
                          </Link>
                        </div>
                      ) : activeSlide?.caption ? (
                        <div className="rounded-xl bg-black/45 px-3.5 py-2.5 text-right backdrop-blur-sm">
                          <p className="line-clamp-2 text-xs font-semibold leading-relaxed text-white">
                            {activeSlide.caption}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  /* ================= INACTIVE SIDE STORY CARD ================= */
                  <div className="relative h-[390px] w-full overflow-hidden rounded-[18px] bg-zinc-900 opacity-85 shadow-xl transition-all duration-300 hover:opacity-100 sm:h-[430px] lg:h-[455px]">
                    <Image
                      fill
                      src={previewPoster || story.image}
                      alt={story.title}
                      sizes="230px"
                      className="object-cover brightness-75 transition-transform duration-300 hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/35" />

                    {/* Top-Right Avatar & City Name */}
                    <div className="relative z-10 flex items-center gap-2 p-3">
                      <div className="relative size-7 shrink-0 overflow-hidden rounded-full border border-white/75 shadow">
                        <Image
                          fill
                          src={story.image}
                          alt={story.title}
                          sizes="28px"
                          className="object-cover"
                        />
                      </div>
                      <span className="truncate text-[11px] font-bold text-white drop-shadow">
                        {story.title}
                      </span>
                    </div>
                  </div>
                )}
              </SwiperSlide>
            );
          })}
        </Swiper>

        {/* Flanking White Square Navigation Arrows Hugging the Center Card (Exact Figma Match) */}
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
          <div className="relative h-10 w-[min(86vw,310px)] sm:w-[310px] lg:w-[326px]">
            <button
              type="button"
              onClick={handlePrevStoryCard}
              disabled={activeStoryIndex <= 0}
              aria-label="استوری قبلی"
              className="pointer-events-auto absolute -right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg bg-white text-zinc-900 shadow-[0_6px_18px_rgba(0,0,0,0.3)] transition hover:bg-zinc-100 active:scale-95 disabled:pointer-events-none disabled:opacity-0 sm:-right-11"
            >
              <ChevronRight className="size-4" />
            </button>

            <button
              type="button"
              onClick={handleNextStoryCard}
              disabled={activeStoryIndex >= stories.length - 1}
              aria-label="استوری بعدی"
              className="pointer-events-auto absolute -left-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg bg-white text-zinc-900 shadow-[0_6px_18px_rgba(0,0,0,0.3)] transition hover:bg-zinc-100 active:scale-95 disabled:pointer-events-none disabled:opacity-0 sm:-left-11"
            >
              <ChevronLeft className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
