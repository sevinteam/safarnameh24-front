import { cache } from 'react';
import {
  CitySeoMeta,
  POPULAR_IRANIAN_CITIES,
  findPopularCity,
  normalizeCityInput,
} from './seo-cities';

export const SITE_URL = 'https://safarnameh24.com';
export const SITE_NAME = 'سفرنامه ۲۴';
export const SITE_NAME_EN = 'Safarnameh24';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/image/logo/red.png`;

export function getMetadataBaseUrl(): URL {
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && /^https?:\/\//i.test(appUrl)) {
    try {
      return new URL(appUrl);
    } catch {
      return new URL(SITE_URL);
    }
  }
  return new URL(SITE_URL);
}

export function getBackendApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim() || '';
  if (
    !envUrl ||
    envUrl.includes('127.0.0.1') ||
    envUrl.includes('localhost')
  ) {
    return 'https://cps.safarnameh24.com/api/v1';
  }

  const withProtocol = /^https?:\/\//i.test(envUrl)
    ? envUrl
    : `https://${envUrl}`;
  const trimmed = withProtocol.replace(/\/+$/, '');
  return trimmed.endsWith('/api/v1') ? trimmed : `${trimmed}/api/v1`;
}

export function toHttpsUrl(url?: string | null): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (trimmed.startsWith('/')) return `${SITE_URL}${trimmed}`;
  if (trimmed.startsWith('http://')) {
    return `https://${trimmed.slice('http://'.length)}`;
  }
  return trimmed;
}

export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const seoUrlCooldownUntil = new Map<string, number>();
const seoMemoryCache = new Map<string, { data: unknown; expiresAt: number }>();

export async function fetchBackendJson<T>(
  path: string,
  revalidate = 3600,
  timeoutMs = 4500,
): Promise<T | null> {
  const baseUrl = getBackendApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;
  const cached = seoMemoryCache.get(url);

  if (revalidate > 0 && cached && Date.now() < cached.expiresAt) {
    return cached.data as T;
  }

  const cooldownUntil = seoUrlCooldownUntil.get(url) ?? 0;
  if (Date.now() < cooldownUntil) {
    return (cached?.data as T) ?? null;
  }

  try {
    const res = await fetch(url, {
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!res.ok) {
      if (res.status === 404) {
        seoUrlCooldownUntil.set(url, Date.now() + 60_000);
      }
      return (cached?.data as T) ?? null;
    }
    seoUrlCooldownUntil.delete(url);
    const json = (await res.json()) as T;
    if (revalidate > 0) {
      seoMemoryCache.set(url, {
        data: json,
        expiresAt: Date.now() + revalidate * 1000,
      });
    }
    return json;
  } catch {
    seoUrlCooldownUntil.set(url, Date.now() + 15_000);
    return (cached?.data as T) ?? null;
  }
}

export type SitemapHotelItem = {
  name: string;
  slug: string;
  main_image?: string | null;
  stars?: number;
  address?: string;
  price?: number;
  price_after_discount?: number;
  discount_percentage?: number;
  average_score?: number;
  city?: {
    name?: string;
    slug?: string;
    province?: string | { name?: string };
  };
};

type BestFilterResponse = {
  count?: number;
  total_pages?: number;
  results?: SitemapHotelItem[];
};

type SearchHotelCityResponse = {
  hotels?: Array<{
    id?: number;
    name: string;
    slug: string;
    stars?: number;
    city?: {
      id?: number;
      name?: string;
      slug?: string;
      province?: { name?: string } | string;
    };
  }>;
  cities?: Array<{
    id?: number;
    name: string;
    slug: string;
    hotels_number?: number;
    province?: { name?: string } | string;
  }>;
};

const PERSIAN_QUERY_KEYS = [
  '',
  'ا',
  'ب',
  'پ',
  'ت',
  'ج',
  'د',
  'ر',
  'س',
  'ش',
  'ع',
  'ف',
  'ق',
  'ک',
  'گ',
  'ل',
  'م',
  'ن',
  'و',
  'ه',
  'ی',
];

export const fetchAllHotelsForSitemap = cache(
  async (): Promise<SitemapHotelItem[]> => {
    const cacheKey = 'sitemap-all-hotels';
    const cached = seoMemoryCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data as SitemapHotelItem[];
    }

    const collected: SitemapHotelItem[] = [];

    // 1. Discover hotels across Persian letters in a single bounded concurrent wave (max 3.5s)
    for (let i = 0; i < PERSIAN_QUERY_KEYS.length; i += 7) {
      const batch = PERSIAN_QUERY_KEYS.slice(i, i + 7);
      const responses = await Promise.allSettled(
        batch.map((q) =>
          fetchBackendJson<SearchHotelCityResponse>(
            `/hotel/hotels/search/hotel-city/?query=${encodeURIComponent(q)}`,
            21600,
            3000,
          ),
        ),
      );
      let anySuccess = false;
      for (const r of responses) {
        if (r.status === 'fulfilled' && Array.isArray(r.value?.hotels)) {
          anySuccess = true;
          for (const h of r.value.hotels) {
            if (h?.slug && h?.city?.slug) {
              collected.push({
                name: h.name,
                slug: h.slug,
                stars: h.stars,
                city: h.city,
              });
            }
          }
        }
      }
      if (!anySuccess) break;
    }

    // 2. Also fetch best-filter pages if upstream is responsive
    const firstPage = await fetchBackendJson<BestFilterResponse>(
      '/hotel/hotels/best-filter/?page=1',
      21600,
      3500,
    );
    if (firstPage?.results?.length) {
      collected.unshift(...firstPage.results);
      const totalPages = Math.min(firstPage.total_pages || 1, 100);
      for (let start = 2; start <= totalPages; start += 5) {
        const group = [start, start + 1, start + 2, start + 3, start + 4].filter(
          (p) => p <= totalPages,
        );
        const resGroup = await Promise.allSettled(
          group.map((page) =>
            fetchBackendJson<BestFilterResponse>(
              `/hotel/hotels/best-filter/?page=${page}`,
              21600,
              3500,
            ),
          ),
        );
        let groupSuccess = false;
        for (const res of resGroup) {
          if (res.status === 'fulfilled' && res.value?.results?.length) {
            groupSuccess = true;
            collected.push(...res.value.results);
          }
        }
        if (!groupSuccess) break;
      }
    }

    const seen = new Map<string, SitemapHotelItem>();
    for (const item of collected) {
      if (!item?.slug || !item?.city?.slug) continue;
      const key = `${item.city.slug}/${item.slug}`;
      const prev = seen.get(key);
      if (!prev || (!prev.main_image && item.main_image)) {
        seen.set(key, item);
      }
    }

    const result = Array.from(seen.values());
    if (result.length > 0) {
      seoMemoryCache.set(cacheKey, {
        data: result,
        expiresAt: Date.now() + 21600 * 1000,
      });
    }
    return result;
  },
);

export type HomepageCityItem = {
  id: number;
  name: string;
  province?: string;
  slug: string;
  image?: string;
  hotels_number?: number;
};

export const fetchHomepageCities = cache(
  async (): Promise<HomepageCityItem[]> => {
    const data = await fetchBackendJson<HomepageCityItem[]>(
      '/hotel/cities/homepage/',
      3600,
      2500,
    );
    return Array.isArray(data) ? data : [];
  },
);

export const fetchAllCitiesForSeo = cache(async () => {
  const [homepageCities, searchEmpty, searchA] = await Promise.all([
    fetchHomepageCities(),
    fetchBackendJson<SearchHotelCityResponse>(
      '/hotel/hotels/search/hotel-city/?query=',
      3600,
      2500,
    ),
    fetchBackendJson<SearchHotelCityResponse>(
      '/hotel/hotels/search/hotel-city/?query=%D8%A7',
      3600,
      2500,
    ),
  ]);

  const bySlug = new Map<
    string,
    { slug: string; name: string; province: string; image?: string; hotels_number?: number }
  >();

  for (const c of POPULAR_IRANIAN_CITIES) {
    bySlug.set(c.slug.toLowerCase(), {
      slug: c.slug,
      name: c.name,
      province: c.province,
    });
  }

  for (const c of homepageCities) {
    if (!c?.slug || !c?.name) continue;
    const key = c.slug.toLowerCase();
    const prev = bySlug.get(key);
    bySlug.set(key, {
      slug: c.slug,
      name: c.name,
      province: c.province || prev?.province || c.name,
      image: c.image || prev?.image,
      hotels_number: c.hotels_number ?? prev?.hotels_number,
    });
  }

  const searchCities = [
    ...(searchEmpty?.cities ?? []),
    ...(searchA?.cities ?? []),
  ];
  for (const c of searchCities) {
    if (!c?.slug || !c?.name) continue;
    const key = c.slug.toLowerCase();
    const prev = bySlug.get(key);
    const provinceName =
      typeof c.province === 'object' && c.province !== null
        ? c.province.name || c.name
        : c.province || c.name;
    bySlug.set(key, {
      slug: c.slug,
      name: c.name,
      province: prev?.province || provinceName,
      image: prev?.image,
      hotels_number: c.hotels_number ?? prev?.hotels_number,
    });
  }

  return Array.from(bySlug.values());
});

export type HotelIntroSummary = {
  id?: number;
  name?: string;
  city_name?: string;
  city_slug?: string;
  stars?: number;
  logo_preview?: string;
};

export const fetchHotelIntroductionBySlug = cache(
  async (slug: string): Promise<HotelIntroSummary | null> => {
    const clean = safeDecode(slug || '').trim();
    if (!clean) return null;
    return fetchBackendJson<HotelIntroSummary>(
      `/hotel/hotels/${encodeURIComponent(clean)}/introduction/`,
      3600,
      3000,
    );
  },
);

export const resolveCitySeoData = cache(
  async (
    citySlugOrName: string,
  ): Promise<{
    slug: string;
    name: string;
    province: string;
    image?: string;
    hotels_number?: number;
    seoMeta?: CitySeoMeta;
  } | null> => {
    const clean = normalizeCityInput(citySlugOrName);
    if (!clean) return null;

    const allCities = await fetchAllCitiesForSeo();
    const lower = clean.toLowerCase();
    const slugified = lower.replace(/\s+/g, '-');
    const matched = allCities.find(
      (c) =>
        c.slug.toLowerCase() === lower ||
        c.slug.toLowerCase() === slugified ||
        normalizeCityInput(c.name) === clean ||
        c.name === clean,
    );

    const popular = findPopularCity(matched?.slug || clean);

    if (matched) {
      return {
        ...matched,
        seoMeta: popular,
      };
    }

    if (popular) {
      return {
        slug: popular.slug,
        name: popular.name,
        province: popular.province,
        seoMeta: popular,
      };
    }

    // Check backend hotels or SEO config for valid cities not in the static list
    const [bestFilterCity, backendSeo] = await Promise.all([
      fetchBackendJson<BestFilterResponse>(
        `/hotel/hotels/best-filter/?page=1&city=${encodeURIComponent(clean)}`,
        1800,
        2500,
      ),
      fetchCitySeoFromBackend(slugified),
    ]);

    const firstHotelCity = bestFilterCity?.results?.[0]?.city;
    if (firstHotelCity?.name && firstHotelCity?.slug) {
      const provinceName =
        typeof firstHotelCity.province === 'object' &&
        firstHotelCity.province !== null
          ? firstHotelCity.province.name || firstHotelCity.name
          : firstHotelCity.province || firstHotelCity.name;
      return {
        slug: firstHotelCity.slug,
        name: firstHotelCity.name,
        province: provinceName,
      };
    }

    if (backendSeo?.intro_title || backendSeo?.title_tag) {
      return {
        slug: slugified,
        name: backendSeo.intro_title?.replace(/^رزرو\s*(آنلاین\s*)?هتل(‌های)?\s*/i, '').trim() || clean,
        province: clean,
      };
    }

    // Never fabricate a fake city from an unknown English slug (e.g. a hotel slug like espinas-palace)
    return null;
  },
);

export const fetchCityHotelsForSeo = cache(
  async (cityName: string, citySlug?: string): Promise<SitemapHotelItem[]> => {
    const [bestFilterData, searchByCityName] = await Promise.all([
      fetchBackendJson<BestFilterResponse>(
        `/hotel/hotels/best-filter/?page=1&city=${encodeURIComponent(cityName)}`,
        1800,
        3000,
      ),
      fetchBackendJson<SearchHotelCityResponse>(
        `/hotel/hotels/search/hotel-city/?query=${encodeURIComponent(cityName)}`,
        3600,
        2500,
      ),
    ]);

    const seen = new Map<string, SitemapHotelItem>();
    const normalizedSlug = citySlug?.toLowerCase();

    for (const item of bestFilterData?.results ?? []) {
      if (!item?.slug) continue;
      seen.set(item.slug, {
        ...item,
        city: item.city?.slug
          ? item.city
          : { name: cityName, slug: citySlug || item.city?.slug },
      });
    }

    // Use already-warmed sitemap hotel cache without stalling page render
    const warmAllHotels = seoMemoryCache.get('sitemap-all-hotels')?.data as
      | SitemapHotelItem[]
      | undefined;
    if (Array.isArray(warmAllHotels)) {
      for (const h of warmAllHotels) {
        if (!h?.slug) continue;
        const matchesCity =
          (normalizedSlug && h.city?.slug?.toLowerCase() === normalizedSlug) ||
          h.city?.name === cityName;
        if (!matchesCity) continue;
        if (!seen.has(h.slug)) {
          seen.set(h.slug, h);
        }
      }
    }

    for (const h of searchByCityName?.hotels ?? []) {
      if (!h?.slug) continue;
      const matchesCity =
        !h.city?.name ||
        h.city.name === cityName ||
        (normalizedSlug && h.city.slug?.toLowerCase() === normalizedSlug);
      if (!matchesCity) continue;
      if (!seen.has(h.slug)) {
        seen.set(h.slug, {
          name: h.name,
          slug: h.slug,
          stars: h.stars,
          city: h.city,
        });
      }
    }

    return Array.from(seen.values()).sort(
      (a, b) => (Number(b.stars) || 0) - (Number(a.stars) || 0),
    );
  },
);

type MainConfig = {
  header_logo?: string;
  header_title?: string;
  footer_title?: string;
  footer_description?: string;
};

type ContactItem = {
  title?: string;
  value?: string | null;
};

type SocialMediaItem = {
  link?: string | null;
};

export const fetchSiteGlobalSeoData = cache(async () => {
  if (process.env.NODE_ENV === 'development') {
    return {
      mainConfig: null as MainConfig | null,
      phone: '+982122347613',
      email: 'info@safarnameh24.com',
      address: 'تهران، خیابان سمیه، خیابان پورموسی، پلاک ۲۷، واحد ۴',
      sameAs: [] as string[],
    };
  }

  const [mainConfig, contactInfo, socialMedia] = await Promise.all([
    fetchBackendJson<MainConfig>('/config/main/', 3600, 1500),
    fetchBackendJson<ContactItem[]>('/config/contact-info/', 3600, 1500),
    fetchBackendJson<SocialMediaItem[]>('/config/social-media/', 3600, 1500),
  ]);

  const phoneItem = Array.isArray(contactInfo)
    ? contactInfo.find((c) => c.title?.includes('تماس') && c.value)
    : undefined;
  const emailItem = Array.isArray(contactInfo)
    ? contactInfo.find((c) => c.title?.includes('ایمیل') && c.value)
    : undefined;
  const addressItem = Array.isArray(contactInfo)
    ? contactInfo.find((c) => c.title?.includes('آدرس') && c.value)
    : undefined;

  const sameAs = Array.isArray(socialMedia)
    ? socialMedia
        .map((s) => toHttpsUrl(s.link))
        .filter((u): u is string => Boolean(u))
    : [];

  return {
    mainConfig,
    phone: phoneItem?.value || '+982122347613',
    email: emailItem?.value || 'info@safarnameh24.com',
    address:
      addressItem?.value || 'تهران، خیابان سمیه، خیابان پورموسی، پلاک ۲۷، واحد ۴',
    sameAs,
  };
});

export type BackendSeoTagItem = {
  title?: string;
  name?: string;
  link?: string;
  url?: string;
  slug?: string;
};

export type BackendFeaturedHotelItem = {
  name?: string;
  title?: string;
  slug?: string;
  link?: string;
  url?: string;
  stars?: number;
  main_image?: string | null;
  city_slug?: string;
  city_name?: string;
  city?: {
    name?: string;
    slug?: string;
  };
};

export type BackendCitySeoResponse = {
  title_tag?: string;
  description?: string;
  keywords?: string[] | string;
  canonical_url?: string;
  og_title?: string;
  og_description?: string;
  og_image?: string;
  no_index?: boolean;
  intro_title?: string;
  intro_description?: string;
  highlights?: Array<string | { title?: string }>;
  tags?: Array<string | BackendSeoTagItem>;
  featured_hotels?: BackendFeaturedHotelItem[];
  faqs?: Array<{ question: string; answer: string }>;
  quick_cities?: Array<{ name: string; slug: string; link?: string }>;
};

export const fetchCitySeoFromBackend = cache(
  async (slug: string): Promise<BackendCitySeoResponse | null> => {
    const cleanSlug = slug.trim().toLowerCase();
    if (!cleanSlug) return null;
    return fetchBackendJson<BackendCitySeoResponse>(
      `/hotel/cities/${encodeURIComponent(cleanSlug)}/seo/`,
      300,
      3500,
    );
  },
);

export type SitemapXmlUrlEntry = {
  loc: string;
  lastmod?: string;
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
  images?: Array<{
    loc: string;
    title?: string;
  }>;
};

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildSitemapIndexXml(
  sitemaps: Array<{ loc: string; lastmod?: string }>,
): string {
  const rows = sitemaps
    .map(
      (item) =>
        `  <sitemap>\n    <loc>${escapeXml(item.loc)}</loc>${
          item.lastmod ? `\n    <lastmod>${escapeXml(item.lastmod)}</lastmod>` : ''
        }\n  </sitemap>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</sitemapindex>\n`;
}

export function buildUrlSetXml(entries: SitemapXmlUrlEntry[]): string {
  const rows = entries
    .map((entry) => {
      const imageTags = (entry.images ?? [])
        .filter((img) => Boolean(img?.loc))
        .map(
          (img) =>
            `\n    <image:image>\n      <image:loc>${escapeXml(img.loc)}</image:loc>${
              img.title
                ? `\n      <image:title>${escapeXml(img.title)}</image:title>`
                : ''
            }\n    </image:image>`,
        )
        .join('');

      return `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>${
        entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : ''
      }${
        entry.changefreq
          ? `\n    <changefreq>${entry.changefreq}</changefreq>`
          : ''
      }${
        typeof entry.priority === 'number'
          ? `\n    <priority>${entry.priority.toFixed(2)}</priority>`
          : ''
      }${imageTags}\n  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${rows}\n</urlset>\n`;
}

