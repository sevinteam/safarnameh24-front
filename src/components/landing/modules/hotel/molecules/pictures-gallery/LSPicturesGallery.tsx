'use client';

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';

import { useMediaQuery } from '@/hooks';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { generalInstance } from '@/utils/services';

import { Swiper as SwiperType } from 'swiper/types';
import { useEffect, useRef, useState } from 'react';
import { TGallery, THotelSlug } from '@/types/landing';

import TopBar from '../../atoms/pictures-gallery/large-screen/TopBar';
import Pictures from '../../atoms/pictures-gallery/large-screen/Pictures';
import Categories from '../../atoms/pictures-gallery/large-screen/Categories';
import { extractNormalizedImageList } from '../pictures/hotelImageUtils';
import { FaRegImages } from 'react-icons/fa6';

type Props = THotelSlug & {
  hotelName?: string;
  cityName?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  initialSlide?: number;
};
type TGalleryResponse = TGallery;
type TPicturesResponse = string[];

// ---------------------------------------

export default function DImageGallery(props: Props) {
  const { hotelSlug, hotelName, cityName, open, onOpenChange, initialSlide } = props;
  const queryClient = useQueryClient();
  const introCache = queryClient.getQueryData<{
    data?: { name?: string; city_name?: string };
  }>(['hotel-information', hotelSlug]);
  const resolvedHotelName = hotelName || introCache?.data?.name;
  const resolvedCityName = cityName || introCache?.data?.city_name;

  const isControlled = open !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = isControlled ? Boolean(open) : internalOpen;

  const swiperRef = useRef<SwiperType>(null);

  const [userNavigated, setUserNavigated] = useState(false);
  const [categoryChanged, setCategoryChanged] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [categoryResetCount, setCategoryResetCount] = useState(0);
  const isDesktop = useMediaQuery('(min-width: 768px)');

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setUserNavigated(false);
      setCategoryChanged(false);
      setActiveIndex(0);
      setCategoryIndex(0);
      setCategoryResetCount(0);
    }
    if (onOpenChange) {
      onOpenChange(nextOpen);
    }
    if (!isControlled) {
      setInternalOpen(nextOpen);
    }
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

  const displayedCategory = userNavigated ? categoryIndex : 0;
  const displayedIndex = userNavigated
    ? activeIndex
    : (initialSlide ?? activeIndex);
  const currentPictures = formattedGallery?.[displayedCategory]?.images ?? [];
  const slideInitialIndex = categoryChanged ? 0 : (initialSlide ?? 0);

  const handleSetActiveIndex = (index: number) => {
    setUserNavigated(true);
    setActiveIndex(index);
  };
  const handleSetCategoryIndex = (index: number) => {
    setUserNavigated(true);
    setCategoryChanged(true);
    setCategoryIndex(index);
    setActiveIndex(0);
    setCategoryResetCount((prev) => prev + 1);
  };

  useEffect(() => {
    if (!isOpen) {
      setUserNavigated(false);
      setCategoryChanged(false);
      setActiveIndex(0);
      setCategoryIndex(0);
      setCategoryResetCount(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isDesktop && isOpen) {
      if (onOpenChange) onOpenChange(false);
      if (!isControlled) setInternalOpen(false);
    }
  }, [isDesktop, isOpen, isControlled, onOpenChange]);

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {/* === Small-Screen */}
      <DialogTrigger className="md:flex-center hidden gap-1 rounded-cs-10 bg-zinc-100 text-cs08 font-bold text-zinc-700 xl:hidden">
        تصاویر هتل
      </DialogTrigger>

      {/* === Large-Screen */}
      <DialogTrigger className="xl:flex-center absolute bottom-4 left-4 hidden h-10 gap-2 rounded-cs-10 bg-zinc-100 px-5">
        <FaRegImages className="size-5" color="#444" />
        <span className="text-cs08 font-bold">مجموعه تصاویر هتل</span>
      </DialogTrigger>

      <DialogContent className="grid h-[30rem] w-full max-w-[70%] grid-rows-[1fr_auto] gap-4 rounded-3xl p-4 lg:h-[32rem] lg:max-w-[44rem]">
        <DialogTitle className="hidden"></DialogTitle>
        <DialogDescription className="hidden"></DialogDescription>

        <div className="relative overflow-hidden rounded-2xl">
          <TopBar
            activeIndex={displayedIndex}
            categoryLength={currentPictures.length || 1}
          />

          <Pictures
            key={`${displayedCategory}-${currentPictures.length}-${categoryResetCount}`}
            ref={swiperRef}
            initialSlide={slideInitialIndex}
            setActiveIndex={handleSetActiveIndex}
            pictures={currentPictures}
            hotelName={resolvedHotelName}
            cityName={resolvedCityName}
            categoryTitle={formattedGallery?.[displayedCategory]?.title}
          />
        </div>

        <Categories
          categoryIndex={displayedCategory}
          categories={formattedGallery ?? []}
          setCategoryIndex={handleSetCategoryIndex}
          hotelName={resolvedHotelName}
          cityName={resolvedCityName}
        />
      </DialogContent>
    </Dialog>
  );
}
