import { generalInstance } from '@/utils/services';

export type FacilityItem = {
  id: number;
  title: string;
  icon?: { link?: string | null } | null;
};

type FacilitiesCatalog = {
  hotel: FacilityItem[];
  room: FacilityItem[];
};

const REFERENCE_HOTEL_SLUGS = [
  'parsian-azadi',
  'espinas-palace',
  'persian-plaza',
];

let fallbackCatalogPromise: Promise<FacilitiesCatalog> | null = null;

function extractFacilityArray(raw: any): FacilityItem[] {
  const list = Array.isArray(raw?.data?.results)
    ? raw.data.results
    : Array.isArray(raw?.data?.data)
      ? raw.data.data
      : Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw?.results)
          ? raw.results
          : Array.isArray(raw)
            ? raw
            : [];

  return list.filter(
    (item: any): item is FacilityItem =>
      item && typeof item.id === 'number' && typeof item.title === 'string',
  );
}

async function probePrimaryEndpoint(path: string): Promise<FacilityItem[]> {
  if (typeof window === 'undefined') return [];

  try {
    const response = await fetch(`/api/v1/${path}`);
    if (!response.ok) return [];
    const json = await response.json();
    return extractFacilityArray(json);
  } catch {
    return [];
  }
}

async function fetchFallbackCatalog(): Promise<FacilitiesCatalog> {
  if (!fallbackCatalogPromise) {
    fallbackCatalogPromise = (async () => {
      const hotelMap = new Map<number, FacilityItem>();
      const roomMap = new Map<number, FacilityItem>();

      const responses = await Promise.allSettled(
        REFERENCE_HOTEL_SLUGS.map((slug) =>
          generalInstance(`hotel/hotels/${slug}/all-facilities/`),
        ),
      );

      for (const res of responses) {
        if (res.status !== 'fulfilled') continue;
        const payload = res.value?.data?.data ?? res.value?.data;
        if (!payload || typeof payload !== 'object') continue;

        const hotelList = Array.isArray(payload.facilities)
          ? payload.facilities
          : [];
        for (const item of hotelList) {
          if (
            item &&
            typeof item.id === 'number' &&
            typeof item.title === 'string' &&
            !hotelMap.has(item.id)
          ) {
            hotelMap.set(item.id, {
              id: item.id,
              title: item.title.trim(),
              icon: item.icon ?? null,
            });
          }
        }

        const roomList = Array.isArray(payload.room_facilities)
          ? payload.room_facilities
          : [];
        for (const item of roomList) {
          if (
            item &&
            typeof item.id === 'number' &&
            typeof item.title === 'string' &&
            !roomMap.has(item.id)
          ) {
            roomMap.set(item.id, {
              id: item.id,
              title: item.title.trim(),
              icon: item.icon ?? null,
            });
          }
        }
      }

      const catalog: FacilitiesCatalog = {
        hotel: Array.from(hotelMap.values()).sort((a, b) => a.id - b.id),
        room: Array.from(roomMap.values()).sort((a, b) => a.id - b.id),
      };

      if (catalog.hotel.length === 0 && catalog.room.length === 0) {
        fallbackCatalogPromise = null;
      }

      return catalog;
    })();
  }

  return fallbackCatalogPromise;
}

export async function fetchHotelFacilities(): Promise<FacilityItem[]> {
  const primary = await probePrimaryEndpoint('hotel/hotels/hotel-facilities/');
  if (primary.length > 0) {
    return primary;
  }

  const direct = await probePrimaryEndpoint('hotel/hotel-facilities/');
  if (direct.length > 0) {
    return direct;
  }

  const catalog = await fetchFallbackCatalog();
  return catalog.hotel;
}

export async function fetchRoomFacilities(): Promise<FacilityItem[]> {
  const primary = await probePrimaryEndpoint('hotel/hotels/room-facilities/');
  if (primary.length > 0) {
    return primary;
  }

  const direct = await probePrimaryEndpoint('hotel/room-facilities/');
  if (direct.length > 0) {
    return direct;
  }

  const catalog = await fetchFallbackCatalog();
  return catalog.room;
}
