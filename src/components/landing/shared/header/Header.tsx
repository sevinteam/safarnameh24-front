'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import MobileHeader from './MobileHeader';
import DesktopHeader from './DesktopHeader';

const TourismMagazineHeader = dynamic(
  () => import('./TourismMagazineHeader'),
);

// --------------------------------------------

export function Header() {
  const pathname = usePathname();
  const isTourismMagazine =
    pathname?.startsWith('/tourism-magazine') || pathname?.startsWith('/blog');

  if (isTourismMagazine) {
    return <TourismMagazineHeader />;
  }

  return (
    <>
      <MobileHeader />
      <DesktopHeader />
    </>
  );
}
