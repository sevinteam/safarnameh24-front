'use client';

import {
  useHotelQuery,
  useDatePickerContext,
  usePassengersContext,
  useHotelOrCityContext,
} from '@/context';

import {
  getDates,
  dateInfo,
  ApiResponse,
  HotelSortOption,
  parseAsHotelSort,
  parseAsShowToggle,
} from './helpers/hotel-list';
import {
  fetchMaxDiscountRoomForHotel,
  MaxDiscountRoom,
} from './helpers/max-discount-room';

import { DateObject } from 'react-multi-date-picker';
import { HotelListContent } from './HotelListContent';
import { axiosInstance } from '@/utils/axios';
import { useInfiniteQuery, useQueries } from '@tanstack/react-query';
import { useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQueryState, parseAsArrayOf, parseAsInteger } from 'nuqs';

export function HotelList() {
  const { handleSetQueryState } = useHotelQuery();
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const searchParams = useSearchParams();

  // فیلترها از URL (بدون page چون اسکرول بی‌نهایت است)
  const [star] = useQueryState('star', parseAsArrayOf(parseAsInteger));
  const [amazingHotels] = useQueryState('amazing-hotels', parseAsShowToggle);
  const [lastMinute] = useQueryState('last-minute', parseAsShowToggle);
  const [minPrice] = useQueryState('min-price', parseAsInteger.withDefault(0));
  const [maxPrice] = useQueryState('max-price', parseAsInteger.withDefault(0));
  const [residenceType] = useQueryState('residence-type', parseAsArrayOf(parseAsInteger));
  const [hotelFacilities] = useQueryState('hotel-facilities', parseAsArrayOf(parseAsInteger));
  const [roomFacilities] = useQueryState('room-facilities', parseAsArrayOf(parseAsInteger));
  const [sort, setSort] = useQueryState('sort', parseAsHotelSort);

  // کانتکست‌ها
  const { confirmedValue: dates } = useDatePickerContext();
  const { confirmedValue: hotelOrCity } = useHotelOrCityContext();
  const { rooms, confirmedPassengers: passengers } = usePassengersContext();

  // استخراج مقادیر Primitive برای جلوگیری از تغییر رفرنس آبجکت‌ها
  const { startDate = '', endDate = '' } = getDates(dates) || {};
  const city = hotelOrCity?.city || searchParams.get('city') || '';
  const province = hotelOrCity?.province || searchParams.get('province') || '';
  const starString = star?.join(',') ?? '';
  const residenceTypeString = residenceType?.join(',') ?? '';
  const hotelFacilitiesString = hotelFacilities?.join(',') ?? '';
  const roomFacilitiesString = roomFacilities?.join(',') ?? '';

  const effectiveStartDate = useMemo(
    () =>
      startDate && startDate !== 'undefined'
        ? startDate
        : new DateObject(dateInfo).format('YYYY-MM-DD'),
    [startDate],
  );

  const effectiveEndDate = useMemo(
    () =>
      endDate && endDate !== 'undefined'
        ? endDate
        : new DateObject(dateInfo).add(1, 'days').format('YYYY-MM-DD'),
    [endDate],
  );

  const queryPassengers = useMemo(() => {
    if (!passengers?.rooms || !rooms) return '0';
    return rooms.map((item) => item.adults + item.children).toString();
  }, [passengers?.rooms, rooms]);

  // ۱. ساخت queryString فیلترها (بدون شماره صفحه)
  const queryStringWithoutPage = useMemo(() => {
    const params = new URLSearchParams();

    if (effectiveStartDate && effectiveStartDate !== 'undefined') {
      params.set('start-date', effectiveStartDate);
    }
    if (effectiveEndDate && effectiveEndDate !== 'undefined') {
      params.set('end-date', effectiveEndDate);
    }
    if (city) params.set('city', city);
    if (province) params.set('province', province);
    if (queryPassengers) params.set('passengers', queryPassengers);
    if (starString) params.set('star', starString);
    if (minPrice > 0 && (!maxPrice || maxPrice >= minPrice)) {
      params.set('min-price', minPrice.toString());
    }
    if (maxPrice > 0 && (!minPrice || maxPrice >= minPrice)) {
      params.set('max-price', maxPrice.toString());
    }
    if (residenceTypeString) params.set('residence-type', residenceTypeString);
    if (hotelFacilitiesString) params.set('hotel-facilities', hotelFacilitiesString);
    if (roomFacilitiesString) params.set('room-facilities', roomFacilitiesString);
    if (amazingHotels === 'show') params.set('amazing-hotels', 'show');
    if (lastMinute === 'show') params.set('last-minute', 'show');
    if (sort) params.set('sort', sort);

    return params.toString();
  }, [
    effectiveStartDate,
    effectiveEndDate,
    city,
    province,
    queryPassengers,
    starString,
    minPrice,
    maxPrice,
    residenceTypeString,
    hotelFacilitiesString,
    roomFacilitiesString,
    amazingHotels,
    lastMinute,
    sort,
  ]);

  // ۲. فراخوانی API به صورت صفحه‌بندی پشت‌صحنه (Infinite Scroll)
  const {
    data,
    status,
    isFetching,
    isPlaceholderData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery<ApiResponse>({
    queryKey: ['hotel-list', queryStringWithoutPage],
    initialPageParam: 1,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    retry: 2,
    retryDelay: (attempt) => Math.min(1000 * (attempt + 1), 3000),
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams(queryStringWithoutPage);
      params.set('page', String(pageParam));
      const res = await axiosInstance(
        `/hotel/hotels/best-filter/?${params.toString()}`,
      );
      if (
        !res?.data ||
        typeof res.data !== 'object' ||
        !Array.isArray(res.data.results)
      ) {
        throw new Error('Invalid best-filter response payload');
      }
      return res;
    },
    getNextPageParam: (lastPage, allPages) => {
      const totalPages = lastPage?.data?.total_pages ?? 0;
      const nextPage = allPages.length + 1;
      return nextPage <= totalPages ? nextPage : undefined;
    },
    placeholderData: (previousData) => previousData,
  });

  // یکپارچه‌سازی لیست همه صفحات لود شده زیر هم
  const hotels = useMemo(() => {
    if (!data?.pages || !Array.isArray(data.pages)) return undefined;
    return data.pages.flatMap((pageItem) =>
      Array.isArray(pageItem?.data?.results) ? pageItem.data.results : [],
    );
  }, [data?.pages]);

  const discountedHotelSlugs = useMemo(() => {
    if (!hotels || hotels.length === 0) return [];
    const seen = new Set<string>();
    const slugs: string[] = [];

    for (const h of hotels) {
      const raw = h as any;
      const slug = String(raw?.slug || raw?.hotel_slug || '').trim();
      const hasAnyDiscount =
        Number(raw?.discount_percentage || 0) > 0 ||
        Number(raw?.last_minute_discount_percent || 0) > 0 ||
        Boolean(
          raw?.is_last_minute ||
            raw?.is_last_minute_active ||
            raw?.has_last_minute ||
            raw?.price_info?.is_last_minute,
        );

      if (slug && hasAnyDiscount && !seen.has(slug)) {
        seen.add(slug);
        slugs.push(slug);
      }
    }

    return slugs;
  }, [hotels]);

  const maxDiscountQueries = useQueries({
    queries: discountedHotelSlugs.map((slug) => ({
      queryKey: [
        'hotel-max-discount-room',
        slug,
        effectiveStartDate,
        effectiveEndDate,
        queryPassengers,
      ],
      queryFn: () =>
        fetchMaxDiscountRoomForHotel(
          slug,
          effectiveStartDate,
          effectiveEndDate,
          queryPassengers,
        ),
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 10,
      retry: 1,
    })),
  });

  const maxDiscountSignature = maxDiscountQueries
    .map((q, i) =>
      q.data
        ? `${discountedHotelSlugs[i]}:${q.data.discountPct}:${q.data.finalPrice}:${q.data.originalPrice}:${q.data.roomName}`
        : '',
    )
    .join('|');

  const enrichedHotels = useMemo(() => {
    if (!hotels) return undefined;

    const bySlug = new Map<string, MaxDiscountRoom>();
    discountedHotelSlugs.forEach((slug, i) => {
      const bestRoom = maxDiscountQueries[i]?.data;
      if (bestRoom) {
        bySlug.set(slug, bestRoom);
      }
    });

    if (bySlug.size === 0) return hotels;

    return hotels.map((h) => {
      const raw = h as any;
      const slug = String(raw?.slug || raw?.hotel_slug || '').trim();
      const bestRoom = slug ? bySlug.get(slug) : undefined;
      if (!bestRoom) return h;

      return {
        ...h,
        price: bestRoom.originalPrice,
        price_after_discount: bestRoom.finalPrice,
        discount_percentage: bestRoom.discountPct,
        total_price: bestRoom.finalPrice,
        original_total_price: bestRoom.originalPrice,
        is_last_minute: bestRoom.isLastMinute ?? raw?.is_last_minute,
        best_discount_room_name: bestRoom.roomName,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hotels, discountedHotelSlugs, maxDiscountSignature]);

  const isPending = status === 'pending';
  const totalCount = enrichedHotels?.length ?? null;

  // ۳. آپدیت کانتکست
  useEffect(() => {
    handleSetQueryState(isPending, totalCount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPending, totalCount]);

  // ۴. تشخیص رسیدن کاربر به پایین لیست و لود خودکار صفحه بعد
  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          hasNextPage &&
          !isFetchingNextPage &&
          !isPlaceholderData
        ) {
          fetchNextPage();
        }
      },
      { rootMargin: '200px' },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, isPlaceholderData, fetchNextPage]);

  return (
    <>
      <HotelListContent
        status={status}
        city={city}
        sort={sort}
        onSortChange={(nextSort: HotelSortOption) => {
          setSort(nextSort);
        }}
        // هنگام لود صفحه بعدی لیست قبلی پرش نداشته باشد
        isFetching={isFetching && !isFetchingNextPage}
        data={enrichedHotels}
        // صفر گذاشته شد تا دکمه‌های شماره‌صفحه داخل HotelListContent مخفی شوند
        totalPages={0}
        onRetry={() => {
          refetch();
        }}
      />

      {hasNextPage && (
        <div
          ref={loadMoreRef}
          className="flex items-center justify-center gap-2 py-6 text-sm font-medium text-neutral-600"
        >
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" />
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-300" />
          </span>
          <span>
            {isFetchingNextPage ? 'نمایش هتل‌های بیشتر...' : 'ادامه فهرست هتل‌ها'}
          </span>
        </div>
      )}
    </>
  );
}