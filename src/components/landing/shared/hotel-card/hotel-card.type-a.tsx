import Link from 'next/link';
import Image from 'next/image';

import { MapPin, Percent, Star } from 'lucide-react';

import { hotelAmenities } from './/config';

import { getRatingTier } from './get-ranking-tier';
import { formatNumber } from './format-number';
import { HotelCard as HotelCardProps } from './config';
import hotel_image from '@/assets/images/hero-section.svg';
import { cn } from '@/utils/utils';

type Props = {
  className?: string;
  showTags?: boolean;
  info: HotelCardProps;
  showAmenities?: boolean;
  showStarsLabel?: boolean;
};

// ------------------------------

export default function HotelCardTypeA(props: Props) {
  const {
    info: {
      address,
      city,
      city_slug,
      country_slug,
      hotel_slug,
      originalPrice,
      image,
      name,
      rating,
      reviewCount,
      stars,
      discountPercentage,
      price,
    },
    showTags,
    className,
    showAmenities,
    showStarsLabel,
  } = props;

  const formattedInfo = {
    name: `هتل ${name} ${city}`,
    // address: `${city}, ${address}`,
    address: `${address}`,
    price: formatNumber(price),
    originalPrice: formatNumber(originalPrice),
    discountExists: discountPercentage && discountPercentage > 0,
    hotelLink: `/hotel/${city_slug}/${hotel_slug}`,
  };

  const nightsCount = 3;
  const { label, badgeClass } = getRatingTier(rating);
  const tags = ['هتل لوکس', 'مرکز شهر', 'کنسلی بدون جریمه'];

  return (
    <Link
      href={formattedInfo.hotelLink}
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border bg-white p-2.5',
        className,
      )}
    >
      <div className="relative h-40 overflow-hidden rounded-xl">
        {/* Image-Placeholders */}
        <div className="absolute inset-3 z-20">
          {formattedInfo.discountExists && (
            <div className="flex-center w-fit gap-1 rounded-lg bg-red-500 px-2 py-1 text-white">
              <Percent className="size-3.5 stroke-[3]" />
              <span className="text-xs font-semibold">تخفیف</span>
            </div>
          )}
        </div>

        {/* Hotel-Image */}
        <Image
          fill
          src={image}
          alt={formattedInfo.name}
          className="z-10 object-cover"
        />
      </div>

      <div className="mt-3 flex flex-1 flex-col gap-3.5 p-1.5">
        {/* Hotel-Name */}
        <p
          title={`${formattedInfo.name} | ${stars} ستاره`}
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
            <span className="ml-auto text-neutral-500">{`(${568} دیدگاه)`}</span>
          )}

          {/* Stars */}
          {stars && stars > 0 && (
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
                  %{discountPercentage}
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
