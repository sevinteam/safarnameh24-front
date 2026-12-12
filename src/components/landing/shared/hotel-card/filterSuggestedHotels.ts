import { axiosInstance } from '@/utils/axios';
import { HotelCard } from './config';

export function normalizeHotelToCard(h: any): HotelCard {
  const cityName =
    typeof h.city === 'string'
      ? h.city
      : h.city?.name || h.city_name || 'تهران';
  const citySlug =
    typeof h.city_slug === 'string'
      ? h.city_slug
      : h.city?.slug || 'tehran';
  const hotelSlug = h.hotel_slug || h.slug || '';
  const image =
    h.image ||
    h.main_image ||
    (Array.isArray(h.images) && h.images[0]?.image) ||
    '';
  const price = Number(
    h.price ??
      h.total_price ??
      h.price_info?.total_price ??
      h.min_price ??
      0,
  );
  const originalPrice = Number(
    h.originalPrice ??
      h.original_total_price ??
      h.price_info?.original_total_price ??
      price,
  );
  const discountPercentage = Number(
    h.discountPercentage ??
      h.discount_percentage ??
      h.price_info?.discount_percentage ??
      0,
  );
  const rating = Number(h.rating ?? h.average_score ?? 4.5);
  const reviewCount = Number(
    h.reviewCount ?? h.comment_count ?? h.comments_count ?? 0,
  );
  const stars = Number(h.stars ?? 5);
  const address = h.address || '';
  const country =
    typeof h.country === 'string' ? h.country : h.country?.name || 'ایران';
  const country_slug =
    typeof h.country_slug === 'string'
      ? h.country_slug
      : h.country?.slug || 'iran';
  const id = String(h.id || hotelSlug || Math.random());

  return {
    id,
    image,
    name: h.name || '',
    hotel_slug: hotelSlug,
    city: cityName,
    city_slug: citySlug,
    country,
    country_slug,
    address,
    rating,
    reviewCount,
    stars,
    price,
    originalPrice,
    discountPercentage,
  };
}

export async function fetchFlashSaleHotelSlugs(): Promise<string[]> {
  const slugs = new Set<string>();

  const collectSlugs = (items: any[]) => {
    for (const h of items) {
      const slug = String(h?.hotel_slug || h?.slug || '')
        .toLowerCase()
        .trim();
      const disc = Number(
        h?.discountPercentage ??
          h?.discount_percentage ??
          h?.price_info?.discount_percentage ??
          0,
      );
      const isLm = Boolean(
        h?.is_last_minute ||
          h?.has_last_minute ||
          h?.is_last_minute_active ||
          h?.price_info?.is_last_minute,
      );
      if (slug && (disc > 0 || isLm)) {
        slugs.add(slug);
      }
    }
  };

  const results = await Promise.allSettled([
    axiosInstance('/hotels/recommended-hotels/?type=flash_sale'),
    axiosInstance('/hotel/hotels/amazing-hotels/'),
  ]);

  for (const res of results) {
    if (res.status !== 'fulfilled') continue;
    const payload = res.value?.data?.data ?? res.value?.data;
    const hotels = Array.isArray(payload?.hotels)
      ? payload.hotels
      : Array.isArray(payload)
        ? payload
        : [];
    collectSlugs(hotels);
  }

  return Array.from(slugs);
}

export function filterSuggestedHotels<T = any>(
  hotels: T[],
  excludedSlugs?: string[] | Set<string>,
): T[] {
  if (!Array.isArray(hotels)) return [];

  const excludedSet =
    excludedSlugs instanceof Set
      ? excludedSlugs
      : new Set((excludedSlugs || []).map((s) => s.toLowerCase().trim()));

  return hotels.filter((hotel: any) => {
    if (!hotel) return false;

    const slug = String(hotel.slug || hotel.hotel_slug || '')
      .toLowerCase()
      .trim();

    // If the hotel is in flash sale / amazing hotels (e.g. espinas-palace)
    if (slug && excludedSet.has(slug)) {
      return false;
    }

    const disc = Number(
      hotel.discountPercentage ??
        hotel.discount_percentage ??
        hotel.price_info?.discount_percentage ??
        hotel.last_minute_discount_percent ??
        hotel.last_minute_discount ??
        0,
    );

    const price = Number(
      hotel.price ??
        hotel.total_price ??
        hotel.price_info?.total_price ??
        hotel.min_price ??
        0,
    );

    const originalPrice = Number(
      hotel.originalPrice ??
        hotel.original_total_price ??
        hotel.price_info?.original_total_price ??
        0,
    );

    const isDiscountedOrFlash = Boolean(
      hotel.is_last_minute ||
        hotel.has_last_minute ||
        hotel.is_last_minute_active ||
        hotel.is_flash_sale ||
        hotel.has_hotel_last_minute ||
        hotel.price_info?.is_last_minute,
    );

    // Filter out any hotel that has active discounts or is last-minute
    if (disc > 0 || isDiscountedOrFlash) return false;
    if (originalPrice > 0 && price > 0 && originalPrice > price) return false;

    return true;
  });
}
