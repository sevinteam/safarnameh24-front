'use client';

import 'swiper/css';
import 'swiper/css/pagination';

import { useState, useRef, useMemo } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';
import { Navigation, Autoplay } from 'swiper/modules';

import { axiosInstance } from '@/utils/axios';
import { generalInstance } from '@/utils/services';
import { Skeleton } from '@/components/ui/skeleton';
import { TopBarConfig } from '../../shared';
import HotelCardTypeA from '../../shared/hotel-card/hotel-card.type-a';
import { HotelCard } from '../../shared/hotel-card/config';
import {
  fetchFlashSaleHotelSlugs,
  filterSuggestedHotels,
  normalizeHotelToCard,
} from '../../shared/hotel-card/filterSuggestedHotels';

type CityItem = {
  id: number;
  name: string;
  slug: string;
  hotels_count?: number;
};

export function SuggestedHotels() {
  const swiperRef = useRef<SwiperType | null>(null);
  const queryClient = useQueryClient();
  const [selectedCity, setSelectedCity] = useState<string>('');

  const { data: queryData, status } = useQuery<any>({
    staleTime: 1000 * 60 * 5,
    queryKey: ['suggested-hotels-by-city', selectedCity],
    queryFn: async () => {
      // لیست اسلاگ‌های هتل‌هایی که تمام اتاق‌هایشان تخفیف‌دار/شگفت‌انگیز است
      const excludedSlugsPromise = queryClient
        .fetchQuery({
          queryKey: ['flash-sale-excluded-slugs'],
          queryFn: fetchFlashSaleHotelSlugs,
          staleTime: 1000 * 60 * 5,
        })
        .catch(() => [] as string[]);

      // ۱. اندپوینت جامع کارت هتل‌ها (بخش پیشنهادی / special_offer)
      const fetchRecommended = async () => {
        try {
          const url = `/hotels/recommended-hotels/?type=special_offer${
            selectedCity ? `&city=${encodeURIComponent(selectedCity)}` : ''
          }`;
          const res = await axiosInstance(url);
          const resData = res?.data?.data ?? res?.data;
          if (
            resData &&
            Array.isArray(resData.hotels) &&
            resData.hotels.length > 0
          ) {
            return resData;
          }
        } catch {
          // ادامه به فال‌بک
        }

        try {
          const directRes = await axiosInstance(
            '/hotel/hotels/suggested-hotels/',
          );
          const data = directRes?.data?.data ?? directRes?.data;
          if (Array.isArray(data) && data.length > 0) {
            return data;
          }
        } catch {
          // ادامه
        }

        try {
          const fallbackRes = await generalInstance(
            '/hotel/hotels/suggested-hotels/',
          );
          const fbData = fallbackRes?.data?.data ?? fallbackRes?.data;
          if (Array.isArray(fbData) && fbData.length > 0) {
            return fbData;
          }
        } catch {
          // ادامه
        }

        return null;
      };

      const [resData, excludedSlugs] = await Promise.all([
        fetchRecommended(),
        excludedSlugsPromise,
      ]);

      return {
        data: resData,
        excludedSlugs,
      };
    },
    placeholderData: keepPreviousData,
  });

  const { cities, activeCity, hotelsList } = useMemo(() => {
    const rawData = queryData?.data;
    const excludedSlugs: string[] = Array.isArray(queryData?.excludedSlugs)
      ? queryData.excludedSlugs
      : [];

    if (!rawData) {
      return {
        cities: [] as CityItem[],
        activeCity: undefined as CityItem | undefined,
        hotelsList: [] as HotelCard[],
      };
    }

    // ساختار اصلی اندپوینت جامع HotelCardsCollectionAPIView: { cities, active_city, hotels }
    if (typeof rawData === 'object' && !Array.isArray(rawData)) {
      const rawHotels = Array.isArray(rawData.hotels) ? rawData.hotels : [];
      // فیلتر هتل‌هایی که کل اتاق‌هایشان تخفیف/لحظه آخری گرفته و در شگفت‌انگیز هستند
      const cleanHotels: HotelCard[] = filterSuggestedHotels(
        rawHotels,
        excludedSlugs,
      ).map(normalizeHotelToCard);

      const rawCities: CityItem[] = Array.isArray(rawData.cities)
        ? rawData.cities
        : [];
      const aCity: CityItem | undefined =
        rawData.active_city ||
        rawCities.find((c) => c.slug === selectedCity) ||
        rawCities[0];

      // تصحیح تعداد هتل‌های شهر در صورت خروج هتل‌های تخفیف‌دار به شگفت‌انگیز
      const adjustedCities = rawCities.map((c) => {
        const isCurrentCity =
          aCity && (c.slug === aCity.slug || c.name === aCity.name);
        return isCurrentCity
          ? { ...c, hotels_count: cleanHotels.length }
          : c;
      });

      return {
        cities: adjustedCities,
        activeCity: aCity,
        hotelsList: cleanHotels,
      };
    }

    // در حالت آرایه (فال‌بک به اندپوینت قبلی)
    if (Array.isArray(rawData)) {
      const cleanAll: HotelCard[] = filterSuggestedHotels(
        rawData,
        excludedSlugs,
      ).map(normalizeHotelToCard);
      const map = new Map<string, CityItem>();

      cleanAll.forEach((h, idx) => {
        const cName = h.city || 'تهران';
        const cSlug = h.city_slug || 'tehran';
        if (!map.has(cSlug)) {
          map.set(cSlug, {
            id: idx + 1,
            name: cName,
            slug: cSlug,
            hotels_count: 0,
          });
        }
        const item = map.get(cSlug)!;
        item.hotels_count = (item.hotels_count || 0) + 1;
      });

      const cArr = Array.from(map.values()).slice(0, 10);
      const aCity = cArr.find((c) => c.slug === selectedCity) || cArr[0];
      const filtered =
        selectedCity && aCity
          ? cleanAll.filter(
              (h) => h.city_slug === aCity.slug || h.city === aCity.name,
            )
          : cleanAll;

      return {
        cities: cArr,
        activeCity: aCity,
        hotelsList: filtered,
      };
    }

    return {
      cities: [] as CityItem[],
      activeCity: undefined as CityItem | undefined,
      hotelsList: [] as HotelCard[],
    };
  }, [queryData, selectedCity]);

  const finalHotels = hotelsList;
  const isLoading = finalHotels.length === 0 && status === 'pending';

  if ((status === 'success' || status === 'error') && finalHotels.length === 0)
    return null;

  return (
    <section>
      <TopBarConfig
        className="mb-2 lg:mb-5"
        arraylength={finalHotels.length}
        viewAllHref={
          activeCity?.slug
            ? `/hotel/${encodeURIComponent(activeCity.slug)}`
            : '/hotel'
        }
        prevClickFunc={() => swiperRef.current?.slidePrev()}
        nextClickFunc={() => swiperRef.current?.slideNext()}
        title={{ type: 'single', text: 'هتل های پیشنهادی' }}
        subtitle="بهترین اقامتگاه‌های هر شهر بر اساس امتیاز و نظرات مسافران"
      />

      {/* تب‌های تفکیک شهر مستقیم خروجی اندپوینت جامع (بدون تب متفرقه) */}
      {cities.length > 1 && (
        <div className="-ml-5 mb-6 h-9 overflow-hidden xl:ml-0">
          <Swiper
            className="w-full"
            spaceBetween={12}
            watchOverflow
            breakpoints={{
              0: {
                slidesPerView: 'auto',
                slidesOffsetAfter: 20,
              },
              1280: {
                slidesPerView: 'auto',
                slidesOffsetAfter: 0,
              },
            }}
          >
            {cities.map((city) => {
              const isActive = activeCity
                ? activeCity.slug === city.slug || activeCity.name === city.name
                : selectedCity === city.slug;

              return (
                <SwiperSlide
                  key={city.slug || city.id}
                  className="!w-fit select-none"
                >
                  <button
                    onClick={() => setSelectedCity(city.slug)}
                    className={`flex h-9 items-center gap-2 rounded-[11px] px-4 text-sm font-semibold transition-colors duration-200 ${
                      isActive
                        ? 'bg-zinc-900 text-white shadow-sm'
                        : 'bg-zinc-200/50 text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900'
                    }`}
                  >
                    <span>{city.name}</span>
                    {city.hotels_count !== undefined &&
                      city.hotels_count > 0 && (
                        <span
                          className={`text-xs leading-none ${isActive ? 'text-zinc-300' : 'text-zinc-400'}`}
                        >
                          ({city.hotels_count})
                        </span>
                      )}
                  </button>
                </SwiperSlide>
              );
            })}
          </Swiper>
        </div>
      )}

      {isLoading ? (
        <div className="-ml-5 flex gap-5 overflow-hidden xl:ml-0">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton
              key={index}
              className="h-[23rem] w-72 shrink-0 rounded-2xl xl:flex-1"
            />
          ))}
        </div>
      ) : (
        <div className="-ml-5 xl:ml-0">
          <Swiper
            key={`suggested-${finalHotels.length}-${activeCity?.slug || selectedCity || 'all'}`}
            className="w-full"
            spaceBetween={20}
            watchOverflow
            observer
            observeParents
            breakpoints={{
              0: {
                slidesPerView: 'auto',
                slidesOffsetAfter: finalHotels.length > 1 ? 20 : 0,
              },
              1280: {
                slidesPerView: 4,
                slidesOffsetAfter: 0,
              },
            }}
            speed={600}
            autoplay={
              finalHotels.length > 4
                ? {
                    delay: 8000,
                    pauseOnMouseEnter: true,
                  }
                : false
            }
            modules={[Navigation, Autoplay]}
            onSwiper={(swiper) => (swiperRef.current = swiper)}
          >
            {finalHotels.map((hotel, index) => (
              <SwiperSlide
                key={`${hotel.hotel_slug || hotel.id || index}`}
                className="!flex !h-auto max-w-72 flex-col select-none xl:max-w-full"
              >
                <HotelCardTypeA
                  info={hotel}
                  priority={index < 2}
                  className="w-full flex-1"
                />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      )}
    </section>
  );
}
