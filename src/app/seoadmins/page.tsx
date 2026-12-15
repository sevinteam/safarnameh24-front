import type { Metadata } from 'next';
import SeoAdminsDashboard from '@/components/seoadmins/SeoAdminsDashboard';

export const metadata: Metadata = {
  title: 'پنل تحلیل سئو | زروان تریپ',
  robots: {
    index: false,
    follow: false,
  },
};

export default function SeoAdminsPage() {
  return <SeoAdminsDashboard />;
}
