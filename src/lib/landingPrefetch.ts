import { QueryClient } from '@tanstack/react-query';
import { fetchCachedPublicJson } from './publicApiCache';
import { warmDefaultPriceRange } from './priceRangeCache';
import { prefetchHomeMagazine } from './blogPrefetch';

export function createServerQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 15,
        retry: false,
      },
    },
  });
}

function formatPersianDateWithOffset(offsetDays: number): string {
  const dt = new Date(Date.now() + offsetDays * 86_400_000);
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dt);

  const year = parts.find((p) => p.type === 'year')?.value ?? '';
  const month = parts.find((p) => p.type === 'month')?.value ?? '';
  const day = parts.find((p) => p.type === 'day')?.value ?? '';
  return `${year}-${month}-${day}`;
}

function unwrapPayload<T = any>(raw: any): T {
  return (raw?.data ?? raw) as T;
}

async function enrichAmazingHotelsServer(hotels: any[]): Promise<any[]> {
  if (!Array.isArray(hotels) || hotels.length === 0) return [];

  const startDate = formatPersianDateWithOffset(0);
  const endDate = formatPersianDateWithOffset(1);

  const enriched = await Promise.all(
    hotels.slice(0, 12).map(async (hotel) => {
      const slug = hotel?.hotel_slug || hotel?.slug;
      if (!slug) return null;

      try {
        const roomsRes = await fetchCachedPublicJson<any>(
          `/hotel/hotels/${encodeURIComponent(slug)}/rooms/?start-date=${startDate}&end-date=${endDate}&passengers=0`,
          4_500,
        );
        const rooms = Array.isArray(roomsRes)
          ? roomsRes
          : Array.isArray(roomsRes?.data)
            ? roomsRes.data
            : [];

        let bestRoom: {
          discountPct: number;
          discountAmt: number;
          finalPrice: number;
          originalPrice: number;
        } | null = null;

        for (const room of rooms) {
          if (room?.can_book === false || room?.is_available === false) {
            continue;
          }
          const priceObj = room?.price;
          if (!priceObj) continue;

          const discountPct = Number(priceObj.discount_percentage || 0);
          const rawTotalPrice = Number(priceObj.total_price || 0);
          const rawDiscountedPrice = Number(priceObj.total_price_discount || 0);

          const hasDiscount =
            discountPct > 0 &&
            rawDiscountedPrice > 0 &&
            rawTotalPrice > rawDiscountedPrice;

          if (!hasDiscount) continue;

          const discountAmt = rawTotalPrice - rawDiscountedPrice;
          if (
            !bestRoom ||
            discountPct > bestRoom.discountPct ||
            (discountPct === bestRoom.discountPct &&
              discountAmt > bestRoom.discountAmt) ||
            (discountPct === bestRoom.discountPct &&
              discountAmt === bestRoom.discountAmt &&
              rawDiscountedPrice < bestRoom.finalPrice)
          ) {
            bestRoom = {
              discountPct,
              discountAmt,
              finalPrice: rawDiscountedPrice,
              originalPrice: rawTotalPrice,
            };
          }
        }

        if (!bestRoom) {
          const existingDiscount = Number(
            hotel.discountPercentage ??
              hotel.discount_percentage ??
              hotel.price_info?.discount_percentage ??
              0,
          );
          return existingDiscount > 0 ? hotel : null;
        }

        return {
          ...hotel,
          price: bestRoom.finalPrice,
          total_price: bestRoom.finalPrice,
          originalPrice: bestRoom.originalPrice,
          original_total_price: bestRoom.originalPrice,
          discountPercentage: bestRoom.discountPct,
          discount_percentage: bestRoom.discountPct,
        };
      } catch {
        const existingDiscount = Number(
          hotel.discountPercentage ??
            hotel.discount_percentage ??
            hotel.price_info?.discount_percentage ??
            0,
        );
        return existingDiscount > 0 ? hotel : null;
      }
    }),
  );

  return enriched.filter(Boolean);
}

function collectFlashSaleSlugsFromLists(lists: any[][]): string[] {
  const slugs = new Set<string>();
  for (const items of lists) {
    if (!Array.isArray(items)) continue;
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
  }
  return Array.from(slugs);
}

export async function prefetchLandingChrome(
  queryClient: QueryClient,
): Promise<void> {
  const [
    headerMenus,
    mainConfig,
    quickAccess,
    contactInfo,
    socialMedia,
    licenses,
    enamad,
  ] = await Promise.all([
    fetchCachedPublicJson('/config/header-menus/', 4_500),
    fetchCachedPublicJson('/config/main/', 4_500),
    fetchCachedPublicJson('/config/quick-access/', 4_500),
    fetchCachedPublicJson('/config/contact-info/', 4_500),
    fetchCachedPublicJson('/config/social-media/', 4_500),
    fetchCachedPublicJson('/config/licenses/', 4_500),
    fetchCachedPublicJson('/config/enamad/', 4_500),
  ]);

  if (headerMenus !== null) {
    queryClient.setQueryData(['header-menus'], headerMenus);
  }
  if (mainConfig !== null) {
    queryClient.setQueryData(['main-configs'], { data: mainConfig });
  }
  if (quickAccess !== null) {
    queryClient.setQueryData(['quick-access'], { data: quickAccess });
  }
  if (contactInfo !== null) {
    queryClient.setQueryData(['contact-info'], { data: contactInfo });
  }
  if (socialMedia !== null) {
    queryClient.setQueryData(['social-media'], { data: socialMedia });
  }
  if (licenses !== null) {
    queryClient.setQueryData(['licenses'], licenses);
  }
  if (enamad !== null) {
    queryClient.setQueryData(['enamad'], enamad);
  }
}

export async function prefetchLandingHome(
  queryClient: QueryClient,
): Promise<void> {
  warmDefaultPriceRange();

  const [
    banners,
    cities,
    hotels,
    advantages,
    comments,
    flashSaleRaw,
    amazingDirectRaw,
    specialOfferRaw,
  ] = await Promise.all([
    fetchCachedPublicJson('/config/banners/?path=/', 4_500),
    fetchCachedPublicJson('/hotel/cities/homepage/', 4_500),
    fetchCachedPublicJson('/hotel/hotels/', 5_500),
    fetchCachedPublicJson('/config/advantages/', 4_500),
    fetchCachedPublicJson('/config/comments/', 4_500),
    fetchCachedPublicJson('/hotels/recommended-hotels/?type=flash_sale', 4_500),
    fetchCachedPublicJson('/hotel/hotels/amazing-hotels/', 4_500),
    fetchCachedPublicJson('/hotels/recommended-hotels/?type=special_offer', 5_000),
    prefetchHomeMagazine(queryClient),
  ]);

  if (banners !== null) {
    queryClient.setQueryData(['config-banners-home'], { data: banners });
  }
  if (cities !== null) {
    queryClient.setQueryData(['most-visited-cities'], { data: cities });
  }
  if (hotels !== null) {
    queryClient.setQueryData(['best-hotels'], { data: hotels });
  }
  if (advantages !== null) {
    queryClient.setQueryData(['config-advantages'], { data: advantages });
  }
  if (comments !== null) {
    queryClient.setQueryData(['config-comments'], { data: comments });
  }

  const flashSalePayload = unwrapPayload<any>(flashSaleRaw);
  const flashSaleHotels = Array.isArray(flashSalePayload?.hotels)
    ? flashSalePayload.hotels
    : [];
  const amazingDirectList = Array.isArray(unwrapPayload(amazingDirectRaw))
    ? (unwrapPayload(amazingDirectRaw) as any[])
    : [];

  let enrichedAmazingHotels: any[] = [];
  if (flashSaleHotels.length > 0) {
    queryClient.setQueryData(['amazing-hotels-by-city', ''], flashSalePayload);
  } else if (amazingDirectList.length > 0) {
    enrichedAmazingHotels = await enrichAmazingHotelsServer(amazingDirectList);
    queryClient.setQueryData(
      ['amazing-hotels-by-city', ''],
      enrichedAmazingHotels,
    );
  } else if (flashSaleRaw !== null && amazingDirectRaw !== null) {
    queryClient.setQueryData(['amazing-hotels-by-city', ''], []);
  }

  const excludedSlugs = collectFlashSaleSlugsFromLists([
    flashSaleHotels,
    amazingDirectList,
    enrichedAmazingHotels,
  ]);

  if (flashSaleRaw !== null || amazingDirectRaw !== null) {
    queryClient.setQueryData(['flash-sale-excluded-slugs'], excludedSlugs);
  }

  let suggestedPayload = unwrapPayload<any>(specialOfferRaw);
  if (
    !suggestedPayload ||
    !Array.isArray(suggestedPayload.hotels) ||
    suggestedPayload.hotels.length === 0
  ) {
    const fallbackSuggestedRaw = await fetchCachedPublicJson(
      '/hotel/hotels/suggested-hotels/',
      4_500,
    );
    const fbPayload = unwrapPayload<any>(fallbackSuggestedRaw);
    if (Array.isArray(fbPayload) && fbPayload.length > 0) {
      suggestedPayload = fbPayload;
    } else {
      suggestedPayload = null;
    }
  }

  if (suggestedPayload !== null) {
    queryClient.setQueryData(['suggested-hotels-by-city', ''], {
      data: suggestedPayload,
      excludedSlugs,
    });
  }
}
