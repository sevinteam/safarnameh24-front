'use client';

import { useEffect, useState } from 'react';
import Image, { ImageProps } from 'next/image';

const MEDIA_ORIGIN = 'https://cps.safarnameh24.com';

export function normalizeHotelImageUrl(raw?: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('//')) {
    trimmed = `https:${trimmed}`;
  } else if (trimmed.startsWith('http://')) {
    trimmed = `https://${trimmed.slice('http://'.length)}`;
  } else if (trimmed.startsWith('/')) {
    trimmed = `${MEDIA_ORIGIN}${trimmed}`;
  } else if (!/^https:\/\//i.test(trimmed)) {
    trimmed = `${MEDIA_ORIGIN}/${trimmed.replace(/^\/+/, '')}`;
  }

  try {
    return new URL(trimmed).href;
  } catch {
    return trimmed;
  }
}

export function extractNormalizedImageList(raw: unknown): string[] {
  const obj = raw as Record<string, unknown> | null | undefined;
  const candidate = Array.isArray(raw)
    ? raw
    : Array.isArray(obj?.results)
      ? obj.results
      : Array.isArray(obj?.data)
        ? obj.data
        : Array.isArray((obj?.data as Record<string, unknown> | undefined)?.results)
          ? (obj?.data as Record<string, unknown>).results
          : [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of candidate as unknown[]) {
    const url =
      typeof item === 'string'
        ? normalizeHotelImageUrl(item)
        : normalizeHotelImageUrl(
            (item as Record<string, unknown> | null)?.image ??
              (item as Record<string, unknown> | null)?.link ??
              (item as Record<string, unknown> | null)?.url,
          );
    if (url && !seen.has(url)) {
      seen.add(url);
      result.push(url);
    }
  }

  return result;
}

type ResilientHotelImageProps = Omit<ImageProps, 'src'> & {
  src: string;
};

export function ResilientHotelImage({
  src,
  alt,
  unoptimized,
  onError,
  ...rest
}: ResilientHotelImageProps) {
  const normalizedSrc = normalizeHotelImageUrl(src) ?? src;
  const [forceUnoptimized, setForceUnoptimized] = useState(Boolean(unoptimized));

  useEffect(() => {
    setForceUnoptimized(Boolean(unoptimized));
  }, [normalizedSrc, unoptimized]);

  return (
    <Image
      {...rest}
      src={normalizedSrc}
      alt={alt}
      unoptimized={forceUnoptimized}
      onError={(e) => {
        if (!forceUnoptimized) {
          setForceUnoptimized(true);
        }
        onError?.(e);
      }}
    />
  );
}
