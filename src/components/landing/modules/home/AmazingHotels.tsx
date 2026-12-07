'use client';

import 'swiper/css';
import 'swiper/css/pagination';

import { useState, useRef, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';
import { Navigation, Autoplay } from 'swiper/modules';

import { DateObject } from 'react-multi-date-picker';
import persianCalendar from 'react-date-object/calendars/persian';
import persianLanguage from 'react-date-object/locales/persian_en';

import { axiosInstance } from '@/utils/axios';
import { generalInstance } from '@/utils/services';
import { Skeleton } from '@/components/ui/skeleton';
import { TopBarConfig } from '../../shared';
import HotelCardTypeA from '../../shared/hotel-card/hotel-card.type-a';
import { HotelCard, MOCK_HOTELS } from '../../shared/hotel-card/config';

type CityItem = {
  id: number;
  name: string;
  slug: string;
  hotels_count?: number;
};

const dateInfo = {
  calendar: persianCalendar,
  locale: persianLanguage,
};

async function enrichHotelsWithMaxDiscountRoom(hotels: any[]) {
  if (!Array.isArray(hotels) || hotels.length === 0) return hotels;

  const startDate = new DateObject(dateInfo).format('YYYY-MM-DD');
  const endDate = new DateObject(dateInfo).add(1, 'days').format('YYYY-MM-DD');

  const enriched = await Promise.all(
    hotels.map(async (hotel) => {
      const slug = hotel?.hotel_slug || hotel?.slug;
      if (!slug) return hotel;

      try {
        const res = await axiosInstance(
          `/hotel/hotels/${slug}/rooms?start-date=${startDate}&end-date=${endDate}&passengers=0`,
        );
        const rooms = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.data)
            ? res.data.data
            : [];

        let bestRoom: {
          discountPct: number;
          discountAmt: number;
          finalPrice: number;
          originalPrice: number;
        } | null = null;

        for (const room of rooms) {
          if (room?.can_book === false || room?.is_available === false) {
            continue;
          }
          const priceObj = room?.price;
          if (!priceObj) continue;

          const discountPct = Number(priceObj.discount_percentage || 0);
          const rawTotalPrice = Number(priceObj.total_price || 0);
          const rawDiscountedPrice = Number(priceObj.total_price_discount || 0);

          const hasDiscount =
            discountPct > 0 &&
            rawDiscountedPrice > 0 &&
            rawTotalPrice > rawDiscountedPrice;

          if (!hasDiscount) continue;

          const discountAmt = rawTotalPrice - rawDiscountedPrice;

          if (
            !bestRoom ||
            discountPct > bestRoom.discountPct ||
            (discountPct === bestRoom.discountPct &&
              discountAmt > bestRoom.discountAmt) ||
            (discountPct === bestRoom.discountPct &&
              discountAmt === bestRoom.discountAmt &&
              rawDiscountedPrice < bestRoom.finalPrice)
          ) {
            bestRoom = {
              discountPct,
              discountAmt,
              finalPrice: rawDiscountedPrice,
              originalPrice: rawTotalPrice,
            };
          }
        }

        if (!bestRoom) {
          const existingDiscount = Number(
            hotel.discountPercentage ??
              hotel.discount_percentage ??
              hotel.price_info?.discount_percentage ??
              0,
          );
          return existingDiscount > 0 ? hotel : null;
        }

        return {
          ...hotel,
          price: bestRoom.finalPrice,
          total_price: bestRoom.finalPrice,
          originalPrice: bestRoom.originalPrice,
          original_total_price: bestRoom.originalPrice,
          discountPercentage: bestRoom.discountPct,
          discount_percentage: bestRoom.discountPct,
        };
      } catch {
        const existingDiscount = Number(
          hotel.discountPercentage ??
            hotel.discount_percentage ??
            hotel.price_info?.discount_percentage ??
            0,
        );
        return existingDiscount > 0 ? hotel : null;
      }
    }),
  );

  return enriched.filter(Boolean);
}

function normalizeHotelToCard(h: any): HotelCard {
  const cityName =
    typeof h.city === 'string'
      ? h.city
      : h.city?.name || h.city_name || 'تهران';
  const citySlug =
    typeof h.city_slug === 'string'
      ? h.city_slug
      : h.city?.slug || 'tehran';
  const hotelSlug = h.hotel_slug || h.slug || '';
  const image =
    h.image ||
    h.main_image ||
    (Array.isArray(h.images) && h.images[0]?.image) ||
    '';
  const price = Number(
    h.price ??
      h.total_price ??
      h.price_info?.total_price ??
      h.min_price ??
      0,
  );
  const originalPrice = Number(
    h.originalPrice ??
      h.original_total_price ??
      h.price_info?.original_total_price ??
      price,
  );
  const discountPercentage = Number(
    h.discountPercentage ??
      h.discount_percentage ??
      h.price_info?.discount_percentage ??
      0,
  );
  const rating = Number(h.rating ?? h.average_score ?? 4.5);
  const reviewCount = Number(
    h.reviewCount ?? h.comment_count ?? h.comments_count ?? 0,
  );
  const stars = Number(h.stars ?? 5);
  const address = h.address || '';
  const country =
    typeof h.country === 'string' ? h.country : h.country?.name || 'ایران';
  const country_slug =
    typeof h.country_slug === 'string'
      ? h.country_slug
      : h.country?.slug || 'iran';
  const id = String(h.id || hotelSlug || Math.random());

  return {
    id,
    image,
    name: h.name || '',
    hotel_slug: hotelSlug,
    city: cityName,
    city_slug: citySlug,
    country,
    country_slug,
    address,
    rating,
    reviewCount,
    stars,
    price,
    originalPrice,
    discountPercentage,
  };
}

// -----------------------------------------------
export function AmazingHotels() {
  const swiperRef = useRef<SwiperType | null>(null);
  const [selectedCity, setSelectedCity] = useState<string>('');

  const { data: queryData, status } = useQuery<any>({
    staleTime: 1000 * 60 * 5,
    queryKey: ['amazing-hotels-by-city', selectedCity],
    queryFn: async () => {
      // ۱. اندپوینت جامع کارت هتل‌ها (بخش شگفت‌انگیز / flash_sale)
      try {
        const url = `/hotels/recommended-hotels/?type=flash_sale${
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
        // ادامه به اندپوینت جایگزین
      }

      // ۲. فال‌بک به اندپوینت قبلی هتل‌های شگفت‌انگیز و استخراج اتاق دارای بیشترین تخفیف
      try {
        const directRes = await axiosInstance('/hotel/hotels/amazing-hotels/');
        const data = directRes?.data?.data ?? directRes?.data;
        if (Array.isArray(data) && data.length > 0) {
          return await enrichHotelsWithMaxDiscountRoom(data);
        }
      } catch {
        // ادامه
      }

      // ۳. فال‌بک با generalInstance
      try {
        const fallbackRes = await generalInstance(
          '/hotel/hotels/amazing-hotels/',
        );
        const fbData = fallbackRes?.data?.data ?? fallbackRes?.data;
        if (Array.isArray(fbData) && fbData.length > 0) {
          return await enrichHotelsWithMaxDiscountRoom(fbData);
        }
      } catch {
        // ادامه
      }

      return [];
    },
    keepPreviousData: true,
  } as any);

  const { cities, activeCity, hotelsList } = useMemo(() => {
    const rawData = queryData?.data ?? queryData;

    if (Array.isArray(rawData) && rawData.length > 0) {
      const normalized = rawData
        .map(normalizeHotelToCard)
        .filter((h) => Number(h.discountPercentage ?? 0) > 0);
      const map = new Map<string, CityItem>();
      normalized.forEach((h) => {
        const cName = h.city || 'تهران';
        const cSlug = h.city_slug || 'tehran';
        if (!map.has(cSlug)) {
          map.set(cSlug, {
            id: map.size + 1,
            name: cName,
            slug: cSlug,
            hotels_count: 0,
          });
        }
        const item = map.get(cSlug)!;
        item.hotels_count = (item.hotels_count || 0) + 1;
      });

      const cArr = Array.from(map.values()).slice(0, 10);
      const filtered = selectedCity
        ? normalized.filter(
            (h) => h.city_slug === selectedCity || h.city === selectedCity,
          )
        : normalized;
      const aCity = cArr.find((c) => c.slug === selectedCity) || cArr[0];

      return {
        cities: cArr,
        activeCity: aCity,
        hotelsList: filtered.length > 0 ? filtered : normalized,
      };
    }

    if (rawData && typeof rawData === 'object') {
      const cArr: CityItem[] = Array.isArray(rawData.cities)
        ? rawData.cities
        : [];
      const hArr: HotelCard[] = Array.isArray(rawData.hotels)
        ? rawData.hotels
            .map(normalizeHotelToCard)
            .filter((h: HotelCard) => Number(h.discountPercentage ?? 0) > 0)
        : [];
      const aCity: CityItem | undefined =
        rawData.active_city ||
        cArr.find((c) => c.slug === selectedCity) ||
        cArr[0];

      return {
        cities: cArr,
        activeCity: aCity,
        hotelsList: hArr,
      };
    }

    return {
      cities: [] as CityItem[],
      activeCity: undefined as CityItem | undefined,
      hotelsList: [] as HotelCard[],
    };
  }, [queryData, selectedCity]);

  const finalHotels = useMemo(() => {
    if (hotelsList.length > 0) return hotelsList;
    if (status === 'error') {
      return MOCK_HOTELS.filter(
        (h) => Number(h.discountPercentage ?? 0) > 0,
      ).slice(0, 5);
    }
    return [];
  }, [hotelsList, status]);

  const isLoading = finalHotels.length === 0 && status === 'pending';

  if (status === 'success' && finalHotels.length === 0) return null;

  return (
    <section>
      <TopBarConfig
        className="mb-2 lg:mb-5"
        arraylength={finalHotels.length}
        viewAllHref="/hotel?amazing-hotels=show"
        prevClickFunc={() => swiperRef.current?.slidePrev()}
        nextClickFunc={() => swiperRef.current?.slideNext()}
        title={{ type: 'double', first: 'هتل های', second: 'شگفت انگیز' }}
        subtitle="اقامتگاه‌های منتخب با بیشترین تخفیف و تضمین بهترین نرخ رزرو"
      />

      {/* City Tabs */}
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
                ? activeCity.slug === city.slug ||
                  activeCity.name === city.name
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
            key={`amazing-${finalHotels.length}-${activeCity?.slug || selectedCity || 'all'}`}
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
                key={`${hotel.id}-${index}`}
                className="!flex !h-auto max-w-72 flex-col select-none xl:max-w-full"
              >
                <HotelCardTypeA info={hotel} className="w-full flex-1" />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      )}
    </section>
  );
}
