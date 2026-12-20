import { Header } from '@/components/landing/shared/header/Header';
import { Footer } from '@/components/landing/shared/footer/Footer';
import UserAccount from '@/components/landing/shared/auth/UserAccount';
import { BottomBar } from '@/components/landing/shared/bottom-bar/BottomBar';
import { BackendConnectionGate } from '@/components/landing/shared/BackendConnectionGate';
import { Metadata } from 'next';
import { HeaderV2 } from '@/components/landing/shared/header-v2/header';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import {
  createServerQueryClient,
  prefetchLandingChrome,
} from '@/lib/landingPrefetch';

// متا دیتای عمومی برای صفحات لندینگ
export const metadata: Metadata = {
  metadataBase: new URL('https://zarvantrip.com'),
  title: {
    default: 'زروان تریپ | مرجع رزرو آنلاین هتل‌های داخلی و خارجی',
    template: '%s', // حذف پسوند تکراری زروان تریپ 
  },
  description:
    'با زروان تریپ ، بهترین هتل‌ها را با قیمت مناسب رزرو کنید. اقامتی راحت و بی‌دغدغه در هتل‌های منتخب با پشتیبانی ۲۴ ساعته.',
  keywords: [
    'رزرو هتل',
    'زروان تریپ ',
    'zarvantrip',
    'بهترین هتل ها',
    'رزرو آنلاین هتل',
  ],
  authors: [{ name: 'zarvantrip Team' }],
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: 'https://zarvantrip.com',
    languages: {
      'fa-IR': 'https://zarvantrip.com',
      'x-default': 'https://zarvantrip.com',
    },
  },
  openGraph: {
    type: 'website',
    siteName: 'zarvantrip',
    locale: 'fa_IR',
  },
};

type Props = Readonly<{
  children: React.ReactNode;
}>;

export default async function LandingLayout(props: Props) {
  const queryClient = createServerQueryClient();
  await prefetchLandingChrome(queryClient);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <UserAccount />

      <BackendConnectionGate header={<HeaderV2 />} footer={<Footer />}>
        {/* برای بهتر شدن سئو، محتوا را داخل تگ main اصلی قرار دادیم */}
        <section className="mx-5 mb-20">{props.children}</section>
      </BackendConnectionGate>
    </HydrationBoundary>
  );
}
