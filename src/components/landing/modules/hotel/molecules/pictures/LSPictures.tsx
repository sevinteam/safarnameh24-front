'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import DImageGallery from '../pictures-gallery/LSPicturesGallery';

type Props = {
  hotelSlug: string;
  hotelName?: string;
  isLoading: boolean;
  pictures: string[];
};

// --------------------------------

export default function LSPictures(props: Props) {
  const { pictures, isLoading, hotelSlug, hotelName } = props;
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
          <div className="grid grid-cols-2 gap-4">
            {pictures?.slice(1).map((picture, index) => (
              <div
                key={picture + index}
                className="bg-zinc-200 relative select-none rounded-2xl overflow-hidden"
              >
                {picture && (
                  <Image
                    fill
                    src={
                      picture.startsWith('http://')
                        ? picture.replace('http://', 'https://')
                        : picture
                    }
                    alt={
                      hotelName
                        ? `تصویر ${index + 2} ${hotelName}`
                        : `تصویر ${index + 2} هتل`
                    }
                    loading="lazy"
                    sizes="(max-width: 1280px) 50vw, 280px"
                    onClick={() => handleOpenImage(index + 1)}
                    className="object-cover cursor-pointer transition-transform duration-300 hover:scale-105"
                  />
                )}
              </div>
            ))}
          </div>

          {/* === 1*1 */}
          <div className="bg-zinc-200 relative select-none rounded-2xl overflow-hidden">
            {pictures[0] && (
              <Image
                fill
                priority
                src={
                  pictures[0].startsWith('http://')
                    ? pictures[0].replace('http://', 'https://')
                    : pictures[0]
                }
                alt={hotelName ? `تصویر اصلی ${hotelName}` : 'تصویر اصلی هتل'}
                sizes="(max-width: 1280px) 100vw, 560px"
                className="object-cover"
              />
            )}

            <DImageGallery
              hotelSlug={hotelSlug}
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
