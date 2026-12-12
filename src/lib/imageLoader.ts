type ImageLoaderProps = {
  src: string;
  width: number;
  quality?: number;
};

export default function zarvanImageLoader({
  src,
  width,
}: ImageLoaderProps): string {
  if (!src || src.startsWith('data:') || src.startsWith('blob:')) {
    return src;
  }

  let normalized = src.trim();
  if (normalized.startsWith('//')) {
    normalized = `https:${normalized}`;
  } else if (/^http:\/\/(www\.)?(cps\.)?safarnameh24\.com/i.test(normalized)) {
    normalized = normalized.replace(/^http:\/\//i, 'https://');
  }

  if (normalized.startsWith('/')) {
    const sep = normalized.includes('?') ? '&' : '?';
    return `${normalized}${sep}w=${width}`;
  }

  if (normalized.includes('#')) {
    return `${normalized}&w=${width}`;
  }
  return `${normalized}#w=${width}`;
}
