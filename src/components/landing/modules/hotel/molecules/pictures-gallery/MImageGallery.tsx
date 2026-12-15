'use client';

import {
  Sheet,
  SheetTitle,
  SheetTrigger,
  SheetContent,
  SheetDescription,
} from '@/components/ui/sheet';

import { useMediaQuery } from '@/hooks';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { generalInstance } from '@/utils/services';

import { Swiper as SwiperType } from 'swiper/types';
import { useEffect, useRef, useState } from 'react';
import { TGallery, THotelSlug } from '@/types/landing';

import TopBar from '../../atoms/pictures-gallery/small-screen/TopBar';
import Pictures from '../../atoms/pictures-gallery/small-screen/Pictures';
import Categories from '../../atoms/pictures-gallery/small-screen/Categories';
import { extractNormalizedImageList } from '../pictures/hotelImageUtils';

type Props = THotelSlug & {
  hotelName?: string;
  cityName?: string;
};
type TGalleryResponse = TGallery;
type TPicturesResponse = string[];

// --------------------------------

export default function MImageGallery(props: Props) {
  const { hotelSlug, hotelName, cityName } = props;
  const queryClient = useQueryClient();
  const introCache = queryClient.getQueryData<{
    data?: { name?: string; city_name?: string };
  }>(['hotel-information', hotelSlug]);
  const resolvedHotelName = hotelName || introCache?.data?.name;
  const resolvedCityName = cityName || introCache?.data?.city_name;

  const [isOpen, setOpen] = useState(false);
  const swiperRef = useRef<SwiperType>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [categoryResetCount, setCategoryResetCount] = useState(0);
  const isDesktop = useMediaQuery('(min-width: 768px)');

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setActiveIndex(0);
      setCategoryIndex(0);
      setCategoryResetCount(0);
    }
    setOpen(nextOpen);
  };

  const { data: gallery } = useQuery<TGalleryResponse>({
    queryKey: ['hotel-gallery', hotelSlug],
    queryFn: () =>
      generalInstance(`/hotel/hotels/${hotelSlug}/gallery/`).then((res) =>
        Array.isArray(res.data) ? res.data : [],
      ),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const { data: pictures } = useQuery<TPicturesResponse>({
    queryKey: ['hotel-pictures', hotelSlug],
    queryFn: () =>
      generalInstance(`/hotel/hotels/${hotelSlug}/images/`).then((res) =>
        extractNormalizedImageList(res.data),
      ),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const normalizedPictures = extractNormalizedImageList(pictures);
  const formattedGallery: TGalleryResponse = [
    ...(normalizedPictures.length > 0
      ? [{ title: 'پیشفرض', images: normalizedPictures }]
      : []),
    ...(gallery ?? []).map((cat) => ({
      ...cat,
      images: extractNormalizedImageList(cat?.images),
    })),
  ];

  const handleSetActiveIndex = (index: number) => setActiveIndex(index);
  const handleSetCategoryIndex = (index: number) => {
    setCategoryIndex(index);
    setActiveIndex(0);
    setCategoryResetCount((prev) => prev + 1);
  };

  useEffect(() => {
    if (isDesktop) setOpen(false);
  }, [isDesktop]);

  const currentPictures = formattedGallery?.[categoryIndex]?.images ?? [];

  return (
    <Sheet open={isOpen} onOpenChange={handleOpenChange}>
      <SheetTrigger className="rounded-cs-10 bg-zinc-100 text-cs08 font-bold text-zinc-800 md:hidden">
        تصاویر هتل
      </SheetTrigger>

      <SheetContent
        side={'left'}
        className="grid w-full grid-rows-[auto_clamp(20rem,50vw,30rem)_5rem] content-between border-none bg-[#0E0E0E] text-white"
      >
        <SheetTitle className="hidden"></SheetTitle>
        <SheetDescription className="hidden"></SheetDescription>

        <TopBar
          activeIndex={activeIndex}
          categoryLength={currentPictures.length || 1}
        />

        <div className="-mx-6 flex flex-col items-center gap-6 overflow-hidden">
          <span className="w-fit rounded-lg bg-[#181818] px-6 py-3 text-[clamp(0.8rem,2vw,0.85rem)] font-medium">
            {formattedGallery?.[categoryIndex]?.title}
          </span>

          <Pictures
            key={`${categoryIndex}-${currentPictures.length}-${categoryResetCount}`}
            ref={swiperRef}
            setActiveIndex={handleSetActiveIndex}
            pictures={currentPictures}
            hotelName={resolvedHotelName}
            cityName={resolvedCityName}
            categoryTitle={formattedGallery?.[categoryIndex]?.title}
          />
        </div>

        <Categories
          categoryIndex={categoryIndex}
          categories={formattedGallery ?? []}
          setCategoryIndex={handleSetCategoryIndex}
          hotelName={resolvedHotelName}
          cityName={resolvedCityName}
        />
      </SheetContent>
    </Sheet>
  );
}
