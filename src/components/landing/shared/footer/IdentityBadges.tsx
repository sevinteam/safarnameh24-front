'use client';

import Link from 'next/link';
import Image from 'next/image';

import { useQuery } from '@tanstack/react-query';
import { generalInstance } from '@/utils/services';
import { Skeleton } from '@/components/ui/skeleton';

type License = {
  link: string;
  image: string;
};

type Enamad = {
  code: string;
};

type ApiResponse = [{ data: License[] }, { data: Enamad }];

// ----------------------------------------

export default function IdentityBadges() {
  const licesnsesQuery = useQuery<any>({
    queryKey: ["licenses"],
    queryFn: async () => {
      const response = await generalInstance.get('/config/licenses/');

      return response.data; // Data array in api response
    }
  });

  const enamadQuery = useQuery<Enamad>({
    queryKey: ["enamad"],
    enabled: !licesnsesQuery.isPending && licesnsesQuery.data && !licesnsesQuery.isError,
    queryFn: async () => {
      const response = await generalInstance.get('/config/enamad/');

      return response.data; // Data object in api response
    }
  });

  const licenses = Array.isArray(licesnsesQuery.data?.data)
    ? licesnsesQuery.data.data
    : Array.isArray(licesnsesQuery.data)
      ? licesnsesQuery.data
      : [];

  const pending =
    licesnsesQuery.isPending ||
    (!licesnsesQuery.isError && Boolean(licesnsesQuery.data) && enamadQuery.isPending);
  const isError = licesnsesQuery.isError || enamadQuery.isError;
  const success = !pending && !isError && licenses.length > 0 && enamadQuery.data;

  if (pending) {
    return (
      <div className="w-full h-28 mt-4 mb-2 flex gap-4">
        {Array(3)
          .fill(null)
          .map((_, index) => (
            <Skeleton key={index} className="flex-1" />
          ))}
      </div>

    );
  } else if (success) {
    return (
      <div className="w-full mt-4 mb-2 grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-4 lg:grid-cols-3">
        {licenses.map(
          (badge: License, index: number) => (
            <div
              key={index}
              className="bg-zinc-100 h-28 p-4 flex-center overflow-hidden rounded-cs-10"
            >
              <Image
                width={128}
                height={128}
                loading="lazy"
                quality={75}
                sizes="128px"
                src={
                  badge.image.startsWith('http://')
                    ? badge.image.replace('http://', 'https://')
                    : badge.image
                }
                alt="identity-badge"
                referrerPolicy="no-referrer"
                className="full-size object-contain"
              />
            </div>
          ),
        )}
        <div
          dangerouslySetInnerHTML={{ __html: enamadQuery.data.code }}
        />
      </div>
    );
  } else {
    return false;
  }
}
