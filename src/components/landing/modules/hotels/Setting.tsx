'use client';

import { useHotelQuery } from '@/context';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';

import { DDatePicker } from '../../shared/search/date-picker';
import NumberOfNights from '../../shared/search/NumberOfNights';
import CityOrHotel from '../../shared/search/city-hotel/CityOrHotel';

// ---------------------------

export function Setting() {
  const queryClient = useQueryClient();
  const {
    queryState: { isPending },
  } = useHotelQuery();

  const [hasMounted, setHasMounted] = useState(false);

  // === Handle Mount-Step
  useEffect(() => {
    setHasMounted(true);
  }, []);

  function handleSearch() {
    queryClient.invalidateQueries({ queryKey: ['hotel-list'] });
  }

  return (
    <div className="hidden grid-cols-[1fr_9rem] items-end gap-4 text-cs75 font-bold text-zinc-800 lg:grid">
      <div className="grid grid-cols-[1.35fr_1.35fr_0.75fr] gap-4">
        {hasMounted ? (
          <>
            <CityOrHotel
              scrollBehavior
              sideOffset={15}
              scrollPosition={0}
              triggerType="else"
            />

            <DDatePicker
              scrollBehavior
              sideOffset={15}
              scrollPosition={0}
              triggerType="else"
            />

            <NumberOfNights type="else" />
          </>
        ) : (
          <>
            {[1, 2, 3].map((_) => (
              <div key={_} className="grid gap-3">
                <Skeleton className="h-5 w-1/2 rounded-md" />
                <Skeleton className="h-12 rounded-lg" />
              </div>
            ))}
          </>
        )}
      </div>

      <button
        type="button"
        onClick={handleSearch}
        className="flex-center h-12 whitespace-nowrap shrink-0 rounded-lg bg-cs-dark-blue text-cs85 text-zinc-100 transition-colors hover:opacity-95"
      >
        {isPending ? <div className="loader-dots" /> : <span>جستجو</span>}
      </button>
    </div>
  );
}
