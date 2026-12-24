import { NextResponse } from 'next/server';
import {
  SITE_URL,
  SitemapXmlUrlEntry,
  buildUrlSetXml,
  fetchBackendJson,
  toHttpsUrl,
} from '@/lib/seo';
import { normalizeBlogImageUrl } from '@/components/landing/modules/tourism-magazine/blogArticlesData';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type BackendSitemapItem = {
  slug?: string;
  title?: string;
  thumbnail?: string | null;
  image?: string | null;
  published_date?: string | null;
  updated?: string | null;
  canonical_url?: string | null;
  changefreq?: SitemapXmlUrlEntry['changefreq'];
  priority?: number;
  no_index?: boolean;
  seo_meta?: {
    no_index?: boolean;
    canonical_url?: string | null;
    og_image?: string | null;
    og_image_alt?: string | null;
    sitemap_priority?: number | string | null;
    sitemap_changefreq?: SitemapXmlUrlEntry['changefreq'] | null;
  } | null;
};

type BackendPaginatedArticles = {
  results?: BackendSitemapItem[];
  data?: BackendSitemapItem[];
  next?: string | null;
  count?: number;
};

function toDateOnly(value?: string | null): string | undefined {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    const match = String(value).match(/^\d{4}-\d{2}-\d{2}/);
    return match ? match[0] : undefined;
  }
  return parsed.toISOString().split('T')[0];
}

function clampPriority(val: unknown, fallback = 0.8): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(1, Math.max(0, num));
}

function normalizeChangefreq(
  val?: string | null,
): SitemapXmlUrlEntry['changefreq'] {
  const allowed: Array<NonNullable<SitemapXmlUrlEntry['changefreq']>> = [
    'always',
    'hourly',
    'daily',
    'weekly',
    'monthly',
    'yearly',
    'never',
  ];
  if (val && allowed.includes(val as NonNullable<SitemapXmlUrlEntry['changefreq']>)) {
    return val as NonNullable<SitemapXmlUrlEntry['changefreq']>;
  }
  return 'weekly';
}

async function fetchAllArticlesForSitemap(): Promise<BackendSitemapItem[]> {
  // Primary dedicated lightweight Django endpoint
  const dedicated = await fetchBackendJson<
    BackendSitemapItem[] | { results?: BackendSitemapItem[]; data?: BackendSitemapItem[] }
  >('/blog/sitemap/', 0, 5000);

  const dedicatedList = Array.isArray(dedicated)
    ? dedicated
    : Array.isArray(dedicated?.results)
      ? dedicated.results
      : Array.isArray(dedicated?.data)
        ? dedicated.data
        : null;

  if (dedicatedList && dedicatedList.length > 0) {
    return dedicatedList;
  }

  // Fallback to paginated /blog/articles/ endpoint
  const collected: BackendSitemapItem[] = [];
  const maxPages = 10;
  for (let page = 1; page <= maxPages; page++) {
    const res = await fetchBackendJson<BackendPaginatedArticles | BackendSitemapItem[]>(
      `/blog/articles/?page=${page}&page_size=100`,
      0,
      5000,
    );
    if (!res) break;

    const items = Array.isArray(res)
      ? res
      : Array.isArray(res.results)
        ? res.results
        : Array.isArray(res.data)
          ? res.data
          : [];

    if (items.length === 0) break;
    collected.push(...items);

    if (Array.isArray(res) || !res.next) break;
  }

  return collected;
}

export async function GET() {
  const today = new Date().toISOString().split('T')[0];
  const articles = await fetchAllArticlesForSitemap();

  const seenSlugs = new Set<string>();
  const entries: SitemapXmlUrlEntry[] = [
    {
      loc: `${SITE_URL}/blog`,
      lastmod: today,
      changefreq: 'daily',
      priority: 0.9,
    },
  ];

  for (const article of articles) {
    const slug = article?.slug?.trim();
    if (!slug || seenSlugs.has(slug)) continue;
    if (article.no_index || article.seo_meta?.no_index) continue;

    seenSlugs.add(slug);

    const loc =
      article.seo_meta?.canonical_url?.trim() ||
      article.canonical_url?.trim() ||
      `${SITE_URL}/blog/${encodeURIComponent(slug)}`;

    const lastmod =
      toDateOnly(article.updated) ||
      toDateOnly(article.published_date) ||
      today;

    const rawImg =
      article.seo_meta?.og_image || article.thumbnail || article.image || '';
    const imgUrl = rawImg
      ? toHttpsUrl(normalizeBlogImageUrl(rawImg))
      : undefined;

    entries.push({
      loc,
      lastmod,
      changefreq: normalizeChangefreq(
        article.seo_meta?.sitemap_changefreq || article.changefreq,
      ),
      priority: clampPriority(
        article.seo_meta?.sitemap_priority ?? article.priority,
        0.8,
      ),
      ...(imgUrl
        ? {
            images: [
              {
                loc: imgUrl,
                title: article.title || slug,
                ...(article.seo_meta?.og_image_alt
                  ? { caption: article.seo_meta.og_image_alt }
                  : {}),
              },
            ],
          }
        : {}),
    });
  }

  const xml = buildUrlSetXml(entries);

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0, must-revalidate',
    },
  });
}
