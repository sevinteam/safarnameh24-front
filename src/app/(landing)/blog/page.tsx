import { Metadata } from 'next';
import { Suspense } from 'react';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  fetchBackendJson,
  toHttpsUrl,
} from '@/lib/seo';
import { createServerQueryClient } from '@/lib/landingPrefetch';
import { prefetchBlogHome } from '@/lib/blogPrefetch';
import MagazineView from '@/components/landing/modules/tourism-magazine/MagazineView';
import { normalizeBlogImageUrl } from '@/components/landing/modules/tourism-magazine/blogArticlesData';

export const dynamic = 'force-dynamic';

type BlogSeoMeta = {
  title_tag?: string | null;
  description?: string | null;
  keywords?: string | null;
  canonical_url?: string | null;
  og_title?: string | null;
  og_description?: string | null;
  og_image?: string | null;
  og_image_alt?: string | null;
  twitter_title?: string | null;
  twitter_description?: string | null;
  twitter_image?: string | null;
  no_index?: boolean;
  no_follow?: boolean;
};

function parseKeywords(raw?: string | null): string[] {
  if (!raw || typeof raw !== 'string') return [];
  return Array.from(
    new Set(
      raw
        .split(/[,،\n]+/)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const seo = await fetchBackendJson<BlogSeoMeta>('/blog/seo/', 0, 2500);

  const defaultTitle = `مجله گردشگری و راهنمای سفر | ${SITE_NAME}`;
  const defaultDescription =
    'جدیدترین مقالات راهنمای سفر، معرفی هتل‌های لوکس، جاذبه‌های گردشگری شهرهای ایران و جهان و نکات کاربردی رزرو هتل در مجله گردشگری زروان تریپ .';
  const defaultKeywords = [
    'مجله گردشگری',
    'وبلاگ سفر',
    'راهنمای سفر',
    'جاذبه‌های گردشگری',
    'معرفی هتل',
    'زروان تریپ ',
  ];

  const title = seo?.title_tag?.trim() || defaultTitle;
  const description = seo?.description?.trim() || defaultDescription;
  const canonicalUrl = seo?.canonical_url?.trim() || `${SITE_URL}/blog`;
  const keywords = parseKeywords(seo?.keywords);
  const finalKeywords = keywords.length > 0 ? keywords : defaultKeywords;

  const ogTitle = seo?.og_title?.trim() || title;
  const ogDescription = seo?.og_description?.trim() || description;
  const ogImage = seo?.og_image
    ? toHttpsUrl(normalizeBlogImageUrl(seo.og_image)) || DEFAULT_OG_IMAGE
    : DEFAULT_OG_IMAGE;

  const twitterTitle = seo?.twitter_title?.trim() || ogTitle;
  const twitterDescription = seo?.twitter_description?.trim() || ogDescription;
  const twitterImage = seo?.twitter_image
    ? toHttpsUrl(normalizeBlogImageUrl(seo.twitter_image)) || ogImage
    : ogImage;

  const shouldIndex = !seo?.no_index;
  const shouldFollow = !seo?.no_follow;

  return {
    title,
    description,
    keywords: finalKeywords,
    robots: {
      index: shouldIndex,
      follow: shouldFollow,
      googleBot: {
        index: shouldIndex,
        follow: shouldFollow,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'fa-IR': canonicalUrl,
        'x-default': canonicalUrl,
      },
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonicalUrl,
      siteName: SITE_NAME,
      locale: 'fa_IR',
      type: 'website',
      images: [
        {
          url: ogImage,
          alt: seo?.og_image_alt?.trim() || `مجله گردشگری ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: twitterTitle,
      description: twitterDescription,
      images: [twitterImage],
    },
  };
}

export default async function BlogPage() {
  const queryClient = createServerQueryClient();
  const [seo] = await Promise.all([
    fetchBackendJson<BlogSeoMeta>('/blog/seo/', 0, 2500),
    prefetchBlogHome(queryClient),
  ]);
  const canonicalUrl = seo?.canonical_url?.trim() || `${SITE_URL}/blog`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Blog',
        '@id': `${canonicalUrl}#blog`,
        url: canonicalUrl,
        name: seo?.title_tag?.trim() || `مجله گردشگری ${SITE_NAME}`,
        description:
          seo?.description?.trim() ||
          'مقالات راهنمای سفر و معرفی هتل‌های ایران و جهان در مجله زروان تریپ .',
        inLanguage: 'fa-IR',
        publisher: {
          '@type': 'TravelAgency',
          name: SITE_NAME,
          url: SITE_URL,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'خانه', item: SITE_URL },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'مجله گردشگری',
            item: canonicalUrl,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <div className="w-full py-4 sm:py-6">
          <Suspense
            fallback={
              <div className="h-28 w-full animate-pulse rounded-2xl bg-zinc-100" />
            }
          >
            <MagazineView />
          </Suspense>
        </div>
      </HydrationBoundary>
    </>
  );
}
