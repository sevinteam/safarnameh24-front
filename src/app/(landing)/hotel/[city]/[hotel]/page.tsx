import { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { cache, Suspense } from 'react';
import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from '@tanstack/react-query';
import { ChevronLeft } from 'lucide-react';
import { hotel } from '@/constants/landing';
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  fetchBackendJson,
  safeDecode,
  toHttpsUrl,
} from '@/lib/seo';

import {
  Tags,
  Rooms,
  Pictures,
  Facilities,
  Description,
  SectionLinks,
  EssentialTips,
  ImportantPlaces,
  CustomerReviews,
  SuggestedHotels,
  AdditionalDetails,
  InitialInformation,
  RulesAndRegulations,
  FrequentlyQuestions,
} from '@/components/landing/modules/hotel';
import HotelWrapper from '@/components/landing/modules/hotel/molecules/HotelWrapper';
import StickyArea from '@/components/landing/shared/StickyArea';
import Configs from '@/components/landing/modules/hotel/Configs';
import { TopBarConfig } from '@/components/landing/shared';
import { Section } from '@/components/landing/modules/hotel/molecules/Section';
import Sharing from '@/components/landing/modules/hotel/molecules/sharing/Sharing';
import { FavoriteButton } from '@/components/landing/modules/hotel/molecules/favorite-button';
import MImageGallery from '@/components/landing/modules/hotel/molecules/pictures-gallery/MImageGallery';
import DImageGallery from '@/components/landing/modules/hotel/molecules/pictures-gallery/LSPicturesGallery';
import { ConnectionFallbackCard } from '@/components/landing/modules/home/HomeConnectionFallback';

type Props = {
  params: Promise<{
    city: string;
    hotel: string;
  }>;
};

type HotelSeoResponse = {
  title_tag?: string;
  description?: string;
  keywords?: string[] | string;
  canonical_url?: string;
  og_title?: string;
  og_description?: string;
  og_image?: string;
  no_index?: boolean;
};

type HotelIntroResponse = {
  id: number;
  name: string;
  city_name?: string;
  city_slug?: string;
  latitude?: string;
  longitude?: string;
  logo_preview?: string;
  stars?: number;
  address?: string;
  floors_count?: number;
  rooms_count?: number;
  check_in_time?: string;
  check_out_time?: string;
};

type HotelDescriptionResponse = { description?: string };
type HotelFurtherDescriptionResponse = { further_description?: string };
type HotelRulesResponse = { rules?: string; important_notes?: string };
type HotelFacilityItem = { id?: number; title: string; icon?: unknown };
type HotelFacilitiesResponse = {
  name?: string;
  facilities?: HotelFacilityItem[];
  room_facilities?: HotelFacilityItem[];
};
type HotelFaqItem = { question: string; answer: string };
type HotelCommentItem = {
  id?: number;
  first_name?: string;
  last_name?: string;
  text?: string;
  stars?: number;
  created_date?: string;
};
type HotelPointsSummary = {
  average_score?: number;
  items?: Array<{ id?: number; title: string; average: number }>;
};
type HotelTagItem = { id?: number; title: string };
type HotelRoomItem = {
  price?: {
    total_price?: number;
    total_price_discount?: number;
  };
  price_calendar?: Array<{
    price?: {
      price?: number;
      price_after_discount?: number;
    };
  }>;
};

const getHotelSeo = cache((slug: string) =>
  fetchBackendJson<HotelSeoResponse>(`/hotel/hotels/${slug}/seo/`),
);
const getHotelIntroduction = cache((slug: string) =>
  fetchBackendJson<HotelIntroResponse>(`/hotel/hotels/${slug}/introduction/`),
);
const getHotelDescription = cache((slug: string) =>
  fetchBackendJson<HotelDescriptionResponse>(
    `/hotel/hotels/${slug}/description/`,
  ),
);
const getHotelImages = cache((slug: string) =>
  fetchBackendJson<string[]>(`/hotel/hotels/${slug}/images/`, 0),
);
type HotelGalleryCategory = {
  id?: number;
  title?: string;
  images?: string[];
};
const getHotelGallery = cache((slug: string) =>
  fetchBackendJson<HotelGalleryCategory[]>(`/hotel/hotels/${slug}/gallery/`, 0),
);
const getHotelFacilities = cache((slug: string) =>
  fetchBackendJson<HotelFacilitiesResponse>(
    `/hotel/hotels/${slug}/all-facilities/`,
  ),
);
const getHotelFaqs = cache((slug: string) =>
  fetchBackendJson<HotelFaqItem[]>(`/hotel/hotels/${slug}/faq/`),
);
const getHotelComments = cache((slug: string) =>
  fetchBackendJson<HotelCommentItem[]>(`/hotel/hotels/${slug}/comments/`),
);
const getHotelPointsSummary = cache((slug: string) =>
  fetchBackendJson<HotelPointsSummary>(
    `/hotel/hotels/${slug}/comments/points-summary/`,
  ),
);
const getHotelTags = cache((slug: string) =>
  fetchBackendJson<HotelTagItem[]>(`/hotel/hotels/${slug}/tags/`),
);
const getHotelRules = cache((slug: string) =>
  fetchBackendJson<HotelRulesResponse>(`/hotel/hotels/${slug}/rules/`),
);
const getHotelNearbyPlaces = cache((slug: string) =>
  fetchBackendJson<unknown[]>(`/hotel/hotels/${slug}/nearby-places/`),
);
const getHotelFurtherDescription = cache((slug: string) =>
  fetchBackendJson<HotelFurtherDescriptionResponse>(
    `/hotel/hotels/${slug}/further-description/`,
  ),
);
const getHotelRooms = cache((slug: string) =>
  fetchBackendJson<HotelRoomItem[]>(`/hotel/hotels/${slug}/rooms/`),
);

function parseKeywords(
  seoKeywords?: string[] | string,
  tags?: HotelTagItem[] | null,
  hotelName?: string,
  cityName?: string,
): string[] {
  const fromSeo = Array.isArray(seoKeywords)
    ? seoKeywords
    : typeof seoKeywords === 'string'
      ? seoKeywords
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean)
      : [];

  const fromTags = Array.isArray(tags)
    ? tags.map((t) => t.title).filter(Boolean)
    : [];

  const contextual =
    hotelName && cityName
      ? [
          `رزرو هتل ${hotelName} در ${cityName}`,
          `رزرو هتل ${hotelName} ${cityName}`,
          `هتل ${hotelName} در ${cityName}`,
          `${hotelName} در ${cityName}`,
          `قیمت هتل ${hotelName} ${cityName}`,
        ]
      : [];

  return Array.from(new Set([...fromSeo, ...contextual, ...fromTags]));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city, hotel: hotelSlug } = await params;

  const [seo, hotelData, descriptionData, images, tags] = await Promise.all([
    getHotelSeo(hotelSlug),
    getHotelIntroduction(hotelSlug),
    getHotelDescription(hotelSlug),
    getHotelImages(hotelSlug),
    getHotelTags(hotelSlug),
  ]);

  const citySlug = hotelData?.city_slug || city;
  const canonicalUrl =
    seo?.canonical_url || `${SITE_URL}/hotel/${citySlug}/${hotelSlug}`;

  const hotelDisplayName = hotelData?.name
    ? `هتل ${hotelData.stars ? `${hotelData.stars} ستاره ` : ''}${hotelData.name}${hotelData.city_name ? ` ${hotelData.city_name}` : ''}`
    : 'هتل';

  const fallbackTitle = hotelData?.name
    ? `رزرو هتل ${hotelData.name} در ${hotelData.city_name || 'ایران'} با بهترین قیمت | ${SITE_NAME}`
    : `رزرو آنلاین هتل | ${SITE_NAME}`;
  const rawDesc =
    descriptionData?.description?.replace(/\s+/g, ' ').trim() || '';
  const fallbackDescription = hotelData?.name
    ? `رزرو آنلاین هتل ${hotelData.name} در ${hotelData.city_name || ''} (${hotelDisplayName}) با تضمین بهترین قیمت، مشاهده عکس‌ها، امکانات، نظرات مسافران و صدور آنی واچر در ${SITE_NAME}.${rawDesc ? ` ${rawDesc.slice(0, 70)}` : ''}`
    : `رزرو آنلاین هتل‌های ایران و جهان با تضمین بهترین قیمت و پشتیبانی ۲۴ ساعته در ${SITE_NAME}.`;

  const title = seo?.title_tag?.trim() || fallbackTitle;
  const description = seo?.description?.trim() || fallbackDescription;
  const ogTitle = seo?.og_title?.trim() || title;
  const ogDescription = seo?.og_description?.trim() || description;
  const ogImage =
    toHttpsUrl(seo?.og_image) ||
    toHttpsUrl(Array.isArray(images) ? images[0] : undefined) ||
    toHttpsUrl(hotelData?.logo_preview) ||
    DEFAULT_OG_IMAGE;

  const keywords = parseKeywords(
    seo?.keywords,
    tags,
    hotelData?.name,
    hotelData?.city_name,
  );
  const shouldIndex = Boolean(hotelData?.name) && !seo?.no_index;

  return {
    title,
    description,
    ...(keywords.length > 0 ? { keywords } : {}),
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
          alt: hotelDisplayName,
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

export default async function Hotel({ params }: Props) {
  const { city, hotel: hotelSlug } = await params;
  // sectionLinks will be computed dynamically after data fetching

  const [
    hotelData,
    seo,
    descriptionData,
    images,
    gallery,
    facilities,
    faqs,
    comments,
    pointsSummary,
    tags,
    rules,
    nearbyPlaces,
    furtherDescription,
    rooms,
  ] = await Promise.all([
    getHotelIntroduction(hotelSlug),
    getHotelSeo(hotelSlug),
    getHotelDescription(hotelSlug),
    getHotelImages(hotelSlug),
    getHotelGallery(hotelSlug),
    getHotelFacilities(hotelSlug),
    getHotelFaqs(hotelSlug),
    getHotelComments(hotelSlug),
    getHotelPointsSummary(hotelSlug),
    getHotelTags(hotelSlug),
    getHotelRules(hotelSlug),
    getHotelNearbyPlaces(hotelSlug),
    getHotelFurtherDescription(hotelSlug),
    getHotelRooms(hotelSlug),
  ]);

  const hasRules = Boolean(
    (typeof rules?.rules === "string" && rules.rules.trim()) ||
      (typeof rules?.important_notes === "string" && rules.important_notes.trim()),
  );
  const hasFacilities = Boolean(
    facilities &&
      ((Array.isArray(facilities.facilities) && facilities.facilities.length > 0) ||
        (Array.isArray(facilities.room_facilities) && facilities.room_facilities.length > 0)),
  );
  const hasNearbyPlaces = Boolean(
    Array.isArray(nearbyPlaces) && nearbyPlaces.length > 0,
  );
  const hasFaqs = Boolean(Array.isArray(faqs) && faqs.length > 0);

  const sectionLinks: Array<{ id: string; title: string }> = [
    ...(descriptionData?.description ? [{ id: "description", title: "توضیحات هتل" }] : []),
    { id: "rooms", title: "اتاق ها" },
    ...(hasRules ? [{ id: "rules", title: "قوانین و مقررات" }] : []),
    ...(hasFacilities ? [{ id: "facilities-services", title: "امکانات و سرویس ها" }] : []),
    ...(hasNearbyPlaces ? [{ id: "important-places", title: "اماکن اطراف" }] : []),
    ...(hasFaqs ? [{ id: "frequently-questions", title: "سوالات متداول" }] : []),
    { id: "customer-reviews", title: "دیدگاه مسافران" },
    { id: "suggested-hotels", title: "هتل های پیشنهادی" },
  ];

  if (!hotelData) {
    const mainConfig = await fetchBackendJson('/config/main', 0, 2500);
    if (!mainConfig) {
      return <ConnectionFallbackCard />;
    }
    notFound();
  }

  if (
    hotelData.city_slug &&
    safeDecode(city).trim().toLowerCase() !==
      String(hotelData.city_slug).trim().toLowerCase()
  ) {
    permanentRedirect(
      `/hotel/${encodeURIComponent(hotelData.city_slug)}/${encodeURIComponent(hotelSlug)}`,
    );
  }

  const citySlug = hotelData.city_slug || city;
  const pageUrl = `${SITE_URL}/hotel/${citySlug}/${hotelSlug}`;
  const hotelFullName = `هتل ${hotelData.name}${hotelData.city_name ? ` ${hotelData.city_name}` : ''}`;

  // Hydrate React Query cache for instant SSR HTML rendering
  const queryClient = new QueryClient();
  queryClient.setQueryData(['hotel-information', hotelSlug], {
    data: hotelData,
  });
  if (descriptionData) {
    queryClient.setQueryData(['hotel-description', hotelSlug], {
      data: descriptionData,
    });
  }
  if (Array.isArray(images) && images.length > 0) {
    queryClient.setQueryData(['hotel-pictures', hotelSlug], images);
  }
  if (Array.isArray(gallery)) {
    queryClient.setQueryData(['hotel-gallery', hotelSlug], gallery);
  }
  if (facilities) {
    queryClient.setQueryData(['hotel-services', hotelSlug], {
      data: facilities,
    });
  }
  if (Array.isArray(faqs)) {
    queryClient.setQueryData(['hotel-faqs', hotelSlug], { data: faqs });
  }
  if (Array.isArray(comments)) {
    queryClient.setQueryData(['hotel-comments-list', hotelSlug], {
      data: comments,
    });
  }
  if (pointsSummary) {
    queryClient.setQueryData(['hotel-comments-average', hotelSlug], {
      data: pointsSummary,
    });
  }
  if (Array.isArray(tags)) {
    queryClient.setQueryData(['hotel-tags', hotelSlug], { data: tags });
  }
  if (rules) {
    queryClient.setQueryData(['hotel-rules', hotelSlug], { data: rules });
  }
  if (Array.isArray(nearbyPlaces)) {
    queryClient.setQueryData(['hotel-nearby-places', hotelSlug], {
      data: nearbyPlaces,
    });
  }
  if (furtherDescription) {
    queryClient.setQueryData(['hotel-further-description', hotelSlug], {
      data: furtherDescription,
    });
  }

  const schemaImages = Array.from(
    new Set(
      [
        toHttpsUrl(seo?.og_image),
        ...(Array.isArray(images) ? images.map((img) => toHttpsUrl(img)) : []),
        toHttpsUrl(hotelData.logo_preview),
      ].filter((u): u is string => Boolean(u)),
    ),
  );

  const amenityFeatures = [
    ...(facilities?.facilities ?? []),
    ...(facilities?.room_facilities ?? []),
  ]
    .filter((f) => Boolean(f?.title))
    .slice(0, 30)
    .map((f) => ({
      '@type': 'LocationFeatureSpecification',
      name: f.title,
      value: true,
    }));

  const nightlyPricesToman = Array.isArray(rooms)
    ? rooms
        .flatMap((room) =>
          (room.price_calendar ?? []).map(
            (cal) => cal.price?.price_after_discount || cal.price?.price || 0,
          ),
        )
        .filter((p) => typeof p === 'number' && p > 0)
    : [];

  const minPriceIrr =
    nightlyPricesToman.length > 0
      ? Math.min(...nightlyPricesToman) * 10
      : undefined;
  const maxPriceIrr =
    nightlyPricesToman.length > 0
      ? Math.max(...nightlyPricesToman) * 10
      : undefined;

  const validComments = Array.isArray(comments)
    ? comments.filter((c) => Boolean(c?.text && c?.stars))
    : [];

  const hasValidRating =
    typeof pointsSummary?.average_score === 'number' &&
    pointsSummary.average_score > 0;

  const latNum = Number(hotelData.latitude);
  const lngNum = Number(hotelData.longitude);
  const hasGeo =
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum) &&
    latNum !== 0 &&
    lngNum !== 0;

  const hotelNode: Record<string, unknown> = {
    '@type': 'Hotel',
    '@id': `${pageUrl}#hotel`,
    name: hotelFullName,
    alternateName: [
      ...(hotelData.city_name
        ? [
            `هتل ${hotelData.name} در ${hotelData.city_name}`,
            `رزرو هتل ${hotelData.name} در ${hotelData.city_name}`,
            `${hotelData.name} در ${hotelData.city_name}`,
          ]
        : []),
      `رزرو ${hotelFullName}`,
    ],
    url: pageUrl,
    description:
      seo?.description ||
      descriptionData?.description ||
      `رزرو آنلاین هتل ${hotelData.name}${hotelData.city_name ? ` در ${hotelData.city_name}` : ''} در ${SITE_NAME}`,
    ...(schemaImages.length > 0 ? { image: schemaImages } : {}),
    ...(hotelData.stars
      ? {
          starRating: {
            '@type': 'Rating',
            ratingValue: hotelData.stars,
            bestRating: 5,
          },
        }
      : {}),
    ...(hotelData.city_name
      ? {
          containedInPlace: {
            '@type': 'City',
            name: hotelData.city_name,
            url: `${SITE_URL}/hotel/${encodeURIComponent(citySlug)}`,
          },
        }
      : {}),
    potentialAction: {
      '@type': 'ReserveAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: pageUrl,
        actionPlatform: [
          'http://schema.org/DesktopWebPlatform',
          'http://schema.org/MobileWebPlatform',
        ],
      },
      result: {
        '@type': 'LodgingReservation',
        name: `رزرو ${hotelFullName}`,
      },
    },
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'IR',
      ...(hotelData.city_name
        ? {
            addressRegion: hotelData.city_name,
            addressLocality: hotelData.city_name,
          }
        : {}),
      ...(hotelData.address ? { streetAddress: hotelData.address } : {}),
    },
    ...(hasGeo
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: latNum,
            longitude: lngNum,
          },
        }
      : {}),
    ...(hotelData.check_in_time
      ? { checkinTime: hotelData.check_in_time }
      : {}),
    ...(hotelData.check_out_time
      ? { checkoutTime: hotelData.check_out_time }
      : {}),
    ...(hotelData.rooms_count ? { numberOfRooms: hotelData.rooms_count } : {}),
    ...(amenityFeatures.length > 0
      ? { amenityFeature: amenityFeatures }
      : {}),
    ...(hasValidRating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: pointsSummary!.average_score,
            bestRating: 5,
            worstRating: 1,
            reviewCount: Math.max(validComments.length, 1),
          },
        }
      : {}),
    ...(validComments.length > 0
      ? {
          review: validComments.slice(0, 10).map((c) => ({
            '@type': 'Review',
            author: {
              '@type': 'Person',
              name:
                `${c.first_name || ''} ${c.last_name || ''}`.trim() ||
                'مسافر سفرنامه ۲۴ ',
            },
            reviewRating: {
              '@type': 'Rating',
              ratingValue: c.stars,
              bestRating: 5,
              worstRating: 1,
            },
            reviewBody: c.text,
          })),
        }
      : {}),
    ...(minPriceIrr && maxPriceIrr
      ? {
          makesOffer: {
            '@type': 'AggregateOffer',
            priceCurrency: 'IRR',
            lowPrice: minPriceIrr,
            highPrice: maxPriceIrr,
            offerCount: rooms?.length || 1,
            availability: 'https://schema.org/InStock',
          },
        }
      : {}),
  };

  const breadcrumbNode = {
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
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
      ...(hotelData.city_name
        ? [
            {
              '@type': 'ListItem',
              position: 3,
              name: `رزرو هتل ${hotelData.city_name}`,
              item: `${SITE_URL}/hotel/${encodeURIComponent(citySlug)}`,
            },
          ]
        : []),
      {
        '@type': 'ListItem',
        position: hotelData.city_name ? 4 : 3,
        name: `رزرو ${hotelFullName}`,
        item: pageUrl,
      },
    ],
  };

  const faqNode =
    Array.isArray(faqs) && faqs.length > 0
      ? {
          '@type': 'FAQPage',
          '@id': `${pageUrl}#faq`,
          mainEntity: faqs
            .filter((item) => item?.question && item?.answer)
            .map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
              },
            })),
        }
      : null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [hotelNode, breadcrumbNode, ...(faqNode ? [faqNode] : [])],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <HydrationBoundary state={dehydrate(queryClient)}>
        <HotelWrapper>
          <StickyArea
            scrollFromTop={500}
            fixedClassName="pb-0"
            staticClassName="mt-5"
            childrenStatus={{ fixed: true }}
            searchbarStatus={{ static: true, fixed: true }}
          >
            <div className="-mx-5 -mt-3">
              <SectionLinks sectionList={sectionLinks} />
            </div>
          </StickyArea>

          <div className="relative mt-5 flex flex-col gap-14 lg:mt-8 lg:gap-20">
            <div className="sr-only -mb-10 flex flex-col gap-2 lg:-mb-14">
              <nav
                aria-label="مسیر صفحه"
                className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-zinc-500"
              >
                <Link href="/" className="hover:text-cs-blue transition-colors">
                  خانه
                </Link>
                <ChevronLeft className="size-3.5 text-zinc-400" />
                <Link
                  href="/hotel"
                  className="hover:text-cs-blue transition-colors"
                >
                  رزرو هتل
                </Link>
                {hotelData.city_name && (
                  <>
                    <ChevronLeft className="size-3.5 text-zinc-400" />
                    <Link
                      href={`/hotel/${encodeURIComponent(citySlug)}`}
                      className="hover:text-cs-blue transition-colors"
                    >
                      رزرو هتل {hotelData.city_name}
                    </Link>
                  </>
                )}
                <ChevronLeft className="size-3.5 text-zinc-400" />
                <span className="text-zinc-800 font-bold truncate max-w-[220px] sm:max-w-none">
                  {hotelFullName}
                </span>
              </nav>

              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-extrabold text-zinc-900 sm:text-lg lg:text-xl">
                  رزرو {hotelFullName}
                </h1>
                {Number(hotelData.stars) > 0 && (
                  <span className="rounded-lg bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 border border-amber-200/80">
                    {hotelData.stars} ستاره
                  </span>
                )}
              </div>
            </div>

            <Pictures
              hotelSlug={hotelSlug}
              hotelName={hotelData.name || hotelFullName}
              cityName={hotelData.city_name}
            />

            <div className="relative -my-8 flex h-16 gap-3 rounded-xl bg-white p-2.5 shadow-xl shadow-black/5 lg:hidden">
              <FavoriteButton hotelSlug={hotelSlug} />
              <div className="grid flex-1 grid-cols-2 gap-3 sm:mr-auto sm:w-60 sm:flex-none">
                <Sharing />
                <MImageGallery
                  hotelSlug={hotelSlug}
                  hotelName={hotelData.name}
                  cityName={hotelData.city_name}
                />
                <DImageGallery
                  hotelSlug={hotelSlug}
                  hotelName={hotelData.name}
                  cityName={hotelData.city_name}
                />
              </div>
            </div>

            <div className="-mx-5 -mb-6 flex h-12 items-center overflow-hidden bg-white pt-1 shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.03)] lg:hidden">
              <SectionLinks sectionList={sectionLinks} />
            </div>

            <Configs hotelSlug={hotelSlug} sectionList={sectionLinks} />

            <Section sectionID="description">
              <TopBarConfig
                className="mb-1 lg:mb-2"
                title={{ type: 'single', text: 'توضیحات هتل' }}
              />
              <div className="grid items-start gap-12 lg:grid-cols-2">
                <Description hotelSlug={hotelSlug} />
                <InitialInformation hotelSlug={hotelSlug} />
              </div>
            </Section>

            <Rooms
              hotelSlug={hotelSlug}
              hotelName={hotelData.name}
              cityName={hotelData.city_name}
            />

            <AdditionalDetails hotelSlug={hotelSlug} />

            {hasRules && (
              <Section
                sectionID="rules"
                className="grid items-start gap-8 lg:grid-cols-2"
              >
                <RulesAndRegulations hotelSlug={hotelSlug} />
                <EssentialTips hotelSlug={hotelSlug} />
              </Section>
            )}

            <Facilities hotelSlug={hotelSlug} />

            <ImportantPlaces hotelSlug={hotelSlug} />

            <FrequentlyQuestions hotelSlug={hotelSlug} />

            <Suspense
              fallback={
                <div className="h-40 w-full animate-pulse rounded-2xl bg-zinc-100" />
              }
            >
              <CustomerReviews hotelSlug={hotelSlug} />
            </Suspense>

            <Tags hotelSlug={hotelSlug} />

            <Suspense
              fallback={
                <div className="h-40 w-full animate-pulse rounded-2xl bg-zinc-100" />
              }
            >
              <SuggestedHotels hotelSlug={hotelSlug} />
            </Suspense>
          </div>
        </HotelWrapper>
      </HydrationBoundary>
    </>
  );
}