import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { SITE_URL, normalizeHost, isIndexableHost } from '@/lib/seo';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const h = await headers();
  const rawHost = h.get('x-forwarded-host') || h.get('host') || '';
  const host = normalizeHost(rawHost);

  // On dev.safarnameh24.com or non-production hosts: keep crawling open so bots read X-Robots-Tag: noindex
  // and drop duplicated staging pages instead of leaving them indexed as "blocked by robots.txt".
  if (host && !isIndexableHost(host) && !host.includes('localhost') && !host.includes('127.0.0.1')) {
    return {
      rules: [
        {
          userAgent: '*',
          allow: ['/'],
        },
      ],
    };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/hotel',
          '/hotel/',
          '/blog',
          '/blog/',
          '/about-us',
          '/contact-us',
          '/rules',
          '/privacypolicy',
          '/sitemap.xml',
          '/pages-sitemap.xml',
          '/city-sitemap.xml',
          '/hotels-sitemap.xml',
          '/images-sitemap.xml',
          '/blog-sitemap.xml',
        ],
        disallow: [
          '/seoadmins/',
          '/seoadmins',
          '/dashboard/',
          '/payment/',
          '/api/',
          '/admin-review',
          '/review/',
          '/tourism-magazine',
          '/docs/',
          '/*?*sort=',
          '/*?*min-price=',
          '/*?*max-price=',
          '/*?*star=',
          '/*?*stars=',
          '/*?*price_range=',
          '/*?*facilities=',
          '/*?*residence-type=',
          '/*?*hotel-facilities=',
          '/*?*room-facilities=',
          '/*?*start-date=',
          '/*?*end-date=',
          '/*?*passengers=',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}