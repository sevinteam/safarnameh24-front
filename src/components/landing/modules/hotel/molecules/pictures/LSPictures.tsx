'use client';

import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import DImageGallery from '../pictures-gallery/LSPicturesGallery';
import { ResilientHotelImage } from './hotelImageUtils';

type Props = {
  hotelSlug: string;
  hotelName?: string;
  cityName?: string;
  isLoading: boolean;
  pictures: string[];
};

// --------------------------------

export default function LSPictures(props: Props) {
  const { pictures, isLoading, hotelSlug, hotelName, cityName } = props;
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [selectedSlideIndex, setSelectedSlideIndex] = useState(0);

  const handleOpenImage = (slideIndex: number) => {
    setSelectedSlideIndex(slideIndex);
    setGalleryOpen(true);
  };

  const handleGalleryOpenChange = (nextOpen: boolean) => {
    setGalleryOpen(nextOpen);
    if (!nextOpen) {
      setSelectedSlideIndex(0);
    }
  };

  const thumbnails = pictures.slice(1, 5);
  const thumbGridClass =
    thumbnails.length === 1
      ? 'grid grid-cols-1 gap-4'
      : thumbnails.length === 2
        ? 'grid grid-cols-1 grid-rows-2 gap-4'
        : 'grid grid-cols-2 grid-rows-2 gap-4';

  return (
    <div className="h-96 hidden grid-cols-2 gap-6 xl:grid">
      {isLoading ? (
        <>
          <div className="grid grid-cols-2 gap-4">
            {Array(4)
              .fill(null)
              .map((_, index) => (
                <Skeleton key={index} className="rounded-2xl" />
              ))}
          </div>

          <Skeleton className="rounded-2xl" />
        </>
      ) : (
        <>
          {/* === 4*4 */}
          {thumbnails.length > 0 && (
            <div className={thumbGridClass}>
              {thumbnails.map((picture, index) => (
                <div
                  key={`${picture}-${index}`}
                  className={`bg-zinc-200 relative select-none rounded-2xl overflow-hidden ${
                    thumbnails.length === 3 && index === 2 ? 'col-span-2' : ''
                  }`}
                >
                  {picture && (
                    <ResilientHotelImage
                      fill
                      src={picture}
                      alt={
                        hotelName
                          ? `تصویر ${index + 2} ${hotelName}`
                          : `تصویر ${index + 2} هتل`
                      }
                      sizes="(max-width: 1280px) 50vw, 280px"
                      onClick={() => handleOpenImage(index + 1)}
                      className="object-cover cursor-pointer transition-transform duration-300 hover:scale-105"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* === 1*1 */}
          <div
            className={`bg-zinc-200 relative select-none rounded-2xl overflow-hidden ${
              thumbnails.length === 0 ? 'col-span-2' : ''
            }`}
          >
            {pictures[0] && (
              <ResilientHotelImage
                fill
                priority
                src={pictures[0]}
                alt={hotelName ? `تصویر اصلی ${hotelName}` : 'تصویر اصلی هتل'}
                sizes={
                  thumbnails.length === 0
                    ? '(max-width: 1280px) 100vw, 1140px'
                    : '(max-width: 1280px) 100vw, 560px'
                }
                onClick={() => handleOpenImage(0)}
                className="object-cover cursor-pointer"
              />
            )}

            <DImageGallery
              hotelSlug={hotelSlug}
              hotelName={hotelName}
              cityName={cityName}
              open={galleryOpen}
              onOpenChange={handleGalleryOpenChange}
              initialSlide={selectedSlideIndex}
            />
          </div>
        </>
      )}
    </div>
  );
}
