'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useQueryState, parseAsStringEnum } from 'nuqs';

import { Hotel } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { TopBarConfig } from '../../shared';
import HotelCardTypeA from '../../shared/hotel-card/hotel-card.type-a';
import { axiosInstance } from '@/utils/axios';

const parseAsShowToggle = parseAsStringEnum(['show', 'hide']).withDefault(
  'hide',
);

type ApiResponse = { data: Hotel[] };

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

export function AmazingHotels() {
  const [visibleCount, setVisibleCount] = useState(6);

  const [state] = useQueryState('amazing-hotels', parseAsShowToggle);
  const isActive = state === 'show';

  const { data, status } = useQuery<ApiResponse>({
    enabled: isActive,
    queryKey: ['amazing-hotels'],
    queryFn: () => axiosInstance('/hotel/hotels/amazing-hotels'),
  });

  const amazingHotels = Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data)
      ? (data as Hotel[])
      : [];
  if (!isActive) return null;

  return (
    <div>
      <TopBarConfig
        className="mb-3"
        title={{ type: 'single', text: 'هتل های شگفت انگیز' }}
      />

      {status !== 'pending' && !amazingHotels.length && (
        <div className="text-cs85 font-semibold text-zinc-500">
          * هتلی برای نمایش وجود ندارد !
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {status === 'pending'
          ? Array(6)
              .fill(null)
              .map((_, index) => (
                <Skeleton key={index} className="h-[23.5rem] rounded-xl" />
              ))
          : amazingHotels.length > 0 &&
            amazingHotels?.slice(0, visibleCount).map((hotel, index) => (
              <div key={index} className="relative">
                {hasLastMinuteDiscount(hotel) && (
                  <span className="pointer-events-none absolute right-5 top-5 z-10 inline-flex animate-pulse items-center gap-1.5 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-md shadow-rose-600/40">
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-80" />
                      <span className="relative inline-flex size-2 rounded-full bg-white" />
                    </span>
                    <span>لحظه آخری</span>
                  </span>
                )}

                <HotelCardTypeA info={hotel as any} />
              </div>
            ))}
      </div>

      {visibleCount < amazingHotels?.length && (
        <button
          onClick={() => setVisibleCount((prev) => prev + 6)}
          className="mt-6 w-fit rounded-lg bg-zinc-200/80 px-5 py-2 text-cs08 font-semibold"
        >
          مشاهده بیشتر
        </button>
      )}
    </div>
  );
}