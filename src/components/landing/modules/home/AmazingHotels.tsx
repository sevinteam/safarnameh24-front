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

// -----------------------------------------------
export function AmazingHotels() {
  const swiperRef = useRef<SwiperType>(null);
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [cities, setCities] = useState<CityItem[]>([]);
  const [activeCity, setActiveCity] = useState<CityItem | undefined>(undefined);
  const [hotelsList, setHotelsList] = useState<HotelCard[]>([]);

  const { data: queryData, status } = useQuery<any>({
    staleTime: 1000 * 60 * 5,
    queryKey: ['amazing-hotels-by-city', selectedCity],
    queryFn: async () => {
      try {
        const url = `/hotels/recommended-hotels/?type=flash_sale&city=${encodeURIComponent(selectedCity) || 'tehran'}`;
        const res = await axiosInstance(url);
        return res.data;
      } catch (err) {
        const fallbackRes = await axiosInstance(
          '/hotel/hotels/amazing-hotels/',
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
    <div className="-ml-5 xl:ml-0">
      <TopBarConfig
        arraylength={hotelsList.length}
        viewAllHref="/hotel?amazing-hotels=show"
        title={{ type: 'double', first: 'هتل های', second: 'شگفت انگیز' }}
        subtitle="برای دیدن هتل‌های شگفت‌انگیز هر شهر لطفا مقصد خود را انتخاب کنید"
        prevClickFunc={() => swiperRef.current?.slidePrev()}
        nextClickFunc={() => swiperRef.current?.slideNext()}
      />

      {/* City Tabs */}
      {cities.length > 0 && (
        <div className="scrollbar-none mb-6 flex gap-3 overflow-x-auto">
          {cities.map((city) => {
            const isActive = activeCity
              ? activeCity.slug === city.slug || activeCity.name === city.name
              : selectedCity === city.slug;
            return (
              <button
                key={city.slug || city.id}
                onClick={() => setSelectedCity(city.slug)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-zinc-900 text-white shadow-sm'
                    : 'bg-zinc-200/50 text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900'
                }`}
              >
                <span>{city.name}</span>
                {city.hotels_count !== undefined && city.hotels_count > 0 && (
                  <span
                    className={`text-xs leading-none ${isActive ? 'text-zinc-300' : 'text-zinc-400'}`}
                  >
                    ({city.hotels_count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {hotelsList.length === 0 && status !== 'success' ? (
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
            hotelsList.length && hotelsList.length > 4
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
          {hotelsList.slice(0, 12).map((hotel, index) => (
            <SwiperSlide
              key={index}
              className="max-w-72 select-none pb-4 xl:max-w-full"
            >
              <HotelCardTypeA info={hotel} />
            </SwiperSlide>
          ))}
        </Swiper>
      )}
    </div>
  );
}
