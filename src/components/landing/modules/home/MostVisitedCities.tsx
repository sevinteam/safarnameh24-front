'use client';

import 'swiper/css';
import 'swiper/css/pagination';

import { useRef } from 'react';
import { useQuery } from '@tanstack/react-query';

import { Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';

import { TopBarConfig } from '../../shared';
import { Skeleton } from '@/components/ui/skeleton';
import MostVisitedCity from './molecules/MostVisitedCity';
import { generalInstance, isEmptyOrInvalid } from '@/utils/services';

type Data = {
  id: number;
  name: string;
  slug: string;
  image: string;
  province: string;
  hotels_number: number;
};

type ApiResponse = { data: Data[] };

// ---------------------------

export function MostVisitedCities() {
  const swiperRef = useRef<SwiperType>(null);

  const { data, status } = useQuery<ApiResponse>({
    queryKey: ['most-visited-cities'],
    queryFn: () => generalInstance('/hotel/cities/homepage/'),
  });

  if (isEmptyOrInvalid({ data, status })) return null;

  return (
    <section>
      <TopBarConfig
        maxLength={6}
        arraylength={data?.data.length}
        className="mb-3 lg:mb-6"
        prevClickFunc={() => swiperRef.current?.slidePrev()}
        nextClickFunc={() => swiperRef.current?.slideNext()}
        title={{ type: 'single', text: 'مقاصد محبوب ایران' }}
        subtitle="پرطرفدارترین شهرهای گردشگری برای رزرو آنلاین هتل و اقامتگاه"
      />

      <div className="-mx-5 flex gap-6 xl:mx-0">
        {status === 'pending' ? (
          Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="grid w-44 gap-3 first:mr-5 xl:flex-1 xl:first:mr-0"
            >
              <Skeleton className="h-52 rounded-2xl" />
              <Skeleton className="h-6 rounded-xl" />
            </div>
          ))
        ) : (
          <Swiper
            className="w-full"
            spaceBetween={20}
            breakpoints={{
              0: {
                slidesPerView: 'auto',
                slidesOffsetAfter: 20,
                slidesOffsetBefore: 20,
              },
              1280: {
                slidesPerView: 6,
                slidesOffsetAfter: 0,
                slidesOffsetBefore: 0,
              },
            }}
            modules={[Navigation]}
            onSwiper={(swiper) => (swiperRef.current = swiper)}
          >
            {data?.data.map((city, index) => (
              <SwiperSlide
                key={index}
                className="max-w-44 select-none xl:max-w-full"
              >
                <MostVisitedCity {...city} priority={index < 4} />
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </div>
    </section>
  );
}
