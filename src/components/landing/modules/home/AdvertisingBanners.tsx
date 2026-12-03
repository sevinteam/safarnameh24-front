'use client';

import 'swiper/css';
import 'swiper/css/effect-fade';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Autoplay, EffectFade, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper/types';

import { generalInstance } from '@/utils/services';
import { Skeleton } from '@/components/ui/skeleton';

type ApiBanner = {
  order: number;
  image: string;
  link: string | null;
  title?: string;
  subtitle?: string;
};

type ApiResponse = {
  data: { banners: ApiBanner[] };
};

type BannerCardData = {
  id: string;
  image: string;
  link: string;
  title?: string;
  subtitle?: string;
};

const BACKEND_ORIGIN = 'https://cps.zarvantrip.com';

function normalizeBannerImage(image: string): string {
  const trimmed = image.trim();
  if (trimmed.startsWith('/media/')) {
    return `${BACKEND_ORIGIN}${trimmed}`;
  }
  if (/^http:\/\/(www\.)?(cps\.)?zarvantrip\.com/i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  return trimmed;
}

function normalizeBannerLink(link: string | null | undefined): {
  href: string;
  isExternal: boolean;
} {
  const trimmed = link?.trim();
  if (!trimmed) {
    return { href: '/hotel', isExternal: false };
  }

  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const url = new URL(trimmed);
      const host = url.hostname.toLowerCase();
      if (host === 'zarvantrip.com' || host === 'www.zarvantrip.com') {
        return {
          href: `${url.pathname}${url.search}${url.hash}` || '/',
          isExternal: false,
        };
      }
      return { href: trimmed, isExternal: true };
    }
  } catch {
    return { href: '/hotel', isExternal: false };
  }

  return {
    href: trimmed.startsWith('/') ? trimmed : `/${trimmed}`,
    isExternal: false,
  };
}

function BannerMedia({
  banner,
  priority = false,
  sizes,
  variant,
}: {
  banner: BannerCardData;
  priority?: boolean;
  sizes: string;
  variant: 'main' | 'side';
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);

    const el = imgRef.current;
    if (el && el.complete) {
      if (el.naturalWidth > 0) {
        setIsLoaded(true);
      } else {
        setHasError(true);
      }
    }
  }, [banner.image]);

  const showFallbackSkeleton = !isLoaded || hasError;
  const { href, isExternal } = normalizeBannerLink(banner.link);

  return (
    <Link
      href={href}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      className="group relative block h-full w-full overflow-hidden rounded-2xl bg-zinc-200/70"
    >
      {showFallbackSkeleton && (
        <Skeleton className="absolute inset-0 z-10 h-full w-full rounded-2xl" />
      )}

      {!hasError && (
        <Image
          ref={imgRef}
          fill
          priority={priority}
          src={banner.image}
          alt={banner.title || 'پیشنهاد ویژه رزرو هتل در زروان تریپ'}
          sizes={sizes}
          referrerPolicy="no-referrer"
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          className={`object-cover transition-all duration-500 ${
            variant === 'main'
              ? 'group-hover:scale-[1.03]'
              : 'group-hover:scale-105'
          } ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </Link>
  );
}

// --------------------------

export function AdvertisingBanners() {
  const swiperRef = useRef<SwiperType | null>(null);

  const { data, status } = useQuery<ApiResponse>({
    queryKey: ['config-banners-home'],
    queryFn: () => generalInstance('/config/banners?path=/'),
  });

  if (status === 'pending') {
    return (
      <section aria-label="بنرهای تبلیغاتی" className="w-full">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Skeleton className="h-[230px] w-full rounded-2xl sm:h-[270px] lg:col-span-8 lg:h-[320px] xl:h-[340px]" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
            <Skeleton className="h-[145px] w-full rounded-2xl lg:h-[152px] xl:h-[162px]" />
            <Skeleton className="h-[145px] w-full rounded-2xl lg:h-[152px] xl:h-[162px]" />
          </div>
        </div>
      </section>
    );
  }

  const apiBanners: BannerCardData[] =
    status === 'success'
      ? [...(data?.data?.banners ?? [])]
          .filter((b) => Boolean(b?.image))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((b, idx) => ({
            id: `api-${b.order ?? idx}-${idx}`,
            image: normalizeBannerImage(b.image),
            link: b.link || '/hotel',
            title: b.title,
            subtitle: b.subtitle,
          }))
      : [];

  if (apiBanners.length === 0) {
    return null;
  }

  const sideBanners: BannerCardData[] = apiBanners.slice(1, 3);
  const mainSlides: BannerCardData[] = [
    apiBanners[0],
    ...apiBanners.slice(3),
  ];
  const hasSideBanners = sideBanners.length > 0;
  const isSingleSideBanner = sideBanners.length === 1;

  return (
    <section aria-label="پیشنهادها و بنرهای ویژه" className="w-full">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* بنر اصلی (ستون راست در RTL؛ در صورت نبود ستون چپ، تمام عرض بزرگ نمایش داده می‌شود) */}
        <div
          className={`relative w-full overflow-hidden rounded-2xl ${
            hasSideBanners
              ? 'h-[230px] sm:h-[270px] lg:col-span-8 lg:h-[320px] xl:h-[340px]'
              : 'h-[230px] sm:h-[290px] lg:col-span-12 lg:h-[340px] xl:h-[380px]'
          }`}
        >
          <Swiper
            key={mainSlides.map((s) => s.id).join('|')}
            slidesPerView={1}
            loop={mainSlides.length > 1}
            effect="fade"
            fadeEffect={{ crossFade: true }}
            speed={900}
            autoplay={
              mainSlides.length > 1
                ? {
                    delay: 8000,
                    pauseOnMouseEnter: true,
                    disableOnInteraction: false,
                  }
                : false
            }
            modules={[Autoplay, EffectFade, Navigation]}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            className="h-full w-full"
          >
            {mainSlides.map((slide, idx) => (
              <SwiperSlide key={slide.id} className="relative h-full w-full">
                <BannerMedia
                  banner={slide}
                  priority={idx === 0}
                  sizes={
                    hasSideBanners
                      ? '(max-width: 1024px) 100vw, 66vw'
                      : '100vw'
                  }
                  variant="main"
                />
              </SwiperSlide>
            ))}
          </Swiper>

          {mainSlides.length > 1 && (
            <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2 sm:bottom-5 sm:left-5">
              <button
                type="button"
                aria-label="بنر قبلی"
                onClick={() => swiperRef.current?.slidePrev()}
                className="inline-flex size-9 items-center justify-center rounded-lg bg-white p-0 leading-none text-zinc-800 shadow-md transition hover:bg-zinc-100 sm:size-10"
              >
                <ChevronRight className="block size-5" strokeWidth={2.2} />
              </button>
              <button
                type="button"
                aria-label="بنر بعدی"
                onClick={() => swiperRef.current?.slideNext()}
                className="inline-flex size-9 items-center justify-center rounded-lg bg-white p-0 leading-none text-zinc-800 shadow-md transition hover:bg-zinc-100 sm:size-10"
              >
                <ChevronLeft className="block size-5" strokeWidth={2.2} />
              </button>
            </div>
          )}
        </div>

        {/* ستون چپ: ۱ بنر تمام‌قد یا ۲ بنر روی هم */}
        {hasSideBanners && (
          <div
            className={`grid grid-cols-1 gap-4 lg:col-span-4 lg:grid-cols-1 ${
              isSingleSideBanner ? '' : 'sm:grid-cols-2'
            }`}
          >
            {sideBanners.map((banner) => (
              <div
                key={banner.id}
                className={
                  isSingleSideBanner
                    ? 'h-[175px] w-full sm:h-[210px] lg:h-[320px] xl:h-[340px]'
                    : 'h-[145px] w-full sm:h-[156px] lg:h-[152px] xl:h-[162px]'
                }
              >
                <BannerMedia
                  banner={banner}
                  sizes={
                    isSingleSideBanner
                      ? '(max-width: 1024px) 100vw, 33vw'
                      : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
                  }
                  variant="side"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
