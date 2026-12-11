'use client';

import 'swiper/css';
import { useRef } from 'react';

import { Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';
import { MOCK_HOTELS } from './/config';

import HotelCardTypeA from './/hotel-card.type-a';

// ------------------------------

export function RecommendedHotels() {
  const swiperRef = useRef<SwiperType>(null);

  return (
    <section className="">
      <Swiper
        breakpoints={{
          0: {
            slidesPerView: 'auto',
            slidesOffsetAfter: 20,
            slidesOffsetBefore: 20,
          },
          1280: {
            slidesPerView: 4,
            slidesOffsetAfter: 0,
            slidesOffsetBefore: 0,
          },
        }}

        spaceBetween={20}
        modules={[Pagination]}
        onSwiper={(swiper) => (swiperRef.current = swiper)}
      >
        {MOCK_HOTELS.map((item, i) => (
          <SwiperSlide
            key={String(item.id + i)}
            className="max-w-74 select-none xl:max-w-full"
          >
            <HotelCardTypeA info={item} />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
