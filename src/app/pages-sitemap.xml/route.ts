import { NextResponse } from 'next/server';
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL, buildUrlSetXml } from '@/lib/seo';

export const revalidate = 86400;

export async function GET() {
  const lastmod = new Date().toISOString().split('T')[0];

  const xml = buildUrlSetXml([
    {
      loc: SITE_URL,
      lastmod,
      changefreq: 'daily',
      priority: 1.0,
      images: [
        {
          loc: DEFAULT_OG_IMAGE,
          title: `${SITE_NAME} - رزرو آنلاین هتل`,
        },
      ],
    },
    {
      loc: `${SITE_URL}/hotel`,
      lastmod,
      changefreq: 'daily',
      priority: 0.95,
    },
    {
      loc: `${SITE_URL}/blog`,
      lastmod,
      changefreq: 'weekly',
      priority: 0.75,
    },
    {
      loc: `${SITE_URL}/about-us`,
      lastmod,
      changefreq: 'monthly',
      priority: 0.6,
    },
    {
      loc: `${SITE_URL}/contact-us`,
      lastmod,
      changefreq: 'monthly',
      priority: 0.6,
    },
    {
      loc: `${SITE_URL}/rules`,
      lastmod,
      changefreq: 'monthly',
      priority: 0.5,
    },
    {
      loc: `${SITE_URL}/privacypolicy`,
      lastmod,
      changefreq: 'monthly',
      priority: 0.4,
    },
  ]);

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=86400',
    },
  });
}
