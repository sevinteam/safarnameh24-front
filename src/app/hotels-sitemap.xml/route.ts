import { NextResponse } from 'next/server';
import {
  SITE_URL,
  buildUrlSetXml,
  fetchAllHotelsForSitemap,
  toHttpsUrl,
} from '@/lib/seo';

export const revalidate = 3600;

export async function GET() {
  const lastmod = new Date().toISOString().split('T')[0];
  const hotels = await fetchAllHotelsForSitemap();

  const entries = hotels
    .filter((hotel) => Boolean(hotel?.slug && hotel?.city?.slug))
    .map((hotel) => {
      const img = toHttpsUrl(hotel.main_image);
      const hotelTitle = hotel.city?.name
        ? `رزرو هتل ${hotel.name} در ${hotel.city.name}`
        : `رزرو هتل ${hotel.name}`;

      return {
        loc: `${SITE_URL}/hotel/${encodeURIComponent(hotel.city!.slug!)}/${encodeURIComponent(hotel.slug)}`,
        lastmod,
        changefreq: 'daily' as const,
        priority: 0.9,
        ...(img
          ? {
              images: [
                {
                  loc: img,
                  title: hotelTitle,
                },
              ],
            }
          : {}),
      };
    });

  const xml = buildUrlSetXml(entries);

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
