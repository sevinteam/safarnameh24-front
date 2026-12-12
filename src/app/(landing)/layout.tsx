import { Header } from '@/components/landing/shared/header/Header';
import { Footer } from '@/components/landing/shared/footer/Footer';
import UserAccount from '@/components/landing/shared/auth/UserAccount';
import { BottomBar } from '@/components/landing/shared/bottom-bar/BottomBar';
import { BackendConnectionGate } from '@/components/landing/shared/BackendConnectionGate';
import { Metadata } from 'next';
import { HeaderV2 } from '@/components/landing/shared/header-v2/header';

// متا دیتای عمومی برای صفحات لندینگ
export const metadata: Metadata = {
  metadataBase: new URL('https://safarnameh24.com'),
  title: {
    default: 'سفرنامه ۲۴| مرجع رزرو آنلاین هتل‌های داخلی و خارجی',
    template: '%s', // حذف پسوند تکراری سفرنامه ۲۴
  },
  description:
    'با سفرنامه ۲۴، بهترین هتل‌ها را با قیمت مناسب رزرو کنید. اقامتی راحت و بی‌دغدغه در هتل‌های منتخب با پشتیبانی ۲۴ ساعته.',
  keywords: [
    'رزرو هتل',
    'سفرنامه ۲۴',
    'safarnameh24',
    'بهترین هتل ها',
    'رزرو آنلاین هتل',
  ],
  authors: [{ name: 'safarnameh24 Team' }],
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: 'website',
    siteName: 'safarnameh24',
    locale: 'fa_IR',
  },
};

type Props = Readonly<{
  children: React.ReactNode;
}>;

export default function LandingLayout(props: Props) {
  return (
    <>
      <UserAccount />
      <HeaderV2 />

      <div className="mx-auto max-w-screen-template">
        {/* <Header /> */}

        <BackendConnectionGate footer={<Footer />}>
          {/* برای بهتر شدن سئو، محتوا را داخل تگ main اصلی قرار دادیم */}
          <section className="mx-5 mb-20">{props.children}</section>
        </BackendConnectionGate>
      </div>
    </>
  );
}
