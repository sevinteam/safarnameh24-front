import Link from 'next/link';
import Image from 'next/image';

import { MapPin, Percent, Star } from 'lucide-react';

import { hotelAmenities } from './/config';

import { getRatingTier } from './get-ranking-tier';
import { formatNumber } from './format-number';
import { HotelCard as HotelCardProps } from './config';
import { cn } from '@/utils/utils';

type Props = {
  className?: string;
  showTags?: boolean;
  info: HotelCardProps;
  showAmenities?: boolean;
  showStarsLabel?: boolean;
  showLastMinuteBadge?: boolean;
  priority?: boolean;
};

// ------------------------------

export default function HotelCardTypeA(props: Props) {
  const {
    info,
    showTags,
    className,
    showAmenities,
    showStarsLabel,
    showLastMinuteBadge = true,
    priority = false,
  } = props;

  const raw = (info || {}) as any;
  const rawCity = raw.city;
  const cityName =
    typeof rawCity === 'string'
      ? rawCity
      : typeof rawCity?.name === 'string'
        ? rawCity.name
        : '';
  const citySlug =
    raw.city_slug ||
    rawCity?.slug ||
    'tehran';
  const hotelSlug = raw.hotel_slug || raw.slug || '';
  const hotelPrice = raw.price ?? raw.total_price ?? raw.price_info?.total_price ?? raw.min_price ?? 0;
  const hotelOriginalPrice =
    raw.originalPrice ??
    raw.original_total_price ??
    raw.price_info?.original_total_price ??
    hotelPrice;
  const hotelDiscount =
    raw.discountPercentage ??
    raw.discount_percentage ??
    raw.price_info?.discount_percentage ??
    0;
  const hotelImage = raw.image || raw.main_image || '';
  const stars = Number(raw.stars ?? 0);
  const rating = Number(raw.rating ?? raw.average_score ?? 4.5);
  const reviewCount = Number(
    raw.reviewCount ?? raw.comment_count ?? raw.comments_count ?? 0,
  );
  const rawAddress = raw.address || '';

  const cleanName = (raw.name || '').trim();
  const displayName = cleanName.startsWith('هتل')
    ? cleanName
    : `هتل ${cleanName}${cityName ? ` ${cityName}` : ''}`;

  const formattedInfo = {
    name: displayName,
    address: rawAddress,
    price: formatNumber(hotelPrice),
    originalPrice: formatNumber(hotelOriginalPrice),
    discountExists: Boolean(hotelDiscount && hotelDiscount > 0),
    discountPercentage: hotelDiscount,
    hotelLink: `/hotel/${encodeURIComponent(citySlug)}/${hotelSlug}`,
  };

  const nightsCount = 3;
  const { label, badgeClass } = getRatingTier(rating);
  const tags = ['هتل لوکس', 'مرکز شهر', 'کنسلی بدون جریمه'];

  const isLastMinute = Boolean(
    raw.is_last_minute ||
      raw.has_last_minute ||
      raw.is_last_minute_active ||
      raw.price_info?.is_last_minute,
  );

  return (
    <Link
      href={formattedInfo.hotelLink}
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border bg-white p-2.5',
        className,
      )}
    >
      <div className="relative h-40 overflow-hidden rounded-xl bg-zinc-100">
        {/* Image-Placeholders */}
        <div className="absolute inset-x-3 top-3 z-20 flex items-start justify-between">
          {formattedInfo.discountExists && (
            <div className="flex-center w-fit gap-1 rounded-lg bg-red-500 px-2 py-1 text-white">
              <Percent className="size-3.5 stroke-[3]" />
              <span className="text-xs font-semibold">تخفیف</span>
            </div>
          )}

          {showLastMinuteBadge && isLastMinute && (
            <div className="mr-auto inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-600 to-red-600 px-2.5 py-1 text-xs font-black text-white shadow-md">
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-80" />
                <span className="relative inline-flex size-2 rounded-full bg-white" />
              </span>
              <span>لحظه آخری</span>
            </div>
          )}
        </div>

        {/* Hotel-Image */}
        {hotelImage ? (
          <Image
            fill
            src={
              hotelImage.startsWith('http://')
                ? hotelImage.replace('http://', 'https://')
                : hotelImage
            }
            alt={formattedInfo.name}
            priority={priority}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            quality={75}
            sizes="(max-width: 640px) 288px, (max-width: 1024px) 50vw, 310px"
            className="z-10 object-cover"
          />
        ) : (
          <div className="z-10 flex h-full w-full items-center justify-center bg-zinc-100 text-xs text-zinc-400">
            تصویر موجود نیست
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-1 flex-col gap-3.5 p-1.5">
        {/* Hotel-Name */}
        <p
          title={stars > 0 ? `${formattedInfo.name} | ${stars} ستاره` : formattedInfo.name}
          className="line-clamp-1 text-cs09 font-bold lg:text-cs95"
        >
          {formattedInfo.name}
        </p>

        <div className="flex items-center gap-2 text-cs85 font-semibold">
          {/* Icon-Text / Rating / Review-Count */}
          <div
            className={cn(
              'flex items-center gap-1 rounded-md px-2 py-0.5',
              badgeClass,
            )}
          >
            <span>{label}</span>
            <span>|</span>
            <span>{rating}</span>
          </div>

          {reviewCount > 0 && (
            <span className="ml-auto text-neutral-500">{`(${formatNumber(reviewCount)} دیدگاه)`}</span>
          )}

          {/* Stars */}
          {stars > 0 && (
            <div className="mr-auto flex items-center gap-1 text-amber-500">
              <Star className="size-4 fill-current pb-0.5" />
              <span>{`${stars} ستاره`}</span>
            </div>
          )}
        </div>
        {/* <div
            className="mr-auto flex items-center gap-0.5"
            title={`${stars} ستاره`}
          >
            {Array.from({ length: stars }).map((_, i) => (
              <Star
                key={i}
                className="size-3 fill-current text-amber-500"
              />
            ))}
          </div> */}

        {/* Address */}
        <div
          title={formattedInfo.address}
          className="flex items-center gap-1 text-neutral-500"
        >
          {/* <MapPin className="size-4 shrink-0" /> */}
          <p className="line-clamp-1 text-cs08 font-semibold">
            {formattedInfo.address}
          </p>
        </div>

        {/* Amenities */}
        {showAmenities && (
          <div className="flex flex-wrap gap-3">
            {hotelAmenities.slice(0, 5).map((item, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <item.icon className="size-4 shrink-0" />
                <span className="text-xs font-medium">{item.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* Tags */}
        {showTags && (
          <div className="flex flex-wrap gap-2">
            {tags.slice(0, 3).map((item, i) => (
              <span
                key={i}
                className="bg-secondary rounded-sm px-2 py-1 text-xs font-medium"
              >
                {item}
              </span>
            ))}
          </div>
        )}

        {/* Price */}
        <div className="-mt-4 text-cs85 font-semibold text-neutral-600">
          <div className="flex h-11 items-center gap-2.5">
            <div className="flex-1 border-t border-dashed" />

            {formattedInfo.discountExists && (
              <div className="flex items-center gap-2.5">
                <span className="text-neutral-600 line-through">
                  {formattedInfo.originalPrice}
                </span>

                <span className="rounded-md bg-red-500 px-2 py-0.5 text-xs text-white">
                  %{formattedInfo.discountPercentage}
                </span>
              </div>
            )}
          </div>

          <div className="flex-between items-center">
            <span>شروع قیمت :</span>

            <div className="flex items-center gap-1">
              <span className="text-cs95 font-bold text-black">
                {formattedInfo.price}
              </span>

              <span className="text-black">تومان</span>
              <span>/ 1 شب</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
