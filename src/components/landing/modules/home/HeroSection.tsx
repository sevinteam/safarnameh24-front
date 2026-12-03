'use client';

import 'swiper/css';
import '@/styles/swiper.css';

import 'swiper/css/pagination';
import 'swiper/css/effect-fade';

import Image from 'next/image';
import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { generalInstance } from '@/utils/services';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Skeleton } from '@/components/ui/skeleton';

import type { HeroSlide } from '@/types/landing/home';
import SearchAndFilter from './molecules/SearchAndFilter';
import { Autoplay, Pagination, EffectFade } from 'swiper/modules';

type ApiResponse = HeroSlide[];

// -----------------------------------

export function HeroSection() {
  const [controlSlides, setControlSlides] = useState({
    allowSlidePrev: false,
    allowSlideNext: true,
  });

  const { data: rawData, status } = useQuery<any>({
    queryKey: ['config-slides'],
    queryFn: () => generalInstance('/config/slides/'),
  });

  const heroSlides = Array.isArray(rawData?.data)
    ? rawData.data
    : Array.isArray(rawData)
      ? rawData
      : [];

  function handleSetControlSlides(slide: 'next' | 'prev', value: boolean) {
    setControlSlides((prevValue) => ({
      ...prevValue,
      [`allowSlide${slide.charAt(0).toUpperCase() + slide.slice(1)}`]: value,
    }));
  }

  if (status === 'error') {
    return null;
  }

  const showEmptySlidesBanner = status === 'success' && heroSlides.length === 0;

  return (
    <div className="relative -mb-4 hidden lg:block">
      {status !== 'pending' && <SearchAndFilter />}

      {status === 'pending' ? (
        <Skeleton className="h-[36rem] w-full rounded-2xl xl:h-[40rem]" />
      ) : showEmptySlidesBanner ? (
        <div className="relative flex h-[24rem] w-full flex-col items-center justify-start overflow-hidden rounded-2xl border border-zinc-200/80 bg-gradient-to-bl from-zinc-50 via-white to-red-50/40 px-8 pt-12 text-zinc-900 xl:h-[26rem] xl:pt-14">
          <div className="flex flex-col items-center gap-3 text-center">
            <h2 className="text-2xl font-extrabold text-zinc-900 xl:text-3xl">
              رزرو آنلاین هتل‌های ایران و جهان با زروان تریپ
            </h2>
            <p className="text-sm font-medium text-zinc-600">
              مقصد و تاریخ سفر خود را انتخاب کنید و بهترین قیمت‌ها را مقایسه کنید.
            </p>
          </div>
        </div>
      ) : (
        <Swiper
          slidesPerView={1}
          grabCursor={true}
          effect={'fade'}
          speed={800}
          autoplay={{
            delay: 8000,
            pauseOnMouseEnter: true,
            disableOnInteraction: false,
          }}
          pagination={{ clickable: true }}
          onSlideChange={(swiper) => {
            if (swiper.activeIndex === 0) handleSetControlSlides('prev', false);
            else handleSetControlSlides('prev', true);

            if (swiper.activeIndex === swiper.slides.length - 1)
              handleSetControlSlides('next', false);
            else handleSetControlSlides('next', true);
          }}
          modules={[Pagination, Autoplay, EffectFade]}
          allowSlidePrev={controlSlides.allowSlidePrev}
          allowSlideNext={controlSlides.allowSlideNext}
          className="heroSection-swiper h-[36rem] rounded-2xl xl:h-[40rem]"
        >
          {heroSlides.map((slide: HeroSlide, index: number) => (
            <SwiperSlide
              key={index}
              className="flex-center relative max-w-full select-none overflow-hidden rounded-2xl bg-zinc-200"
            >
              {slide.image && (
                <Image
                  fill
                  priority
                  src={slide.image}
                  alt="hotel-pictures"
                  referrerPolicy="no-referrer"
                  className="full-size object-cover"
                />
              )}
            </SwiperSlide>
          ))}
        </Swiper>
      )}
    </div>
  );
}
