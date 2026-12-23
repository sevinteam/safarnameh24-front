'use client';

import 'swiper/css';
import 'swiper/css/effect-fade';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Autoplay, EffectFade, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper/types';

import { generalInstance } from '@/utils/services';
import { Skeleton } from '@/components/ui/skeleton';

type Banner = {
  order: number;
  image: string;
  link: string | null;
  title?: string;
};

function BannerCard({
  banner,
  sizes,
  priority = false,
}: {
  banner: Banner;
  sizes: string;
  priority?: boolean;
}) {
  const [loaded, setLoaded] = useState(priority);

  const rawSrc = banner.image.startsWith('/media/')
    ? `https://cps.safarnameh24.com${banner.image}`
    : banner.image;
  const src = rawSrc.startsWith('http://')
    ? rawSrc.replace('http://', 'https://')
    : rawSrc;

  const href =
    banner.link?.trim().replace(/^https?:\/\/(www\.)?safarnameh24\.com/i, '') ||
    '/hotel';

  return (
    <Link
      href={href}
      target={href.startsWith('http') ? '_blank' : undefined}
      rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
      className="relative block h-full w-full overflow-hidden rounded-2xl bg-zinc-200/70 lg:rounded-3xl"
    >
      {!loaded && (
        <Skeleton className="absolute inset-0 z-10 h-full w-full rounded-2xl lg:rounded-3xl" />
      )}

      <Image
        fill
        priority={priority}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        quality={75}
        src={src}
        alt={banner.title || 'پیشنهاد ویژه سفرنامه ۲۴ '}
        sizes={sizes}
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`object-cover transition-opacity duration-200 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </Link>
  );
}

export function AdvertisingBanners() {
  const swiperRef = useRef<SwiperType | null>(null);

  const { data, status } = useQuery<{ data: { banners: Banner[] } }>({
    queryKey: ['config-banners-home'],
    queryFn: () => generalInstance('/config/banners/?path=/'),
  });

  if (status === 'pending') {
    return (
      <section aria-label="بنرهای تبلیغاتی" className="w-full">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2.1fr_1fr] lg:gap-5">
          <Skeleton className="aspect-[1240/453] w-full rounded-2xl lg:aspect-auto lg:h-[270px] lg:rounded-3xl xl:h-[330px]" />
          <div className="hidden lg:grid lg:grid-cols-1 lg:gap-5">
            <Skeleton className="aspect-[1070/427] w-full rounded-2xl lg:aspect-auto lg:h-[127px] lg:rounded-3xl xl:h-[157px]" />
            <Skeleton className="aspect-[1070/427] w-full rounded-2xl lg:aspect-auto lg:h-[127px] lg:rounded-3xl xl:h-[157px]" />
          </div>
        </div>
      </section>
    );
  }

  const banners =
    status === 'success'
      ? [...(data?.data?.banners ?? [])]
          .filter((b) => Boolean(b?.image))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      : [];

  if (banners.length === 0) return null;

  const sideBanners = banners.slice(1, 3);
  const mainSlides = [banners[0], ...banners.slice(3)];
  const hasSide = sideBanners.length > 0;
  const singleSide = sideBanners.length === 1;

  return (
    <section aria-label="پیشنهادها و بنرهای ویژه" className="w-full">
      <div
        className={`grid grid-cols-1 gap-4 lg:gap-5 ${
          hasSide ? 'lg:grid-cols-[2.1fr_1fr]' : ''
        }`}
      >
        <div
          className={`relative w-full overflow-hidden rounded-2xl ${
            hasSide
              ? 'aspect-[1240/453] lg:aspect-auto lg:h-[270px] xl:h-[330px]'
              : 'aspect-[1240/453]'
          }`}
        >
          <Swiper
            key={mainSlides.length}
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
              <SwiperSlide
                key={`${slide.order}-${idx}`}
                className="relative h-full w-full"
              >
                <BannerCard
                  banner={slide}
                  priority={idx === 0}
                  sizes={
                    hasSide
                      ? '(max-width: 1024px) calc(100vw - 40px), 820px'
                      : '(max-width: 1024px) calc(100vw - 40px), 1240px'
                  }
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

        {hasSide && (
          <div className="hidden lg:grid lg:grid-cols-1 lg:gap-5">
            {sideBanners.map((banner, idx) => (
              <div
                key={`${banner.order}-${idx}`}
                className={
                  singleSide
                    ? 'aspect-[1070/427] w-full lg:aspect-auto lg:h-[270px] xl:h-[330px]'
                    : 'aspect-[1070/427] w-full lg:aspect-auto lg:h-[127px] xl:h-[157px]'
                }
              >
                <BannerCard
                  banner={banner}
                  priority={idx < 2}
                  sizes="(min-width: 1024px) 420px, 1px"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
