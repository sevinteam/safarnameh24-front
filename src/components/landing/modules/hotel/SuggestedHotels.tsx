'use client';

import 'swiper/css';
import 'swiper/css/pagination';

import { useRef, useMemo } from 'react';
import { Hotel } from '@/types';
import { axiosInstance } from '@/utils/axios';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';
import { Navigation, Autoplay } from 'swiper/modules';

import { Section } from './molecules/Section';
import { Skeleton } from '@/components/ui/skeleton';
import { isEmptyOrInvalid } from '@/utils/services';
import { TopBarConfig } from '../../shared';
import HotelCardTypeA from '../../shared/hotel-card/hotel-card.type-a';
import {
  fetchFlashSaleHotelSlugs,
  filterSuggestedHotels,
} from '../../shared/hotel-card/filterSuggestedHotels';

type Props = { hotelSlug: string };

function hasLastMinuteDiscount(hotel: Hotel): boolean {
  const h = hotel as any;
  if (typeof h?.price_info?.is_last_minute === 'boolean') {
    return h.price_info.is_last_minute;
  }
  if (typeof h?.is_last_minute === 'boolean') {
    return h.is_last_minute;
  }
  if (typeof h?.has_last_minute === 'boolean') {
    return h.has_last_minute;
  }
  return false;
}

// ----------------------------

export function SuggestedHotels(props: Props) {
  const { hotelSlug } = props;
  const swiperRef = useRef<SwiperType>(null);
  const queryClient = useQueryClient();

  const { data, status } = useQuery<{
    hotels: Hotel[];
    excludedSlugs: string[];
  }>({
    staleTime: 1000 * 60 * 5,
    enabled: Boolean(hotelSlug),
    queryKey: ['suggested-hotels-by-slug', hotelSlug],
    queryFn: async () => {
      const [res, excludedSlugs] = await Promise.all([
        axiosInstance(`/hotel/hotels/by-hotel-slug/${hotelSlug}`),
        queryClient
          .fetchQuery({
            queryKey: ['flash-sale-excluded-slugs'],
            queryFn: fetchFlashSaleHotelSlugs,
            staleTime: 1000 * 60 * 5,
          })
          .catch(() => [] as string[]),
      ]);
      const payload = res?.data?.data ?? res?.data;
      return {
        hotels: Array.isArray(payload) ? payload : [],
        excludedSlugs,
      };
    },
  });

  const cleanHotels = useMemo(() => {
    return filterSuggestedHotels(data?.hotels || [], data?.excludedSlugs || []);
  }, [data]);

  if (isEmptyOrInvalid({ data: { data: cleanHotels }, status })) return null;

  const city = cleanHotels[0]?.city?.name;
  const citySlug = (cleanHotels[0]?.city as { slug?: string } | undefined)
    ?.slug;
  const province = cleanHotels[0]?.city?.province;

  const topBarConfigTitle = city
    ? `هتل های پیشنهادی شهر ${city}`
    : 'هتل های پیشنهادی';

  const viewAllHref = citySlug
    ? `/hotel/${encodeURIComponent(citySlug)}`
    : `/hotel?city=${encodeURIComponent(city || '')}&province=${encodeURIComponent(String(province || ''))}`;

  return (
    <Section sectionID="suggested-hotels" className="-ml-5 xl:ml-0">
      <TopBarConfig
        arraylength={cleanHotels.length}
        subtitle="هتل های پیشنهادی زروان تریپ  رو از دست نده !"
        title={{ type: 'single', text: topBarConfigTitle }}
        prevClickFunc={() => swiperRef.current?.slidePrev()}
        nextClickFunc={() => swiperRef.current?.slideNext()}
        viewAllHref={viewAllHref}
      />

      {status === 'pending' ? (
        <>
          <Skeleton className="h-[23.5rem] xl:hidden" />
          <div className="hidden h-[23.5rem] grid-cols-4 gap-5 xl:grid">
            {Array(4)
              .fill(null)
              .map((_, index) => (
                <Skeleton key={index} className="rounded-xl" />
              ))}
          </div>
        </>
      ) : (
        <Swiper
          spaceBetween={20}
          breakpoints={{
            0: { slidesPerView: 'auto', slidesOffsetAfter: 22 },
            1280: {
              slidesPerView: 4,
              slidesOffsetAfter: 0,
            },
          }}
          speed={600}
          autoplay={
            cleanHotels && cleanHotels.length > 4
              ? {
                  delay: 4000,
                  pauseOnMouseEnter: true,
                }
              : false
          }
          modules={[Navigation, Autoplay]}
          className="suggestedHotels-swiper"
          onSwiper={(swiper) => (swiperRef.current = swiper)}
        >
          {cleanHotels.map((hotel, index) => (
            <SwiperSlide
              key={index}
              className="!flex !h-auto max-w-72 flex-col select-none pb-4 xl:max-w-full"
            >
              <div className="relative flex w-full flex-1 flex-col">
                {hasLastMinuteDiscount(hotel) && (
                  <span className="pointer-events-none absolute right-5 top-5 z-10 inline-flex animate-pulse items-center gap-1.5 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-md shadow-rose-600/40">
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-80" />
                      <span className="relative inline-flex size-2 rounded-full bg-white" />
                    </span>
                    <span>لحظه آخری</span>
                  </span>
                )}

                <HotelCardTypeA info={hotel as any} className="w-full flex-1" />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      )}
    </Section>
  );
}