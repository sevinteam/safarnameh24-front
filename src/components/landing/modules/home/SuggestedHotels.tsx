'use client';

import 'swiper/css';
import 'swiper/css/pagination';

import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';
import { Navigation, Autoplay } from 'swiper/modules';

import { axiosInstance } from '@/utils/axios';
import { Skeleton } from '@/components/ui/skeleton';
import { TopBarConfig } from '../../shared';
import HotelCardTypeA from '../../shared/hotel-card/hotel-card.type-a';
import { HotelCard } from '../../shared/hotel-card/config';

type CityItem = {
  id: number;
  name: string;
  slug: string;
  hotels_count?: number;
};

export function SuggestedHotels() {
  const swiperRef = useRef<SwiperType>(null);
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [cities, setCities] = useState<CityItem[]>([]);
  const [activeCity, setActiveCity] = useState<CityItem | undefined>(undefined);
  const [hotelsList, setHotelsList] = useState<HotelCard[]>([]);

  const { data: queryData, status } = useQuery<any>({
    staleTime: 1000 * 60 * 5,
    queryKey: ['suggested-hotels-by-city', selectedCity],
    queryFn: async () => {
      try {
        const url = `/hotels/recommended-hotels/?type=special_offer&city=${encodeURIComponent(selectedCity) || 'tehran'}`;
        const res = await axiosInstance(url);
        return res.data;
      } catch (err) {
        const fallbackRes = await axiosInstance(
          '/hotel/hotels/suggested-hotels',
        );
        return fallbackRes.data;
      }
    },
    keepPreviousData: true,
  } as any);

  useEffect(() => {
    const rawData = queryData?.data ?? queryData;
    if (rawData) {
      if (Array.isArray(rawData)) {
        const list = rawData;
        const map = new Map<string, CityItem>();
        list.forEach((h: any) => {
          const cName = h.city?.name || h.city_name || 'سایر';
          const cSlug = h.city?.slug || cName;
          if (!map.has(cSlug)) {
            map.set(cSlug, {
              id: h.city?.id || Math.random(),
              name: cName,
              slug: cSlug,
              hotels_count: 0,
            });
          }
          const item = map.get(cSlug)!;
          item.hotels_count = (item.hotels_count || 0) + 1;
        });
        const cArr = Array.from(map.values()).slice(0, 10);
        setCities(cArr);
        const aCity = cArr.find((c) => c.slug === selectedCity) || cArr[0];
        setActiveCity(aCity);
        if (selectedCity && aCity) {
          setHotelsList(
            list.filter(
              (h: any) =>
                (h.city?.slug || h.city?.name) === aCity?.slug ||
                h.city?.name === aCity?.name,
            ),
          );
        } else {
          setHotelsList(list);
        }
      } else if (typeof rawData === 'object' && rawData !== null) {
        if (rawData.cities && Array.isArray(rawData.cities)) {
          setCities(rawData.cities);
        }
        if (rawData.active_city) {
          setActiveCity(rawData.active_city);
        }
        if (rawData.hotels && Array.isArray(rawData.hotels)) {
          setHotelsList(rawData.hotels);
        }
      }
    }
  }, [queryData, selectedCity]);

  if (status === 'success' && hotelsList.length === 0 && cities.length === 0)
    return null;

  return (
    <section>
      <TopBarConfig
        arraylength={hotelsList.length}
        className="mb-2 lg:mb-5"
        title={{ type: 'single', text: 'هتل های پیشنهادی' }}
        subtitle="بهترین اقامتگاه‌های هر شهر بر اساس امتیاز و نظرات مسافران"
        // viewAllHref="/hotel?suggested-hotels=show"
        // prevClickFunc={() => swiperRef.current?.slidePrev()}
        // nextClickFunc={() => swiperRef.current?.slideNext()}
      />

      {/* City Tabs */}
      <div className="-mx-5 mb-6 flex h-9 gap-3 overflow-hidden xl:mx-0">
        {hotelsList.length === 0 && status !== 'success'
          ? Array.from({ length: 6 }).map((_, index) => (
              <Skeleton
                key={index}
                className="w-20 shrink-0 rounded-[11px] first:mr-5 xl:first:mr-0"
              />
            ))
          : cities.length > 0 && (
              <Swiper
                className="w-full"
                spaceBetween={12}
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
                    allowTouchMove: false,
                  },
                }}
              >
                {cities.map((city) => {
                  const isActive = activeCity
                    ? activeCity.slug === city.slug ||
                      activeCity.name === city.name
                    : selectedCity === city.slug;

                  return (
                    <SwiperSlide
                      key={city.slug || city.id}
                      className="max-w-fit select-none"
                    >
                      <button
                        onClick={() => setSelectedCity(city.slug)}
                        className={`flex h-full items-center gap-2 rounded-[11px] px-4 text-sm font-semibold transition-colors duration-200 ${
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
            )}
      </div>

      <div className="-mx-5 flex gap-6 xl:mx-0">
        {hotelsList.length === 0 && status !== 'success' ? (
          Array.from({ length: 4 }).map((_, index) => (
            <Skeleton
              key={index}
              className="h-[23rem] w-72 shrink-0 rounded-2xl first:mr-5 xl:flex-1 xl:first:mr-0"
            />
          ))
        ) : (
          <Swiper
            spaceBetween={20}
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
            speed={600}
            autoplay={
              hotelsList.length && hotelsList.length > 4
                ? {
                    delay: 8000,
                    pauseOnMouseEnter: true,
                  }
                : false
            }
            modules={[Navigation, Autoplay]}
            onSwiper={(swiper) => (swiperRef.current = swiper)}
          >
            {hotelsList.map((hotel, index) => (
              <SwiperSlide
                key={index}
                className="max-w-72 select-none xl:max-w-full"
              >
                <HotelCardTypeA info={hotel} />
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </div>
    </section>
  );
}
