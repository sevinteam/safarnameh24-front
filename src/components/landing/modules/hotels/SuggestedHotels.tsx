'use client';

import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useQueryState, parseAsStringEnum } from 'nuqs';

import { Hotel } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { TopBarConfig } from '../../shared';
import HotelCardTypeA from '../../shared/hotel-card/hotel-card.type-a';
import { axiosInstance } from '@/utils/axios';
import {
  fetchFlashSaleHotelSlugs,
  filterSuggestedHotels,
  normalizeHotelToCard,
} from '../../shared/hotel-card/filterSuggestedHotels';

const parseAsShowToggle = parseAsStringEnum(['show', 'hide']).withDefault(
  'hide',
);

// ----------------------------

export function SuggestedHotels() {
  const [visibleCount, setVisibleCount] = useState(6);
  const queryClient = useQueryClient();

  const [state] = useQueryState('suggested-hotels', parseAsShowToggle);
  const isActive = state === 'show';

  const { data, status } = useQuery<{
    hotels: Hotel[];
    excludedSlugs: string[];
  }>({
    enabled: isActive,
    queryKey: ['suggested-hotels'],
    queryFn: async () => {
      const [res, excludedSlugs] = await Promise.all([
        axiosInstance('/hotel/hotels/suggested-hotels'),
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

  const suggestedHotels = useMemo(() => {
    return filterSuggestedHotels(
      data?.hotels || [],
      data?.excludedSlugs || [],
    ).map(normalizeHotelToCard);
  }, [data]);

  if (!isActive) return null;

  return (
    <div>
      <TopBarConfig
        className="mb-3"
        title={{ type: 'single', text: 'هتل های پیشنهادی' }}
      />

      {status !== 'pending' && !suggestedHotels.length && (
        <div className="text-zinc-500 text-cs85 font-semibold">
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
          : suggestedHotels.length > 0 &&
            suggestedHotels
              ?.slice(0, visibleCount)
              .map((hotel, index) => (
                <HotelCardTypeA key={index} info={hotel as any} />
              ))}
      </div>

      {visibleCount < suggestedHotels?.length && (
        <button
          onClick={() => setVisibleCount((prev) => prev + 6)}
          className="w-fit bg-zinc-200/80 text-cs08 font-semibold px-5 py-2 mt-6 rounded-lg"
        >
          مشاهده بیشتر
        </button>
      )}
    </div>
  );
}
