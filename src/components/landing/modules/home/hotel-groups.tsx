'use client';

import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/utils/utils';

import { TopBarConfig } from '../../shared';
import { useQuery } from '@tanstack/react-query';
import { useShowMore } from '@/hooks/use-show-more';
import { Skeleton } from '@/components/ui/skeleton';

import { generalInstance, isEmptyOrInvalid } from '@/utils/services';

type Data = {
  hotel_slug: string;
  city_slug?: string | null;
  image_logo_hotel: string;
};

type ApiResponse = {
  data: Data[];
};

// -------------------------------------

export function HotelGroups() {
  const { data, status } = useQuery<ApiResponse>({
    queryKey: ['best-hotels'],
    queryFn: () => generalInstance('/hotel/hotels/'),
  });

  const { visibleItems, hasMore, showMore } = useShowMore(data?.data || [], {
    initialCount: 18,
    step: 100,
  });

  if (isEmptyOrInvalid({ data, status })) return null;

  return (
    <section>
      <TopBarConfig
        className="lg:mb-6"
        subtitle="همکاری مستقیم با معتبرترین هتل‌های زنجیره‌ای و مجموعه‌های اقامتی کشور"
        title={{
          type: 'single',
          text: 'برترین هتل‌ها و گروه‌های هتلداری ایران',
        }}
      />

      <div
        className={cn(
          'relative -mx-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:mx-0 xl:grid-cols-6 xl:rounded-[2rem]',
          status === 'pending' ? 'gap-4 p-4 xl:p-0' : 'bg-white',
          hasMore ? 'mb-8' : '',
        )}
      >
        {status === 'pending'
          ? Array.from({ length: 18 })
              .fill(null)
              .map((_, i) => (
                <Skeleton key={i} className="aspect-square rounded-3xl" />
              ))
          : visibleItems?.map((hotel, index) => {
              const citySlug = hotel?.city_slug || 'tehran';
              const hotelSlug =
                typeof hotel?.hotel_slug === 'string'
                  ? hotel.hotel_slug.trim()
                  : '';
              const hotelHref = hotelSlug
                ? `/hotel/${encodeURIComponent(citySlug)}/${encodeURIComponent(hotelSlug)}`
                : '/hotel';
              const logoAlt = hotelSlug
                ? `لوگوی رزرو هتل ${hotelSlug.replace(/-/g, ' ')}`
                : 'لوگوی رزرو هتل در سفرنامه ۲۴ ';

              return (
                <Link
                  className="p-10 sm:p-12"
                  key={hotelSlug || index}
                  href={hotelHref}
                >
                  <div className="relative aspect-square">
                    {hotel?.image_logo_hotel && (
                      <Image
                        fill
                        loading="lazy"
                        quality={75}
                        sizes="(max-width: 640px) 110px, 140px"
                        alt={logoAlt}
                        src={
                          hotel.image_logo_hotel.startsWith('http://')
                            ? hotel.image_logo_hotel.replace('http://', 'https://')
                            : hotel.image_logo_hotel
                        }
                        referrerPolicy="no-referrer"
                        className="full-size object-contain"
                      />
                    )}
                  </div>
                </Link>
              );
            })}

        {hasMore && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-2/3 bg-gradient-to-t from-[--clr-main-light]" />
        )}

        {hasMore && (
          <div className="flex-center absolute inset-x-0 -bottom-8 z-20">
            <button
              className="rounded-xl bg-zinc-200/50 px-4 py-2.5 text-sm font-semibold text-zinc-600"
              onClick={showMore}
            >
              مشاهده بیشتر
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
