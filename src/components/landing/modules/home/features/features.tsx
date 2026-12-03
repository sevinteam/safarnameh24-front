'use client';

import 'swiper/css';
import '@/styles/swiper.css';
import 'swiper/css/pagination';

import { FEATURES } from './constants';
import FeatureCard from './feature-card';

import { Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

// ------------------------------

export function Features() {
  return (
    <div className="sm:-ml-5 xl:ml-0">
      {/* Small-Device */}
      <div className="overflow-hidden rounded-xl sm:rounded-none xl:hidden">
        <Swiper
          spaceBetween={20}
          modules={[Pagination]}
          className="services-swiper"
          pagination={{ clickable: true, dynamicBullets: true }}
          breakpoints={{
            0: { slidesPerView: 1, slidesOffsetAfter: 0 },
            640: { slidesPerView: 'auto', slidesOffsetAfter: 22 },
          }}
        >
          {FEATURES.map((service, index) => (
            <SwiperSlide key={index} className="select-none sm:max-w-80">
              <FeatureCard {...service} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      {/* Large-Device */}
      <div className="hidden grid-cols-4 gap-4 xl:grid">
        {FEATURES.map((service, index) => (
          <SwiperSlide key={index} className="select-none sm:max-w-80">
            <FeatureCard {...service} />
          </SwiperSlide>
        ))}
      </div>
    </div>
  );
}
