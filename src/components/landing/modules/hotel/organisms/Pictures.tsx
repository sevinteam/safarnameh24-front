'use client';

import { useMemo } from 'react';
import { THotelSlug, TGallery } from '@/types/landing';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { generalInstance } from '@/utils/services';

import SSPictures from '../molecules/pictures/SSPictures';
import LSPictures from '../molecules/pictures/LSPictures';
import {
  extractNormalizedImageList,
  normalizeHotelImageUrl,
} from '../molecules/pictures/hotelImageUtils';

type Props = THotelSlug & { hotelName?: string; cityName?: string };

// --------------------------------

export function Pictures(props: Props) {
  const { hotelSlug, hotelName, cityName } = props;
  const queryClient = useQueryClient();

  const { data: rawPictures, status: picturesStatus } = useQuery<string[]>({
    queryKey: ['hotel-pictures', hotelSlug],
    queryFn: () =>
      generalInstance(`/hotel/hotels/${hotelSlug}/images/`).then((res) =>
        extractNormalizedImageList(res.data),
      ),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const { data: gallery, status: galleryStatus } = useQuery<TGallery>({
    queryKey: ['hotel-gallery', hotelSlug],
    queryFn: () =>
      generalInstance(`/hotel/hotels/${hotelSlug}/gallery/`).then((res) =>
        Array.isArray(res.data) ? res.data : [],
      ),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const combinedPictures = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];

    const pushUrl = (url: unknown) => {
      const normalized = normalizeHotelImageUrl(url);
      if (normalized && !seen.has(normalized)) {
        seen.add(normalized);
        list.push(normalized);
      }
    };

    for (const img of extractNormalizedImageList(rawPictures)) {
      pushUrl(img);
    }

    if (list.length < 5 && Array.isArray(gallery)) {
      for (const category of gallery) {
        if (!Array.isArray(category?.images)) continue;
        for (const img of category.images) {
          pushUrl(img);
        }
      }
    }

    if (list.length === 0) {
      const introCache = queryClient.getQueryData<{
        data?: { logo_preview?: string | null; best_logo?: string | null };
      }>(['hotel-information', hotelSlug]);
      pushUrl(introCache?.data?.logo_preview);
      pushUrl(introCache?.data?.best_logo);
    }

    return list;
  }, [rawPictures, gallery, queryClient, hotelSlug]);

  const isLoading =
    combinedPictures.length === 0 &&
    (picturesStatus === 'pending' || galleryStatus === 'pending');

  if (!isLoading && combinedPictures.length === 0) return null;

  return (
    <>
      <SSPictures
        pictures={combinedPictures}
        isLoading={isLoading}
        hotelName={hotelName}
      />
      <LSPictures
        hotelSlug={hotelSlug}
        hotelName={hotelName}
        cityName={cityName}
        pictures={combinedPictures}
        isLoading={isLoading}
      />
    </>
  );
}
