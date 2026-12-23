import { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ChevronLeft } from 'lucide-react';
import {
  Filters,
  Setting,
  HotelList,
  AmazingHotels,
} from '@/components/landing/modules/hotels';

import StickyArea from '@/components/landing/shared/StickyArea';
import { CitySeoDirectory } from '@/components/landing/shared/CitySeoDirectory';
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  fetchAllCitiesForSeo,
  fetchBackendJson,
  fetchCityHotelsForSeo,
  fetchCitySeoFromBackend,
  resolveCitySeoData,
  toHttpsUrl,
} from '@/lib/seo';
import { warmDefaultPriceRange } from '@/lib/priceRangeCache';

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

type Props = {
  searchParams: SearchParams;
};

type HotelListItem = {
  name?: string;
  slug?: string;
  main_image?: string;
  stars?: number;
  city?: {
    name?: string;
    slug?: string;
  };
};

type BestFilterResponse = {
  count?: number;
  results?: HotelListItem[];
};

function getSingleParam(val?: string | string[]): string {
  if (Array.isArray(val)) return val[0] || '';
  return val || '';
}

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const params = await searchParams;
  const cityParam = getSingleParam(params?.city).trim();
  const lastMinute = getSingleParam(params?.['last-minute']) === 'show';
  const amazingHotels = getSingleParam(params?.['amazing-hotels']) === 'show';
  const starParam = getSingleParam(params?.star);

  const cityInfo = cityParam ? await resolveCitySeoData(cityParam) : null;
  const cityName = cityInfo?.name || '';
  const backendSeo = await fetchCitySeoFromBackend(cityInfo?.slug || 'all');

  const canonicalUrl =
    backendSeo?.canonical_url?.trim() ||
    (cityInfo?.slug
      ? `${SITE_URL}/hotel/${encodeURIComponent(cityInfo.slug)}`
      : `${SITE_URL}/hotel`);

  let title = `رزرو هتل در شهرهای ایران | لیست بهترین هتل‌ها با تخفیف | ${SITE_NAME}`;
  let description =
    'مقایسه قیمت، امکانات و نظرات مسافران بهترین هتل‌های تهران، مشهد، شیراز، اصفهان، کیش و سراسر ایران و رزرو آنلاین با تخفیف ویژه در سفرنامه ۲۴ .';

  if (backendSeo?.title_tag?.trim()) {
    title = backendSeo.title_tag.trim();
  } else if (cityName) {
    title = `رزرو هتل ${cityName} با بهترین قیمت و تخفیف ویژه | ${SITE_NAME}`;
  } else if (lastMinute) {
    title = `هتل‌های لحظه آخری با بیشترین تخفیف | ${SITE_NAME}`;
  } else if (amazingHotels) {
    title = `هتل‌های شگفت‌انگیز و منتخب سفرنامه ۲۴  | ${SITE_NAME}`;
  } else if (starParam) {
    title = `رزرو هتل‌های ${starParam} ستاره ایران و جهان | ${SITE_NAME}`;
  }

  if (backendSeo?.description?.trim()) {
    description = backendSeo.description.trim();
  } else if (cityName) {
    description = `مشاهده لیست کامل هتل‌های ${cityName} همراه با قیمت روز، تصاویر، امکانات و نظرات مسافران. رزرو آنلاین هتل در ${cityName} با پشتیبانی ۲۴ ساعته در سفرنامه ۲۴ .`;
  } else if (lastMinute) {
    description =
      'رزرو هتل‌های لحظه آخری ایران با تخفیف‌های ویژه و تایید فوری در سفرنامه ۲۴ .';
  } else if (amazingHotels) {
    description =
      'بهترین هتل‌های پیشنهادی و دارای تخفیف شگفت‌انگیز برای اقامت راحت و اقتصادی در سفرنامه ۲۴ .';
  }

  const backendKeywords = Array.isArray(backendSeo?.keywords)
    ? backendSeo.keywords
    : typeof backendSeo?.keywords === 'string'
      ? backendSeo.keywords
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean)
      : [];
  const backendTagKeywords = Array.isArray(backendSeo?.tags)
    ? backendSeo.tags
        .map((t) => (typeof t === 'string' ? t : t?.title || t?.name || ''))
        .filter(Boolean)
    : [];
  const ogImage = toHttpsUrl(backendSeo?.og_image) || DEFAULT_OG_IMAGE;
  const ogTitle = backendSeo?.og_title?.trim() || title;
  const ogDescription = backendSeo?.og_description?.trim() || description;
  const hasFilterQuery = Boolean(
    cityParam ||
      lastMinute ||
      amazingHotels ||
      starParam ||
      Object.keys(params || {}).length > 0,
  );
  const shouldIndex = !backendSeo?.no_index && !hasFilterQuery;

  return {
    title,
    description,
    keywords: Array.from(
      new Set([
        ...backendKeywords,
        ...backendTagKeywords,
        'رزرو هتل',
        'رزرو هتل تهران',
        'رزرو هتل مشهد',
        'رزرو هتل شیراز',
        'رزرو هتل اصفهان',
        'رزرو هتل کیش',
        'لیست هتل ها',
        'قیمت هتل',
        'بهترین هتل ها',
        ...(cityName
          ? [`رزرو هتل ${cityName}`, `رزرو هتل در ${cityName}`, `هتل های ${cityName}`]
          : []),
        'رزرو آنلاین هتل',
        'سفرنامه ۲۴ ',
      ]),
    ),
    alternates: {
      canonical: canonicalUrl,
      languages: {
        'fa-IR': canonicalUrl,
        'x-default': canonicalUrl,
      },
    },
    robots: {
      index: shouldIndex,
      follow: true,
      googleBot: {
        index: shouldIndex,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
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
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: ogDescription,
      images: [ogImage],
    },
  };
}

export default async function BestHotels({ searchParams }: Props) {
  warmDefaultPriceRange();
  const params = await searchParams;
  const cityParam = getSingleParam(params?.city).trim();
  const cityInfo = cityParam ? await resolveCitySeoData(cityParam) : null;
  const cityName = cityInfo?.name || '';

  const canonicalUrl = cityInfo?.slug
    ? `${SITE_URL}/hotel/${encodeURIComponent(cityInfo.slug)}`
    : `${SITE_URL}/hotel`;

  const [allCities, backendSeo, cityOrListHotels] = await Promise.all([
    fetchAllCitiesForSeo(),
    fetchCitySeoFromBackend(cityInfo?.slug || 'all'),
    cityName
      ? fetchCityHotelsForSeo(cityName, cityInfo?.slug)
      : fetchBackendJson<BestFilterResponse>(
          '/hotel/hotels/best-filter/?page=1',
          1800,
          6000,
        ).then((res) =>
          (res?.results ?? [])
            .filter((item) => Boolean(item?.slug && item?.city?.slug))
            .map((item) => ({
              name: item.name || '',
              slug: item.slug || '',
              main_image: item.main_image,
              stars: item.stars,
              city: item.city,
            })),
        ),
  ]);

  const pageHeading =
    backendSeo?.intro_title?.trim() ||
    (cityName
      ? `رزرو آنلاین هتل‌های ${cityName}`
      : 'رزرو آنلاین بهترین هتل‌های ایران و شهرهای پرطرفدار');

  const schemaHotels =
    Array.isArray(backendSeo?.featured_hotels) &&
    backendSeo.featured_hotels.length > 0
      ? backendSeo.featured_hotels
          .map((item) => {
            const targetCitySlug =
              item.city_slug || item.city?.slug || cityInfo?.slug || 'tehran';
            const rawUrl = item.link || item.url;
            const resolvedUrl = rawUrl
              ? rawUrl.startsWith('/')
                ? `${SITE_URL}${rawUrl}`
                : rawUrl
              : item.slug
                ? `${SITE_URL}/hotel/${encodeURIComponent(targetCitySlug)}/${encodeURIComponent(item.slug)}`
                : '';
            const resolvedName =
              item.title?.trim() ||
              (item.name
                ? `رزرو هتل ${item.name}${item.city_name || cityName ? ` در ${item.city_name || cityName}` : ''}`
                : '');
            if (!resolvedUrl || !resolvedName) return null;
            return {
              name: resolvedName,
              url: resolvedUrl,
              image: toHttpsUrl(item.main_image),
            };
          })
          .filter(
            (x): x is { name: string; url: string; image: string | undefined } =>
              Boolean(x),
          )
      : cityOrListHotels.slice(0, 12).map((item) => ({
          name: `هتل ${item.name}${item.city?.name ? ` ${item.city.name}` : ''}`,
          url: `${SITE_URL}/hotel/${encodeURIComponent(item.city?.slug || cityInfo?.slug || 'tehran')}/${encodeURIComponent(item.slug)}`,
          image: toHttpsUrl(item.main_image),
        }));

  const faqs = Array.isArray(backendSeo?.faqs)
    ? backendSeo.faqs.filter((f) => Boolean(f?.question && f?.answer))
    : [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${canonicalUrl}#collection`,
        url: canonicalUrl,
        name: pageHeading,
        ...(backendSeo?.description?.trim() || backendSeo?.intro_description?.trim()
          ? {
              description:
                backendSeo?.description?.trim() ||
                backendSeo?.intro_description?.trim(),
            }
          : {}),
        inLanguage: 'fa-IR',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'خانه',
            item: SITE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'رزرو هتل',
            item: `${SITE_URL}/hotel`,
          },
          ...(cityName
            ? [
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: `رزرو هتل ${cityName}`,
                  item: canonicalUrl,
                },
              ]
            : []),
        ],
      },
      ...(schemaHotels.length > 0
        ? [
            {
              '@type': 'ItemList',
              numberOfItems: schemaHotels.length,
              itemListElement: schemaHotels.map((item, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: item.name,
                url: item.url,
                ...(item.image ? { image: item.image } : {}),
              })),
            },
          ]
        : []),
      ...(faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mt-2">
        <StickyArea
          childrenStatus={{ static: true, fixed: true }}
          searchbarStatus={{ static: true, fixed: true }}
        >
          <Filters />
        </StickyArea>
      </div>

      <main className="mt-4 lg:mt-8">
        <div className="mb-4">
          <nav
            aria-label="مسیر صفحه"
            className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-zinc-500"
          >
            <Link href="/" className="hover:text-cs-blue transition-colors">
              خانه
            </Link>
            <ChevronLeft className="size-3.5 text-zinc-400" />
            {cityName ? (
              <>
                <Link href="/hotel" className="hover:text-cs-blue transition-colors">
                  رزرو هتل
                </Link>
                <ChevronLeft className="size-3.5 text-zinc-400" />
                <span className="text-zinc-800 font-bold">
                  رزرو هتل {cityName}
                </span>
              </>
            ) : (
              <span className="text-zinc-800 font-bold">رزرو هتل</span>
            )}
          </nav>

          <h1 className="sr-only">{pageHeading}</h1>
        </div>

        <Setting />

        <div className="grid gap-10 lg:mt-8 lg:grid-cols-[20rem_1fr]">
          <aside className="hidden lg:block">
            <Filters />
          </aside>

          <div className="space-y-12 lg:space-y-16">
            <Suspense
              fallback={
                <div className="space-y-4">
                  <div className="h-56 w-full animate-pulse rounded-2xl bg-zinc-200/70" />
                  <div className="h-56 w-full animate-pulse rounded-2xl bg-zinc-200/70" />
                </div>
              }
            >
              <AmazingHotels />
              <HotelList />
            </Suspense>
          </div>
        </div>

        <CitySeoDirectory
          cityName={cityName || undefined}
          citySlug={cityInfo?.slug}
          seoMeta={cityInfo?.seoMeta}
          backendSeo={backendSeo}
          hotels={cityOrListHotels}
          cities={allCities}
        />
      </main>
    </>
  );
}