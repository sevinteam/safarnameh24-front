import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'پنل تحلیل و پایش سئو | سفرنامه ۲۴',
  robots: {
    index: false,
    follow: false,
  },
};

export default function SeoAdminsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
