'use client';

import Link from 'next/link';
import Image from 'next/image';
import moment from 'jalali-moment';
import { usePathname } from 'next/navigation';

import { Hotel } from '@/types';
import { numberSeparation } from '@/utils';
import DiscountPercentage from './DiscountPercentage';
import { DynamicSuggestedHotelTimer } from './SuggestedHotelTimer';
import { Sparkles } from 'lucide-react';
import { useState } from 'react';

type Props = {
  hotel: Hotel & {
    price_info?: {
      total_price?: number;
      original_total_price?: number;
      discount_value?: number;
      discount_date?: string;
      discount_type?: string;
    };
  };
  href?: string;
  showTimer?: boolean;
  showDiscount?: boolean;
  bestType?: 'suggested' | 'amazing';
};

// -----------------------------------------------

export function SuggestedHotel(props: Props) {
  const {
    hotel,
    href,
    bestType,
    showTimer = true,
    showDiscount = true,
  } = props;

  const {
    city,
    name,
    slug,
    stars,
    rating,
    main_image,
    average_score,
  } = hotel;

  const citySlug =
    (city as { slug?: string } | undefined)?.slug ||
    (hotel as any)?.city_slug ||
    'iran';

  const provinceName =
    typeof city?.province === 'object' && city?.province !== null
      ? (city.province as any)?.name
      : city?.province || '';

  // تشخیص اینکه آیا هتل برای سطح فعلی کاربر تخفیف لحظه آخری دارد یا خیر
  const h = hotel as any;
  const isLastMinute =
    typeof h?.price_info?.is_last_minute === 'boolean'
      ? h.price_info.is_last_minute
      : typeof h?.is_last_minute === 'boolean'
        ? h.is_last_minute
        : typeof h?.has_last_minute === 'boolean'
          ? h.has_last_minute
          : false;

  // درصد تخفیف
  const effectiveDiscountPercentage =
    hotel.price_info?.discount_value ??
    (hotel as any).discount_percentage ??
    0;

  // قیمت نهایی بعد از تخفیف (پشتیبانی از هر دو ساختار suggested و best-filter)
  const finalPrice =
    hotel.price_info?.total_price ??
    (hotel as any).total_price ??
    (hotel as any).min_price ??
    (effectiveDiscountPercentage > 0
      ? (hotel as any).price_after_discount
      : undefined) ??
    (hotel as any).price ??
    0;

  // تاریخ انقضای تخفیف برای تایمر
  const effectiveDiscountExpiry =
    hotel.price_info?.discount_date ??
    (hotel as any).discount_expiry;

  const [isClicked, setClicked] = useState(false);

  const pathname = usePathname();
  const formattedDeadline =
    effectiveDiscountExpiry &&
    moment.from(effectiveDiscountExpiry, 'fa', 'jYYYY/jMM/jDD').format('YYYY-MM-DD');

  const detailHref = href || `/hotel/${encodeURIComponent(citySlug)}/${slug}`;

  return (
    <div className="flex h-full flex-col rounded-xl bg-white p-2 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.02)] transition-shadow duration-200 hover:shadow-md">
      {/* Image | Discount-Percentage | Timer */}
      <div className="relative h-44 shrink-0 overflow-hidden rounded-cs-10 bg-zinc-100">
        {main_image ? (
          <Image
            alt={`هتل ${name}`}
            width={300}
            height={300}
            src={main_image}
            referrerPolicy="no-referrer"
            className="full-size object-cover transition-transform duration-500 hover:scale-105"
          />
        ) : (
          <div className="full-size flex-center bg-zinc-100 text-xs text-zinc-400">
            تصویر موجود نیست
          </div>
        )}

        {pathname === '/hotel' &&
          (bestType === 'suggested' || bestType === 'amazing') && (
            <div
              className={`absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-cs75 font-bold text-white shadow-md ring-1 ring-white/25 backdrop-blur-md ${
                bestType === 'suggested'
                  ? 'bg-gradient-to-l from-cs-blue to-indigo-600 shadow-cs-blue/30'
                  : 'bg-gradient-to-l from-cs-red to-rose-600 shadow-rose-600/30'
              }`}
            >
              <Sparkles className="size-3.5 shrink-0 fill-white/25" />
              <span className="leading-none">
                {bestType === 'suggested' ? 'پیشنهادی' : 'شگفت انگیز'}
              </span>
            </div>
          )}

        {/* 
            اگر تخفیف لحظه آخری باشد (isLastMinute)، درصد تخفیف مخفی می‌شود
            و درصد فقط برای تخفیف‌های درصدی معمولی یا تایمردار نمایش داده می‌شود 
        */}
        {showDiscount && !isLastMinute && effectiveDiscountPercentage > 0 && (
          <DiscountPercentage discountPercentage={effectiveDiscountPercentage} />
        )}

        {/* تایمر تخفیف (در صورت وجود تاریخ انقضا و اگر نیاز باشد) */}
        {showTimer && formattedDeadline && !isLastMinute && (
          <DynamicSuggestedHotelTimer timer={formattedDeadline} />
        )}

        {/* نشان لحظه آخری مدرن و جذاب */}
        {isLastMinute && (
          <div className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-600 to-red-600 px-3 py-1 text-xs font-black text-white shadow-lg shadow-rose-600/35 backdrop-blur-md">
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-80" />
              <span className="relative inline-flex size-2 rounded-full bg-white" />
            </span>
            <span>لحظه آخری</span>
          </div>
        )}
      </div>

      {/* Hotel-Information */}
      <div className="mt-2.5 flex flex-1 flex-col gap-2 p-1.5 pb-1 text-cs08 font-bold text-zinc-800">
        {/* Hotel-Name */}
        <h3 className="mb-1 flex items-center gap-1 text-cs09 font-extrabold">
          <span>هتل</span>
          <span className="truncate">{name}</span>
        </h3>

        {/* Province | City | Stars */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            {provinceName && (
              <>
                <span>استان</span>
                <span>{provinceName}</span>
                <span>,</span>
              </>
            )}
            <span>{city?.name}</span>
          </div>

          {Number(stars) > 0 && (
            <>
              <div className="h-3 w-[2px] rounded bg-zinc-500"></div>

              <div className="flex items-center gap-1">
                <span>{stars}</span>
                <span>ستاره</span>
              </div>
            </>
          )}
        </div>

        {/* Hotel-Rating */}
        <div className="flex-between items-center">
          <span>امتیاز هتل :</span>

          <div className="flex items-center gap-1 font-bold">
            {average_score > 1 ? average_score : rating || 0}
            <span>امتیاز</span>
          </div>
        </div>

        {/* Hotel-Price */}
        <div className="flex-between mt-auto items-center pt-1">
          <span>شروع قیمت اتاق :</span>

          <div className="flex items-center gap-1 font-bold">
            <span>{finalPrice ? numberSeparation(finalPrice) : 0}</span>
            <span>تومان</span>
          </div>
        </div>

        {/* Hotel-Reservation */}
        <Link
          href={detailHref}
          prefetch={false}
          onClick={() => setClicked(true)}
          className="flex-center mt-2 h-10 rounded-[11px] bg-cs-dark-blue text-zinc-100 transition-colors duration-200 ease-in-out hover:bg-cs-dark-blue/90 hover:text-zinc-100"
        >
          {isClicked ? (
            <div className="loader-dots" />
          ) : (
            <span>مشاهده هتل</span>
          )}
        </Link>
      </div>
    </div>
  );
}