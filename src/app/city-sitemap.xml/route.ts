import { NextResponse } from 'next/server';
import {
  SITE_URL,
  buildUrlSetXml,
  fetchAllCitiesForSeo,
  toHttpsUrl,
} from '@/lib/seo';

export const revalidate = 3600;

export async function GET() {
  const lastmod = new Date().toISOString().split('T')[0];
  const cities = await fetchAllCitiesForSeo();

  const entries = cities
    .filter((city) => Boolean(city?.slug))
    .map((city) => {
      const img = toHttpsUrl(city.image);
      return {
        loc: `${SITE_URL}/hotel/${encodeURIComponent(city.slug)}`,
        lastmod,
        changefreq: 'daily' as const,
        priority: 0.9,
        ...(img
          ? {
              images: [
                {
                  loc: img,
                  title: `رزرو هتل ${city.name}`,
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
