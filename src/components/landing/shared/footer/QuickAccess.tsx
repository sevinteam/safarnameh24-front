'use client';

import {
  Accordion,
  AccordionItem,
  AccordionContent,
  AccordionTrigger,
} from '@/components/ui/accordion';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import { generalInstance, isEmptyOrInvalid } from '@/utils/services';

type Data = {
  title: string;
  order: number;
  page: {
    path: string;
  };
};

type ApiResponse = {
  data: Data[];
};

// --------------------------------

const FALLBACK_QUICK_ACCESS: Data[] = [
  { title: 'رزرو هتل تهران', order: 1, page: { path: '/hotel/tehran' } },
  { title: 'رزرو هتل مشهد', order: 2, page: { path: '/hotel/mashhad' } },
  { title: 'لیست هتل‌ها', order: 3, page: { path: '/hotel' } },
  { title: 'قوانین و مقررات', order: 4, page: { path: '/rules' } },
  { title: 'تماس با ما', order: 5, page: { path: '/contact-us' } },
];

export default function QuickAccess() {
  const { data, status } = useQuery<ApiResponse>({
    queryKey: ['quick-access'],
    queryFn: () => generalInstance('/config/quick-access'),
  });

  const items = isEmptyOrInvalid({ data, status })
    ? FALLBACK_QUICK_ACCESS
    : [...(data?.data ?? [])].sort((a, b) => a.order - b.order);

  return (
    <>
      {/* Small-Device */}
      <div className="w-full xl:hidden">
        {status === 'pending' ? (
          <Skeleton className="h-12 my-2" />
        ) : (
          <Accordion type="single" collapsible>
            <AccordionItem value="quick-access">
              <AccordionTrigger className="bg-zinc-100 w-full h-12 px-4 my-2 text-zinc-800 font-semibold rounded-cs-10">
                دسترسی سریع
              </AccordionTrigger>

              <AccordionContent className="grid grid-cols-2 gap-2">
                {items.map((item, index) => (
                  <Link
                    key={index}
                    href={item.page.path}
                    className="bg-zinc-100 h-10 text-zinc-800 text-cs07 font-bold px-4 flex-center rounded-cs-10 transition-colors ease-in-out hover:bg-cs-red hover:text-zinc-100"
                  >
                    {item.title}
                  </Link>
                ))}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        )}
      </div>

      {/* Large-Device */}
      <div className="w-full min-h-12 px-6 py-3 hidden items-center justify-between gap-4 overflow-hidden xl:flex">
        <h4 className="text-zinc-800 text-cs85 font-bold shrink-0">
          دسترسی سریع :
        </h4>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-2.5 overflow-hidden">
          {status === 'pending' ? (
            <div className="flex gap-4">
              {Array(4)
                .fill(null)
                .map((_, index) => (
                  <Skeleton key={index} className="w-28 h-9" />
                ))}
            </div>
          ) : (
            items.map((item, index) => (
              <Link
                key={index}
                href={item.page.path}
                className="bg-zinc-100 text-zinc-800 text-cs07 font-bold px-3.5 py-2 whitespace-nowrap flex-center rounded-cs-10 transition-colors ease-in-out duration-200 hover:bg-cs-red hover:text-zinc-100 xl:text-cs75"
              >
                {item.title}
              </Link>
            ))
          )}
        </div>
      </div>
    </>
  );
}
