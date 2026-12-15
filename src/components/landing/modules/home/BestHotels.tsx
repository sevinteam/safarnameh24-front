'use client';

import 'swiper/css';
import { Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import Link from 'next/link';
import { useRef } from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';

import { TopBarConfig } from '../../shared';
import { Skeleton } from '@/components/ui/skeleton';
import { generalInstance, isEmptyOrInvalid } from '@/utils/services';

type Data = {
  hotel_slug: string;
  city_slug?: string | null;
  image_logo_hotel: string;
};

type ApiResponse = {
  data: Data[];
};

// -----------------------------------------------

export function BestHotels() {
  // استفاده از تایپ امن برای جلوگیری از ارور نبود تعاریف تایپ Swiper
  const swiperRef = useRef<any>(null);

  const { data, status } = useQuery<ApiResponse>({
    queryKey: ['best-hotels'],
    queryFn: () => generalInstance('/hotel/hotels/'),
  });

  if (isEmptyOrInvalid({ data, status })) return null;

  return (
    <div className="-ml-5 lg:ml-0">
      <TopBarConfig
        maxLength={6}
        className=""
        arraylength={data?.data?.length ?? 0}
        prevClickFunc={() => swiperRef.current?.slidePrev()}
        nextClickFunc={() => swiperRef.current?.slideNext()}
        title={{ type: 'single', text: 'هتل های برتر ایران' }}
        subtitle="برخی از گروه های هتلداری بزرگ ایران که به ما اعتماد کرده اند"
      />

      {status === 'pending' ? (
        <>
          <Skeleton className="h-32 w-full xl:hidden" />

          <div className="hidden gap-5 xl:flex">
            {Array(6)
              .fill(null)
              .map((_, index) => (
                <Skeleton key={index} className="h-32 w-full" />
              ))}
          </div>
        </>
      ) : (
        <Swiper
          spaceBetween={20}
          breakpoints={{
            0: { slidesPerView: 'auto', slidesOffsetAfter: 22 },
            1280: { slidesPerView: 6, slidesOffsetAfter: 0 },
          }}
          modules={[Navigation]}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
          className="bestHotels-swiper h-32 lg:h-36"
        >
          {data?.data?.map((hotel, index) => {
            const citySlug = hotel?.city_slug || 'tehran';
            return (
              <SwiperSlide
                key={hotel?.hotel_slug || index}
                className="max-w-40 select-none xl:max-w-full"
              >
                <Link
                  href={`/hotel/${encodeURIComponent(citySlug)}/${hotel.hotel_slug}`}
                  className="flex-center group relative h-28 rounded-xl bg-white p-4 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.02)] xl:h-32 xl:p-6"
                >
                  {hotel?.image_logo_hotel && (
                    <Image
                      width={200}
                      height={200}
                      loading="lazy"
                      quality={75}
                      sizes="(max-width: 640px) 128px, 160px"
                      alt={`لوگوی هتل ${hotel.hotel_slug.replace(/-/g, ' ')} - زروان تریپ`}
                      src={
                        hotel.image_logo_hotel.startsWith('http://')
                          ? hotel.image_logo_hotel.replace('http://', 'https://')
                          : hotel.image_logo_hotel
                      }
                      referrerPolicy="no-referrer"
                      className="full-size object-contain"
                    />
                  )}

                  <div className="absolute bottom-1 left-1/2 -z-10 h-10 w-20 -translate-x-1/2 rounded-xl bg-cs-red transition-all delay-100 duration-200 ease-in-out group-hover:-bottom-2" />
                </Link>
              </SwiperSlide>
            );
          })}
        </Swiper>
      )}
    </div>
  );
}
