import { NextResponse } from 'next/server';
import { SITE_URL, buildSitemapIndexXml } from '@/lib/seo';

export const revalidate = 3600;

export async function GET() {
  const lastmod = new Date().toISOString().split('T')[0];

  const xml = buildSitemapIndexXml([
    {
      loc: `${SITE_URL}/pages-sitemap.xml`,
      lastmod,
    },
    {
      loc: `${SITE_URL}/city-sitemap.xml`,
      lastmod,
    },
    {
      loc: `${SITE_URL}/hotels-sitemap.xml`,
      lastmod,
    },
    {
      loc: `${SITE_URL}/images-sitemap.xml`,
      lastmod,
    },
    {
      loc: `${SITE_URL}/blog-sitemap.xml`,
      lastmod,
    },
  ]);

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=7200, stale-while-revalidate=86400',
    },
  });
}
