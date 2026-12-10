import { axiosInstance } from '@/utils/axios';

export type MaxDiscountRoom = {
  roomName: string;
  discountPct: number;
  discountAmt: number;
  finalPrice: number;
  originalPrice: number;
  isLastMinute?: boolean;
};

export function pickMaxDiscountRoom(rooms: unknown[]): MaxDiscountRoom | null {
  if (!Array.isArray(rooms) || rooms.length === 0) return null;

  let bestRoom: MaxDiscountRoom | null = null;

  for (const item of rooms) {
    const room = item as any;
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
        roomName: typeof room?.name === 'string' ? room.name.trim() : '',
        discountPct,
        discountAmt,
        finalPrice: rawDiscountedPrice,
        originalPrice: rawTotalPrice,
        isLastMinute:
          typeof priceObj.is_last_minute === 'boolean'
            ? priceObj.is_last_minute
            : undefined,
      };
    }
  }

  return bestRoom;
}

export async function fetchMaxDiscountRoomForHotel(
  slug: string,
  startDate: string,
  endDate: string,
  passengers: string,
): Promise<MaxDiscountRoom | null> {
  if (!slug) return null;

  try {
    const res = await axiosInstance(
      `/hotel/hotels/${encodeURIComponent(slug)}/rooms/?start-date=${encodeURIComponent(startDate)}&end-date=${encodeURIComponent(endDate)}&passengers=${encodeURIComponent(passengers || '0')}`,
    );

    const rooms = Array.isArray(res?.data)
      ? res.data
      : Array.isArray(res?.data?.data)
        ? res.data.data
        : [];

    return pickMaxDiscountRoom(rooms);
  } catch {
    return null;
  }
}
