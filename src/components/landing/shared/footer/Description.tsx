'use client';

import { Footer } from './Footer';
import { useQuery } from '@tanstack/react-query';
import { generalInstance } from '@/utils/services';
import { Skeleton } from '@/components/ui/skeleton';

type ApiResponse = {
  data: Footer;
};

// --------------------------------------

export default function Description() {
  const { data, status } = useQuery<ApiResponse>({
    queryKey: ['main-configs'],
    queryFn: () => generalInstance('/config/main'),
  });

  const title = data?.data?.footer_title || 'زروان تریپ  | zarvantrip';
  const desc =
    data?.data?.footer_description ||
    'زروان تریپ ، سامانه رزرو آنلاین هتل در ایران است. هتل‌ها و اقامتگاه‌های شهرهای مختلف را بررسی کنید، امکانات و قیمت‌ها را مقایسه کنید و متناسب با نیازتان با پشتیبانی ۲۴ ساعته رزرو انجام دهید.';

  return (
    <div className="flex w-full flex-col items-center">
      {status === 'pending' ? (
        <Skeleton className="h-5 w-1/2" />
      ) : (
        <span className="font-inter text-cs09 font-bold capitalize text-zinc-700">
          {title}
        </span>
      )}

      <div className="mb-1 mt-3 h-[2px] w-5/6 rounded-full bg-cs-red lg:bg-zinc-300"></div>

      {status === 'pending' ? (
        <div className="mt-3 grid h-20 w-full gap-2">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      ) : (
        <p className="mt-3 text-justify text-cs75/5 font-semibold text-zinc-600 lg:line-clamp-6">
          {desc}
        </p>
      )}
    </div>
  );
}
