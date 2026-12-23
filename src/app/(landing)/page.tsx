import { Metadata } from 'next';
import {
  Features,
  HeroSection,
  AmazingHotels,
  SuggestedHotels,
  HotelGroups,
  FAQ,
  HomeTourismMagazine,
  HomeSeoGuide,
  MostVisitedCities,
  AdvertisingBanners,
  HomeConnectionFallback,
} from '@/components/landing/modules/home';

import StickyArea from '@/components/landing/shared/StickyArea';
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/seo';
import { HOTEL_FAQS } from '@/components/landing/modules/home/faq/constants';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import {
  createServerQueryClient,
  prefetchLandingHome,
} from '@/lib/landingPrefetch';

export const revalidate = 120;

export const metadata: Metadata = {
  title: `${SITE_NAME} | رزرو آنلاین هتل تهران، مشهد و سراسر ایران با بهترین قیمت`,
  description:
    'در سفرنامه ۲۴  بهترین هتل‌های تهران، مشهد، شیراز، اصفهان، کیش و سراسر ایران را با تضمین ارزان‌ترین قیمت، تخفیف ویژه، مشاهده عکس و نظرات مسافران و پشتیبانی ۲۴ ساعته رزرو کنید.',
  keywords: [
    'سفرنامه ۲۴ ',
    'safarnameh24',
    'رزرو هتل',
    'رزرو آنلاین هتل',
    'رزرو هتل تهران',
    'رزرو هتل مشهد',
    'رزرو هتل شیراز',
    'رزرو هتل اصفهان',
    'رزرو هتل کیش',
    'رزرو هتل اسپیناس در تهران',
    'رزرو هتل اسپیناس پالاس در تهران',
    'هتل تخفیف دار',
    'بهترین هتل ها',
    'رزرو هتل ارزان',
  ],
  alternates: {
    canonical: SITE_URL,
    languages: {
      'fa-IR': SITE_URL,
      'x-default': SITE_URL,
    },
  },
  openGraph: {
    title: `${SITE_NAME} | مرجع تخصصی رزرو آنلاین هتل‌های ایران و جهان`,
    description:
      'مقایسه قیمت، امکانات و نظرات هتل‌ها و رزرو آنلاین با واچر آنی و پشتیبانی ۲۴ ساعته در سفرنامه ۲۴ .',
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: 'fa_IR',
    type: 'website',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        alt: 'سفرنامه ۲۴  | رزرو آنلاین هتل',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} | رزرو آنلاین هتل با بهترین قیمت`,
    description:
      'رزرو سریع و مطمئن هتل‌های داخلی و خارجی با تخفیف ویژه و صدور آنی واچر در سفرنامه ۲۴ .',
    images: [DEFAULT_OG_IMAGE],
  },
};

export default async function Home() {
  const queryClient = createServerQueryClient();
  await prefetchLandingHome(queryClient);

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${SITE_URL}/#faq`,
    mainEntity: HOTEL_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <h1 className="sr-only">
        رزرو آنلاین هتل تهران، مشهد، شیراز، اصفهان، کیش و سراسر ایران با بهترین
        قیمت در سفرنامه ۲۴ 
      </h1>

      <StickyArea
        staticClassName="mt-2"
        childrenStatus={{ static: true, fixed: true }}
        searchbarStatus={{ static: true, fixed: true }}
      />

      <main className="mt-5 flex flex-col gap-16 lg:mt-0 lg:gap-20">
        <HeroSection />
        <HomeConnectionFallback />
        <AdvertisingBanners />
        <AmazingHotels />
        <MostVisitedCities />
        <SuggestedHotels />
        <Features />
        <HotelGroups />
        <HomeTourismMagazine />
        <HomeSeoGuide />
        <FAQ />
      </main>
    </HydrationBoundary>
  );
}
