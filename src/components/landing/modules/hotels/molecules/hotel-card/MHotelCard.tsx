'use client';

import { memo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';

import Tags from './Tags';
import { numberSeparation } from '@/utils';
import { Hotel } from '@/types/landing/hotels';

type Props = Hotel & {
  index?: number;
};

// ----------------------------

export const MHotelCard = memo(function MHotelCard(props: Props) {
  const {
    city,
    name,
    slug,
    stars,
    price,
    rating,
    address,
    main_image,
    public_tags,
    night_count,
    average_score,
    discount_percentage,
    price_after_discount,
    index = 0,
  } = props;

  const searchParams = useSearchParams();

  // ۱. ساخت ایمن و استاندارد آدرس بدون تولید مقادیر "null"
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

  // ۲. استخراج ایمن نام استان
  const provinceName =
    typeof city?.province === 'object' && city?.province !== null
      ? (city.province as any)?.name
      : city?.province || '';

  return (
    <Link
      href={navigationLink}
      prefetch={false} // جلوگیری از دانلود بیهوده دیتای صفحات بعدی در اینترنت موبایل
      className="flex h-full flex-col overflow-hidden rounded-xl bg-white shadow-light transition-all duration-200 hover:shadow-md active:scale-[0.99]"
    >
      {/* === Image | Discount-Percentage === */}
      <div className="relative m-2 h-44 shrink-0 overflow-hidden rounded-cs-10 bg-zinc-100">
        {main_image ? (
            <Image
              fill
              src={
                main_image.startsWith('http://')
                  ? main_image.replace('http://', 'https://')
                  : main_image
              }
              alt={`هتل ${name} در ${city?.name || ''}`}
              priority={index < 2} // کارت‌های اول بلافاصله و با اولویت در موبایل لود شوند
              loading={index < 2 ? undefined : 'lazy'}
              quality={75}
              sizes="(max-width: 767px) calc(100vw - 40px), 50vw"
              className="object-cover"
            />
        ) : (
          <div className="full-size flex-center bg-zinc-100 text-xs text-zinc-400">
            تصویر موجود نیست
          </div>
        )}

        {discount_percentage ? (
          <div className="flex-center absolute right-3 top-3 h-9 gap-0.5 rounded-lg bg-cs-red px-2.5 pt-0.5 text-cs08 font-bold text-white shadow-sm">
            <span>%</span>
            <span>{discount_percentage}</span>
          </div>
        ) : null}
      </div>

      {/* === Hotel | Province | City | Stars | Score | Address | Tags === */}
      <div className="relative mt-4 grid gap-2 px-5 text-cs08 font-bold text-zinc-800">
        <h3 className="flex items-center gap-1 text-cs09 font-extrabold">
          <span>هتل</span>
          <span className="truncate">{name}</span>
        </h3>

        <div className="flex items-center gap-1 text-cs07/5 text-zinc-600">
          {provinceName && (
            <>
              <span>استان</span>
              <span>{provinceName}</span>
              <span>,</span>
            </>
          )}
          <span>{city?.name}</span>
          {Number(stars) > 0 && (
            <>
              <span className="mx-0.5">|</span>
              <span>{stars}</span>
              <span>ستاره</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 text-cs08">
          <span className="font-extrabold text-cs-blue">
            {average_score > 1 ? average_score : rating || 0}
          </span>
          <span className="font-medium text-zinc-500">امتیاز کاربران</span>
        </div>

        <p className="truncate text-cs07/5 font-medium text-zinc-500">{address}</p>

        {/* === Tags */}
        <Tags tags={public_tags} slicedCount={2} variant="inline" />
      </div>

      {/* === Separator & Price Footer === */}
      <div className="mt-auto">
        <div className="custom-horizontal-dashed-line my-4 h-[1px]" />

        {/* NumberOfNights | DiscountedPrice | TotalPrice */}
        <div className="flex items-end px-5 pb-4 text-cs08/5 font-bold">
          <div className="flex items-center gap-1 text-cs08 text-zinc-600">
            <span>قیمت برای</span>
            <span className="font-extrabold text-zinc-900">{night_count || 1}</span>
            <span>شب اقامت :</span>
          </div>

          <div className="mr-auto flex flex-col items-end gap-1.5">
            {discount_percentage ? (
              <div className="text-cs08 text-zinc-400 line-through">
                {numberSeparation(price)}
              </div>
            ) : null}

            <div className="flex items-center gap-1 text-cs85 font-extrabold text-zinc-900">
              <span>
                {numberSeparation(
                  discount_percentage ? price_after_discount : price,
                )}
              </span>
              <span>تومان</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
});