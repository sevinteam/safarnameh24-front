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
    .filter((hotel) => Boolean(hotel?.slug && hotel?.city?.slug && hotel?.main_image))
    .map((hotel) => {
      const img = toHttpsUrl(hotel.main_image);
      const hotelTitle = hotel.city?.name
        ? `رزرو هتل ${hotel.name} در ${hotel.city.name}`
        : `رزرو هتل ${hotel.name}`;
      const starsText = hotel.stars ? `${hotel.stars} ستاره ` : '';
      const hotelCaption = `نمای لابی و اتاق‌های هتل ${starsText}${hotel.name}${hotel.city?.name ? ` ${hotel.city.name}` : ''}`;

      return {
        loc: `${SITE_URL}/hotel/${encodeURIComponent(hotel.city!.slug!)}/${encodeURIComponent(hotel.slug)}`,
        lastmod,
        changefreq: 'weekly' as const,
        priority: 0.85,
        images: img
          ? [
              {
                loc: img,
                title: hotelTitle,
                caption: hotelCaption,
              },
            ]
          : [],
      };
    })
    .filter((entry) => entry.images.length > 0);

  const xml = buildUrlSetXml(entries);

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=7200, stale-while-revalidate=86400',
    },
  });
}
