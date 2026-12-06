'use client';

import { useMemo } from 'react';
import {
  AccordionItem,
  AccordionContent,
  AccordionTrigger,
} from '@/components/ui/accordion';

import SwitchCase from './SwitchCase';
import { useQuery } from '@tanstack/react-query';
import { generalInstance } from '@/utils/services';

export type ResidenceItem = {
  id: number;
  title: string;
};

type ApiResponse = {
  data: ResidenceItem[];
};

const DEFAULT_RESIDENCE_TYPES: ResidenceItem[] = [
  { id: 1, title: 'هتل' },
  { id: 2, title: 'هتل آپارتمان' },
  { id: 3, title: 'هتل بوتیک' },
  { id: 4, title: 'مهمانپذیر' },
  { id: 5, title: 'هتل سنتی' },
  { id: 6, title: 'مهمانسرا' },
  { id: 7, title: 'اقامتگاه سنتی' },
];

// -------------------------------------

export function ResidenceType() {
  const { data, isLoading } = useQuery<ApiResponse | ResidenceItem[]>({
    queryKey: ['residence-type'],
    queryFn: () => generalInstance('hotel/types'),
  });

  const residenceList: ResidenceItem[] = useMemo(() => {
    if (Array.isArray((data as ApiResponse)?.data)) {
      return (data as ApiResponse).data;
    }
    if (Array.isArray(data)) {
      return data as ResidenceItem[];
    }
    if (Array.isArray((data as any)?.data?.data)) {
      return (data as any).data.data;
    }
    if (Array.isArray((data as any)?.data?.results)) {
      return (data as any).data.results;
    }
    if (isLoading) {
      return [];
    }
    return DEFAULT_RESIDENCE_TYPES;
  }, [data, isLoading]);

  return (
    <AccordionItem value="residence-type" className="px-5">
      <AccordionTrigger className="text-[0.85rem] font-bold">
        نوع اقامتگاه
      </AccordionTrigger>

      <AccordionContent className="space-y-4">
        {isLoading && residenceList.length === 0 ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-6 w-full animate-pulse rounded bg-zinc-100"
              />
            ))}
          </div>
        ) : (
          residenceList.map((residence) => (
            <SwitchCase key={residence.id} {...residence} />
          ))
        )}
      </AccordionContent>
    </AccordionItem>
  );
}

