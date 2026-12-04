'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowUpDown, LayoutGrid, LayoutList } from 'lucide-react';
import { Pagination } from './Pagination';
import { SuggestedHotel, TopBarConfig } from '../../shared';

import { Skeleton } from '@/components/ui/skeleton';
import { Hotel } from '@/types/landing/hotels';
import { HotelSortOption } from './helpers/hotel-list';

import HotelNotFound from './molecules/hotel-not-found';
import { DHotelCard, MHotelCard } from './molecules/hotel-card';

type HotelViewMode = 'list' | 'grid';

const SORT_OPTIONS: { value: HotelSortOption; label: string }[] = [
  { value: 'popular', label: 'محبوب‌ترین' },
  { value: 'cheapest', label: 'ارزان‌ترین' },
  { value: 'expensive', label: 'گران‌ترین' },
  { value: 'rating', label: 'بیشترین امتیاز' },
];

type Props = {
  city?: string;
  data?: Hotel[];
  totalPages?: number;
  sort?: HotelSortOption;
  onSortChange?: (nextSort: HotelSortOption) => void;
  status: 'error' | 'success' | 'pending';
  isFetching?: boolean;
  onRetry?: () => void;
};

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

function LastMinuteBadge({ hotel }: { hotel: Hotel }) {
  if (!hasLastMinuteDiscount(hotel)) return null;

  return (
    <span className="pointer-events-none absolute right-5 top-5 z-10 inline-flex animate-pulse items-center gap-1.5 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-md shadow-rose-600/40">
      <span className="relative flex size-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-80" />
        <span className="relative inline-flex size-2 rounded-full bg-white" />
      </span>
      <span>لحظه آخری</span>
    </span>
  );
}

// ------------------------------

export function HotelListContent(props: Props) {
  const {
    data,
    status,
    city,
    totalPages,
    sort = 'popular',
    onSortChange,
    isFetching = false,
    onRetry,
  } = props;

  // پیش‌فرض نمایش لیستی (کارت دراز/افقی) و امکان سوییچ به نمایش کارتی کنار هم در دسکتاپ
  const [viewMode, setViewMode] = useState<HotelViewMode>('list');
  const searchParams = useSearchParams();

  const startDate = searchParams.get('start-date');
  const endDate = searchParams.get('end-date');
  const passengers = searchParams.get('passengers');

  const detailParams = new URLSearchParams();
  if (startDate) detailParams.set('start-date', startDate);
  if (endDate) detailParams.set('end-date', endDate);
  if (passengers) detailParams.set('passengers', passengers);
  const detailQueryString = detailParams.toString();

  // ۱. تفکیک لود اولیه از آپدیت‌های پس‌زمینه فیلترها
  // اسکلتون فقط زمانی نشان داده می‌شود که هیچ دیتایی روی صفحه نباشد
  const isInitialLoading = status === 'pending' && (!data || data.length === 0);
  const isUpdating = isFetching && !!data && data.length > 0;

  if (status === 'error' && (!data || data.length === 0)) {
    return (
      <div>
        <TopBarConfig
          className="mb-3"
          title={{
            type: 'single',
            text: `هتل‌های ${city ? `شهر ${city}` : 'شهرهای مختلف ایران'}`,
          }}
        />

        <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-12 text-center shadow-sm">
          <p className="text-base font-bold text-zinc-800">
            دریافت لیست هتل‌ها با تاخیر مواجه شد
          </p>
          <p className="mt-2 text-sm text-zinc-500">
            لطفاً برای بارگذاری مجدد هتل‌ها دکمه زیر را بزنید.
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 rounded-xl bg-cs-dark-blue px-6 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
            >
              تلاش مجدد
            </button>
          )}
        </div>
      </div>
    );
  }

  // ۲. نمایش حالت خالی بودن (تنها در صورتی که دیتایی نباشد و در حال لود هم نباشد)
  if (!isInitialLoading && (!data || data.length === 0)) {
    return (
      <div>
        <TopBarConfig
          className="mb-3"
          title={{
            type: 'single',
            text: `هتل‌های ${city ? `شهر ${city}` : 'شهرهای مختلف ایران'}`,
          }}
        />

        <HotelNotFound />
      </div>
    );
  }

  return (
    <div className="relative">
      <TopBarConfig
        className="mb-3"
        title={{
          type: 'single',
          text: `هتل‌های ${city ? `شهر ${city}` : 'شهرهای مختلف ایران'}`,
        }}
      />

      {/* نوار مرتب‌سازی و تغییر حالت نمایش کارت‌ها */}
      <div
        role="group"
        aria-label="مرتب‌سازی و نحوه نمایش هتل‌ها"
        className={`${
          onSortChange ? 'flex' : 'hidden xl:flex'
        } mb-6 flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-light`}
      >
        {onSortChange && (
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-zinc-600">
              <ArrowUpDown className="size-4 shrink-0 text-zinc-500" />
              <span className="whitespace-nowrap">مرتب‌سازی بر اساس:</span>
            </div>

            <div className="flex flex-1 items-center gap-2 overflow-x-auto scrollbar-none sm:flex-initial">
              {SORT_OPTIONS.map((option) => {
                const isActive = sort === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onSortChange(option.value)}
                    aria-pressed={isActive}
                    className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cs-blue ${
                      isActive
                        ? 'bg-cs-dark-blue text-white'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div
          role="group"
          aria-label="حالت نمایش کارت‌ها"
          className="hidden shrink-0 items-center gap-1 rounded-xl bg-zinc-100 p-1 xl:flex"
        >
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            aria-label="نمایش لیستی افقی"
            title="نمایش لیستی"
            className={`flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cs-blue ${
              viewMode === 'list'
                ? 'bg-cs-dark-blue text-white shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <LayoutList className="size-4 shrink-0" />
            <span>لیستی</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
            aria-label="نمایش کارتی کنار هم"
            title="نمایش کارتی کنار هم"
            className={`flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cs-blue ${
              viewMode === 'grid'
                ? 'bg-cs-dark-blue text-white shadow-sm'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <LayoutGrid className="size-4 shrink-0" />
            <span>کنار هم</span>
          </button>
        </div>
      </div>

      {/* ۳. حالت موبایل و تبلت (Small-Screen) */}
      <div
        className={`grid gap-6 transition-opacity duration-200 md:grid-cols-2 xl:hidden ${
          isUpdating ? 'pointer-events-none opacity-50' : 'opacity-100'
        }`}
      >
        {isInitialLoading
          ? Array(8)
              .fill(null)
              .map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-[23.5rem] w-full rounded-xl bg-zinc-200/70"
                />
              ))
          : data?.map((hotel, index) => (
              <div
                key={hotel.slug || (hotel as any).id || index}
                className="relative h-full"
              >
                <LastMinuteBadge hotel={hotel} />
                <MHotelCard
                  {...hotel}
                  index={index} // فعال‌سازی لود با اولویت تصویر برای ۲ کارت اول
                />
              </div>
            ))}
      </div>

      {/* ۴. حالت دسکتاپ (Large-Screen) */}
      <div
        className={`hidden gap-6 transition-opacity duration-200 xl:grid ${
          viewMode === 'grid' ? 'xl:grid-cols-3' : 'xl:grid-cols-1'
        } ${isUpdating ? 'pointer-events-none opacity-50' : 'opacity-100'}`}
      >
        {isInitialLoading
          ? Array(viewMode === 'grid' ? 9 : 8)
              .fill(null)
              .map((_, i) => (
                <Skeleton
                  key={i}
                  className={
                    viewMode === 'grid'
                      ? 'h-[23.5rem] w-full rounded-xl bg-zinc-200/70'
                      : 'h-[14rem] w-full rounded-2xl bg-zinc-200/70'
                  }
                />
              ))
          : data?.map((hotel, index) => {
              const citySlug =
                (hotel.city as { slug?: string } | undefined)?.slug ||
                (hotel as any)?.city_slug ||
                'iran';
              const detailHref = `/hotel/${encodeURIComponent(citySlug)}/${hotel.slug}${
                detailQueryString ? `?${detailQueryString}` : ''
              }`;

              return (
                <div
                  key={hotel.slug || (hotel as any).id || index}
                  className="relative h-full"
                >
                  {viewMode === 'grid' ? (
                    <SuggestedHotel
                      hotel={hotel as any}
                      href={detailHref}
                      showTimer={false}
                    />
                  ) : (
                    <>
                      <LastMinuteBadge hotel={hotel} />
                      <DHotelCard
                        {...hotel}
                        index={index} // فعال‌سازی لود با اولویت تصویر برای ۲ کارت اول
                      />
                    </>
                  )}
                </div>
              );
            })}
      </div>

      {/* ۵. صفحه‌بندی */}
      <div className="mt-8">
        <Pagination pageCount={totalPages} />
      </div>
    </div>
  );
}