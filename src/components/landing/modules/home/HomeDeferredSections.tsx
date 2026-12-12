'use client';

import dynamic from 'next/dynamic';

const AdvertisingBanners = dynamic(
  () => import('./AdvertisingBanners').then((m) => m.AdvertisingBanners),
  { ssr: false },
);

const SuggestedHotels = dynamic(
  () => import('./SuggestedHotels').then((m) => m.SuggestedHotels),
  { ssr: false },
);

const MostVisitedCities = dynamic(
  () => import('./MostVisitedCities').then((m) => m.MostVisitedCities),
  { ssr: false },
);

const AmazingHotels = dynamic(
  () => import('./AmazingHotels').then((m) => m.AmazingHotels),
  { ssr: false },
);

const HotelGroups = dynamic(
  () => import('./hotel-groups').then((m) => m.HotelGroups),
  { ssr: false },
);

export function HomeDeferredSections() {
  return (
    <>
      <AdvertisingBanners />
      <SuggestedHotels />
      <MostVisitedCities />
      <AmazingHotels />
      <HotelGroups />
    </>
  );
}
