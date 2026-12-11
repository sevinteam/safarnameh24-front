'use client';

import { memo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import {
  ChevronLeft,
  Clock,
  Star,
} from 'lucide-react';

import { numberSeparation } from '@/utils';
import { Hotel } from '@/types/landing/hotels';
import { getRatingTier } from '@/components/landing/shared/hotel-card/get-ranking-tier';
import { cn } from '@/utils/utils';

type Props = Hotel & {
  index?: number;
};

export const DHotelCard = memo(function DHotelCard(props: Props) {
  const {
    city,
    name,
    slug,
    price,
    stars,
    rating,
    address,
    main_image,
    night_count,
    public_tags,
    average_score,
    comment_count,
    reservation_count,
    discount_percentage,
    price_after_discount,
    index = 0,
  } = props;

  const raw = props as any;
  const searchParams = useSearchParams();
  const [isClicked, setClicked] = useState(false);

  const startDate = searchParams.get('start-date');
  const endDate = searchParams.get('end-date');
  const passengers = searchParams.get('passengers');

  const queryParams = new URLSearchParams();
  if (startDate) queryParams.set('start-date', startDate);
  if (endDate) queryParams.set('end-date', endDate);
  if (passengers) queryParams.set('passengers', passengers);

  const queryString = queryParams.toString();
  const citySlug = (city as { slug?: string } | undefined)?.slug || 'iran';
  const navigationLink = `/hotel/${encodeURIComponent(citySlug)}/${slug}${queryString ? `?${queryString}` : ''}`;

  const discountPct = Number(discount_percentage || 0);
  const hasDiscount =
    discountPct > 0 &&
    Number(price_after_discount || 0) > 0 &&
    Number(price || 0) > Number(price_after_discount || 0);
  const finalPrice = hasDiscount ? price_after_discount : price;
  const savingsAmount = hasDiscount
    ? Number(price) - Number(price_after_discount)
    : 0;

  const isLastMinute = Boolean(
    raw?.price_info?.is_last_minute ??
      raw?.is_last_minute ??
      raw?.has_last_minute ??
      raw?.is_last_minute_active,
  );

  const score = Number(average_score > 1 ? average_score : rating || 0);
  const { label: ratingLabel, badgeClass: ratingBadgeClass } =
    getRatingTier(score);

  const starCount = Math.min(Math.max(Number(stars || 0), 0), 5);
  const nights = night_count || 1;
  const perNightPrice =
    nights > 1 && Number(finalPrice || 0) > 0
      ? Math.round(Number(finalPrice) / nights)
      : 0;
  const bestDiscountRoomName =
    typeof raw?.best_discount_room_name === 'string'
      ? raw.best_discount_room_name.trim()
      : '';
  const highlights = Array.isArray(public_tags)
    ? public_tags.filter((t) => Boolean(t?.title)).slice(0, 3)
    : [];

  return (
    <article className="grid grid-cols-[1fr_1px_16.75rem] overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
      {/* ستون راست: تصویر + مشخصات هتل */}
      <div className="grid grid-cols-[13rem_1fr] gap-4 p-3.5">
        <Link
          href={navigationLink}
          prefetch={false}
          aria-label={`مشاهده هتل ${name}`}
          className="relative block h-full min-h-[12.5rem] w-full overflow-hidden rounded-xl bg-zinc-100"
        >
          {main_image ? (
            <Image
              fill
              src={
                main_image.startsWith('http://')
                  ? main_image.replace('http://', 'https://')
                  : main_image
              }
              alt={`هتل ${name} در ${city?.name || ''}`}
              priority={index < 2}
              loading={index < 2 ? undefined : 'lazy'}
              quality={75}
              sizes="208px"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-zinc-100 text-xs font-medium text-zinc-400">
              تصویر موجود نیست
            </div>
          )}
        </Link>

        {/* جزئیات و متادیتای هتل */}
        <div className="flex min-w-0 flex-col justify-between py-1">
          <div className="space-y-2.5">
            {/* نام هتل */}
            <Link
              href={navigationLink}
              prefetch={false}
              className="block min-w-0"
            >
              <h3
                title={`هتل ${name}`}
                className="truncate text-base font-extrabold text-zinc-900 transition-colors duration-150 hover:text-cs-blue"
              >
                هتل {name}
              </h3>
            </Link>

            {/* امتیاز کاربران، تعداد دیدگاه و ستاره‌ها */}
            {(score > 0 || comment_count > 0 || starCount > 0) && (
              <div className="flex w-full items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  {score > 0 && (
                    <div
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-extrabold tabular-nums',
                        ratingBadgeClass,
                      )}
                    >
                      <span>{score}</span>
                      <span aria-hidden="true" className="opacity-50">
                        |
                      </span>
                      <span>{ratingLabel}</span>
                    </div>
                  )}

                  {comment_count > 0 && (
                    <span className="font-semibold text-zinc-500 tabular-nums">
                      ({numberSeparation(comment_count)} دیدگاه)
                    </span>
                  )}
                </div>

                {starCount > 0 && (
                  <div
                    aria-label={`${starCount} ستاره`}
                    className="inline-flex shrink-0 items-center gap-1.5 font-bold text-zinc-600 tabular-nums"
                  >
                    <Star className="size-3.5 fill-current text-amber-400" />
                    <span>{starCount} ستاره</span>
                  </div>
                )}
              </div>
            )}

            {/* آدرس کامل */}
            {address && (
              <p
                title={address}
                className="pt-1 text-xs font-medium leading-relaxed text-zinc-500"
              >
                {address}
              </p>
            )}

            {/* تگ‌های ویژگی هتل */}
            {highlights.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-3.5">
                {highlights.map((tag) => (
                  <span
                    key={tag.id}
                    title={tag.title}
                    className="inline-flex max-w-[15rem] items-center rounded-lg bg-cs-blue/[0.06] px-2.5 py-1 text-[11px] font-bold leading-4 text-cs-blue ring-1 ring-inset ring-cs-blue/15"
                  >
                    <span className="truncate">{tag.title}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* جداکننده ظریف عمودی */}
      <div aria-hidden="true" className="my-4 w-px bg-zinc-100" />

      {/* ستون چپ: قیمت‌گذاری و دکمه رزرو */}
      <div className="flex flex-col justify-between bg-zinc-50/70 p-5">
        {/* نمایش مبلغ، تخفیف و تفکیک نرخ */}
        <div className="flex flex-1 flex-col justify-center">
          {/* ردیف بالا: وضعیت نرخ / شروع قیمت + قیمت خط‌خورده و درصد تخفیف */}
          <div className="flex items-center justify-between gap-2 text-xs">
            {isLastMinute ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-cs-red">
                <Clock className="size-3.5 shrink-0" />
                <span>پیشنهاد لحظه آخری</span>
              </span>
            ) : (
              <span className="font-semibold text-zinc-500">
                {nights > 1 ? `شروع قیمت (${nights} شب)` : 'شروع قیمت هر شب'}
              </span>
            )}

            {hasDiscount && (
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-zinc-400 line-through tabular-nums text-xs">
                  {numberSeparation(price)}
                </span>
                <span className="rounded-md bg-cs-red px-1.5 py-0.5 text-[11px] font-extrabold text-white tabular-nums">
                  %{discountPct}
                </span>
              </div>
            )}
          </div>

          {/* مبلغ نهایی */}
          <div className="mt-2.5 flex items-baseline justify-end gap-1.5 text-zinc-900">
            <span className="text-xl font-extrabold leading-none tracking-tight tabular-nums">
              {numberSeparation(finalPrice)}
            </span>
            <span className="text-xs font-bold text-zinc-600">تومان</span>
          </div>

          {/* سود شما از خرید */}
          {hasDiscount && savingsAmount > 0 && (
            <p className="mt-1.5 text-left text-[11px] font-bold text-emerald-600 tabular-nums">
              سود شما از خرید: {numberSeparation(savingsAmount)} تومان
            </p>
          )}

          {/* میانگین هر شب یا نام بهترین اتاق */}
          <p
            title={
              hasDiscount
                ? bestDiscountRoomName
                  ? `بیشترین تخفیف: ${bestDiscountRoomName}`
                  : 'بیشترین تخفیف میان اتاق‌های موجود'
                : undefined
            }
            className="mt-1.5 truncate text-left text-[11px] font-medium text-zinc-500 tabular-nums"
          >
            {hasDiscount
              ? perNightPrice > 0
                ? bestDiscountRoomName
                  ? `هر شب ${numberSeparation(perNightPrice)} ت · ${bestDiscountRoomName}`
                  : `میانگین هر شب ${numberSeparation(perNightPrice)} تومان`
                : bestDiscountRoomName
                  ? `بیشترین تخفیف: ${bestDiscountRoomName}`
                  : 'بیشترین تخفیف میان اتاق‌های موجود'
              : perNightPrice > 0
                ? `میانگین هر شب ${numberSeparation(perNightPrice)} تومان`
                : 'کمترین نرخ بین اتاق‌های موجود'}
          </p>
        </div>

        <Link
          href={navigationLink}
          prefetch={false}
          onClick={() => setClicked(true)}
          className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-cs-dark-blue px-4 text-xs font-bold text-white shadow-sm transition-all duration-150 hover:bg-cs-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cs-blue active:scale-[0.99]"
        >
          {isClicked ? (
            <div className="loader-dots" />
          ) : (
            <>
              <span>مشاهده اتاق‌ها و رزرو</span>
              <ChevronLeft className="size-4" />
            </>
          )}
        </Link>
      </div>
    </article>
  );
});