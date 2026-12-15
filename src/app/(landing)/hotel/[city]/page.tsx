import { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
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
  fetchCityHotelsForSeo,
  fetchCitySeoFromBackend,
  findHotelMatchBySlugOrSearch,
  resolveCitySeoData,
  safeDecode,
  toHttpsUrl,
} from '@/lib/seo';
import { warmDefaultPriceRange } from '@/lib/priceRangeCache';

type Props = {
  params: Promise<{ city: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city } = await params;
  const decodedCity = safeDecode(city).trim();
  const cityInfo = await resolveCitySeoData(decodedCity);

  if (!cityInfo) {
    const hotelMatch = await findHotelMatchBySlugOrSearch(decodedCity);
    if (hotelMatch?.name && hotelMatch?.city_slug) {
      const hotelTitle = `رزرو هتل ${hotelMatch.name} در ${hotelMatch.city_name || 'ایران'} با بهترین قیمت | ${SITE_NAME}`;
      const canonical = `${SITE_URL}/hotel/${encodeURIComponent(hotelMatch.city_slug)}/${encodeURIComponent(hotelMatch.slug)}`;
      return {
        title: hotelTitle,
        alternates: {
          canonical,
          languages: {
            'fa-IR': canonical,
            'x-default': canonical,
          },
        },
        robots: { index: false, follow: true },
      };
    }

    return {
      title: `رزرو هتل | ${SITE_NAME}`,
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const cityName = cityInfo.name;
  const backendSeo = await fetchCitySeoFromBackend(cityInfo.slug);
  const canonicalUrl =
    backendSeo?.canonical_url?.trim() ||
    `${SITE_URL}/hotel/${encodeURIComponent(cityInfo.slug)}`;
  const ogImage =
    toHttpsUrl(backendSeo?.og_image) ||
    toHttpsUrl(cityInfo.image) ||
    DEFAULT_OG_IMAGE;

  const title =
    backendSeo?.title_tag?.trim() ||
    `رزرو هتل ${cityName} با بهترین قیمت و تخفیف ویژه | ${SITE_NAME}`;
  const description =
    backendSeo?.description?.trim() ||
    cityInfo.seoMeta?.description.slice(0, 160) ||
    `مقایسه قیمت، تصاویر و نظرات مسافران بهترین هتل‌های ${cityName} و رزرو آنلاین با تضمین بهترین قیمت و صدور آنی واچر در ${SITE_NAME}.`;
  const ogTitle = backendSeo?.og_title?.trim() || title;
  const ogDescription = backendSeo?.og_description?.trim() || description;
  const shouldIndex = !backendSeo?.no_index;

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

  return {
    title,
    description,
    keywords: Array.from(
      new Set([
        ...backendKeywords,
        ...backendTagKeywords,
        `رزرو هتل ${cityName}`,
        `رزرو هتل در ${cityName}`,
        `هتل های ${cityName}`,
        `بهترین هتل های ${cityName}`,
        `قیمت هتل ${cityName}`,
        `رزرو آنلاین هتل ${cityName}`,
        ...(cityName === 'تهران'
          ? [
              'رزرو هتل اسپیناس پالاس در تهران',
              'رزرو هتل اسپیناس در تهران',
              'اسپیناس پالاس تهران',
            ]
          : []),
        'رزرو هتل',
        SITE_NAME,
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
      follow: shouldIndex,
      googleBot: {
        index: shouldIndex,
        follow: shouldIndex,
        'max-video-preview': -1,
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
          alt: `رزرو هتل ${cityName} - ${SITE_NAME}`,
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

export default async function CityHotelsPage({ params }: Props) {
  warmDefaultPriceRange();
  const { city } = await params;
  const decodedCity = safeDecode(city).trim();
  const cityInfo = await resolveCitySeoData(decodedCity);

  if (!cityInfo) {
    const hotelMatch = await findHotelMatchBySlugOrSearch(decodedCity);
    if (hotelMatch?.city_slug) {
      permanentRedirect(
        `/hotel/${encodeURIComponent(hotelMatch.city_slug)}/${encodeURIComponent(hotelMatch.slug)}`,
      );
    }
    notFound();
  }

  // Canonicalize Persian / uppercase URLs like /hotel/تهران to /hotel/tehran
  if (decodedCity.toLowerCase() !== cityInfo.slug.toLowerCase()) {
    permanentRedirect(`/hotel/${encodeURIComponent(cityInfo.slug)}`);
  }

  const [cityHotels, allCities, backendSeo] = await Promise.all([
    fetchCityHotelsForSeo(cityInfo.name, cityInfo.slug),
    fetchAllCitiesForSeo(),
    fetchCitySeoFromBackend(cityInfo.slug),
  ]);

  const canonicalUrl =
    backendSeo?.canonical_url?.trim() ||
    `${SITE_URL}/hotel/${encodeURIComponent(cityInfo.slug)}`;
  const pageHeading =
    backendSeo?.intro_title?.trim() || `رزرو آنلاین هتل‌های ${cityInfo.name}`;
  const faqs =
    Array.isArray(backendSeo?.faqs) && backendSeo.faqs.length > 0
      ? backendSeo.faqs.filter((f) => Boolean(f?.question && f?.answer))
      : cityInfo.seoMeta?.faqs ?? [];

  const schemaHotels =
    Array.isArray(backendSeo?.featured_hotels) &&
    backendSeo.featured_hotels.length > 0
      ? backendSeo.featured_hotels
          .map((item) => {
            const targetCitySlug =
              item.city_slug || item.city?.slug || cityInfo.slug;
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
              (item.name ? `رزرو هتل ${item.name} در ${cityInfo.name}` : '');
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
      : cityHotels.slice(0, 15).map((item) => ({
          name: `رزرو هتل ${item.name} در ${cityInfo.name}`,
          url: `${SITE_URL}/hotel/${encodeURIComponent(item.city?.slug || cityInfo.slug)}/${encodeURIComponent(item.slug)}`,
          image: toHttpsUrl(item.main_image),
        }));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${canonicalUrl}#collection`,
        url: canonicalUrl,
        name: pageHeading,
        description:
          backendSeo?.description?.trim() ||
          backendSeo?.intro_description?.trim() ||
          cityInfo.seoMeta?.description ||
          `رزرو آنلاین هتل در ${cityInfo.name} با بهترین قیمت در ${SITE_NAME}`,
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
          {
            '@type': 'ListItem',
            position: 3,
            name: `رزرو هتل ${cityInfo.name}`,
            item: canonicalUrl,
          },
        ],
      },
      ...(schemaHotels.length > 0
        ? [
            {
              '@type': 'ItemList',
              name: `هتل‌های ${cityInfo.name}`,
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
        {/* SEO Breadcrumb & Semantic H1 */}
        <div className="mb-4">
          <nav
            aria-label="مسیر صفحه"
            className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-zinc-500"
          >
            <Link href="/" className="hover:text-cs-blue transition-colors">
              خانه
            </Link>
            <ChevronLeft className="size-3.5 text-zinc-400" />
            <Link href="/hotel" className="hover:text-cs-blue transition-colors">
              رزرو هتل
            </Link>
            <ChevronLeft className="size-3.5 text-zinc-400" />
            <span className="text-zinc-800 font-bold">
              رزرو هتل {cityInfo.name}
            </span>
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
          cityName={cityInfo.name}
          citySlug={cityInfo.slug}
          seoMeta={cityInfo.seoMeta}
          backendSeo={backendSeo}
          hotels={cityHotels}
          cities={allCities}
        />
      </main>
    </>
  );
}
