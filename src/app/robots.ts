import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/hotel',
          '/hotel/',
          '/blog',
          '/about-us',
          '/contact-us',
          '/rules',
          '/privacypolicy',
          '/sitemap.xml',
          '/pages-sitemap.xml',
          '/city-sitemap.xml',
          '/hotels-sitemap.xml',
        ],
        disallow: [
          '/dashboard/',
          '/payment/',
          '/api/',
          '/admin/',
          '/admins/',
          '/admin-review',
          '/review/',
          '/tourism-magazine',
          '/docs/',
          '/*?*sort=',
          '/*?*min-price=',
          '/*?*max-price=',
          '/*?*star=',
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
