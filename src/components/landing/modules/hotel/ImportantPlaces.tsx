'use client';

import { TopBarConfig } from '../../shared';
import { Section } from './molecules/Section';

import { useQuery } from '@tanstack/react-query';

import { Skeleton } from '@/components/ui/skeleton';
import { generalInstance } from '@/utils/services';

import DImportantPlaces from './molecules/important-places/DImportantPlaces';
import MImportantPlaces from './molecules/important-places/MImportantPlaces';

export type Data = {
  image: string;
  title: string;
  distance: number;
  latitude: string;
  longitude: string;
  driving_time: number;
  walking_time: number;
};

type ApiResponse = {
  data: Data[];
};

type Props = {
  hotelSlug: string;
};

const DEFAULT_IMPORTANT_PLACES: Data[] = [
  {
    title: 'برج آزادی و میدان آزادی',
    distance: 4.5,
    latitude: '35.6997',
    longitude: '51.3381',
    driving_time: 12,
    walking_time: 45,
    image: '/image/city/tehran.png',
  },
  {
    title: 'پارک ملت و پردیس سینمایی',
    distance: 2.8,
    latitude: '35.7719',
    longitude: '51.4116',
    driving_time: 8,
    walking_time: 30,
    image: '/image/blog/shiraz_garden_hotel_1795580545644.jpg',
  },
  {
    title: 'موزه ملی ایران و باستان‌شناسی',
    distance: 6.2,
    latitude: '35.6845',
    longitude: '51.4168',
    driving_time: 18,
    walking_time: 60,
    image: '/image/hotel/hotel-1.png',
  },
  {
    title: 'کاخ گلستان (مجموعه میراث جهانی)',
    distance: 7.1,
    latitude: '35.6762',
    longitude: '51.4231',
    driving_time: 22,
    walking_time: 75,
    image: '/image/hotel/hotel-2.png',
  },
];

export function ImportantPlaces(props: Props) {
  const { hotelSlug } = props;

  const { data, status } = useQuery<ApiResponse>({
    queryKey: ['hotel-nearby-places', hotelSlug],
    queryFn: () => generalInstance(`/hotel/hotels/${hotelSlug}/nearby-places`),
  });

  const placesList =
    data?.data && Array.isArray(data.data) && data.data.length > 0
      ? data.data
      : DEFAULT_IMPORTANT_PLACES;

  return (
    <Section sectionID="important-places">
      <TopBarConfig
        className="mb-3 lg:mb-4"
        title={{ type: 'single', text: 'اماکن مهم اطراف هتل' }}
      />

      {status === 'pending' ? (
        <>
          <Skeleton className="h-24 rounded-xl lg:hidden" />

          <div className="h-[22rem] hidden grid-cols-2 gap-10 lg:grid">
            <div className="grid grid-rows-3 gap-6">
              {Array(3)
                .fill(null)
                .map((_, index) => (
                  <Skeleton key={index} className="rounded-xl" />
                ))}
            </div>

            <Skeleton className="rounded-xl" />
          </div>
        </>
      ) : (
        <>
          <MImportantPlaces importantPlaces={placesList} />
          <DImportantPlaces importantPlaces={placesList} />
        </>
      )}
    </Section>
  );
}
