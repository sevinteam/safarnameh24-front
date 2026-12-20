'use client';

import 'swiper/css';
import { TopBarConfig } from '../../shared';
import { Swiper, SwiperSlide } from 'swiper/react';

import { useQuery } from '@tanstack/react-query';

import { Skeleton } from '@/components/ui/skeleton';
import { generalInstance } from '@/utils/services';

type Data = {
  title: string;
};

type ApiResponse = {
  data: Data[];
};

type Props = {
  hotelSlug: string;
};

const DEFAULT_TAGS: Data[] = [
  { title: 'هتل شهر تهران' },
  { title: 'هتل ۵ ستاره' },
  { title: 'پارسیان آزادی تهران' },
  { title: 'مکان توریستی' },
  { title: 'هتل های لوکس تهران' },
  { title: 'هتل های قیمت مناسب تهران' },
  { title: 'اقامتگاه ویژه' },
];

export function Tags(props: Props) {
  const { hotelSlug } = props;

  const { data, status } = useQuery<ApiResponse>({
    queryKey: ['hotel-tags', hotelSlug],
    queryFn: () => generalInstance(`/hotel/hotels/${hotelSlug}/tags`),
  });

  const tagsList =
    data?.data && Array.isArray(data.data) && data.data.length > 0
      ? data.data
      : DEFAULT_TAGS;

  return (
    <div className="-ml-5 lg:ml-0">
      <TopBarConfig
        className="lg:mb-4"
        title={{ type: 'single', text: 'برچسب های هتل' }}
      />

      {status === 'pending' ? (
        <>
          <Skeleton className="h-10 lg:hidden" />

          <div className="h-10 hidden grid-cols-6 gap-6 lg:grid">
            {Array(6)
              .fill(null)
              .map((_, index) => (
                <Skeleton key={index} />
              ))}
          </div>
        </>
      ) : (
        <Swiper
          spaceBetween={12}
          slidesPerView="auto"
          className="hotelTags-swiper !py-1"
        >
          {tagsList.map((tag, index) => (
            <SwiperSlide
              key={index}
              className="!w-auto select-none"
            >
              <span className="h-10 px-6 bg-zinc-100 text-zinc-800 text-xs font-bold flex-center rounded-xl transition-colors duration-200 ease-in-out hover:text-white hover:bg-[#252525] whitespace-nowrap">
                {tag.title}
              </span>
            </SwiperSlide>
          ))}
        </Swiper>
      )}
    </div>
  );
}
