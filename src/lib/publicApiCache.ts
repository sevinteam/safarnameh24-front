export async function fetchWithTransientRetry(
  input: RequestInfo | URL,
  init?: RequestInit,
  retries = 1,
  backoffMs = 150,
): Promise<Response> {
  let attempt = 0;
  while (true) {
    try {
      const res = await fetch(input, init);
      if (res.ok || attempt >= retries || res.status === 404) {
        return res;
      }
      attempt++;
      await new Promise((r) => setTimeout(r, backoffMs * attempt));
    } catch (err) {
      if (attempt >= retries) {
        throw err;
      }
      attempt++;
      await new Promise((r) => setTimeout(r, backoffMs * attempt));
    }
  }
}

type CachedApiResponse = {
  bodyText: string;
  contentType: string;
  status: number;
  fetchedAt: number;
};

export type PublicApiCacheResult = {
  bodyText: string;
  contentType: string;
  status: number;
  cacheStatus: 'HIT' | 'STALE' | 'MISS';
};

const cacheStore = new Map<string, CachedApiResponse>();
const inFlightRequests = new Map<string, Promise<PublicApiCacheResult | null>>();

const FRESH_TTL_MS = 60 * 1000; // 1 minute
const STALE_TTL_MS = 60 * 60 * 1000; // 1 hour

const PUBLIC_CACHEABLE_PREFIXES = [
  'config/',
  'hotels/',
  'hotel/hotels/',
  'hotel/best-selling/',
  'hotel/amazing/',
  'hotel/groups/',
  'hotel/city/',
  'residence/',
  'banner/',
  'faq/',
  'blog/',
  'tourism-magazine/',
  'city/',
];

let upstreamUnreachableUntil = 0;
const UPSTREAM_UNREACHABLE_COOLDOWN_MS = 20_000;

export function isPublicCacheablePath(targetPath: string): boolean {
  if (!targetPath) return false;
  const normalized = targetPath.toLowerCase();
  return PUBLIC_CACHEABLE_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

async function fetchFromUpstream(
  targetUrl: string,
  timeoutMs = 15000,
): Promise<CachedApiResponse | null> {
  if (Date.now() < upstreamUnreachableUntil) {
    return null;
  }

  try {
    const res = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json, text/plain, */*',
        Origin: 'https://safarnameh24.com',
        Referer: 'https://safarnameh24.com/',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });

    upstreamUnreachableUntil = 0;

    if (!res.ok && res.status !== 404) {
      return null;
    }

    const bodyText = await res.text();
    const contentType = res.headers.get('content-type') || 'application/json';
    const entry: CachedApiResponse = {
      bodyText,
      contentType,
      status: res.status,
      fetchedAt: Date.now(),
    };
    cacheStore.set(targetUrl, entry);
    return entry;
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    const name = err instanceof Error ? err.name : '';
    if (
      name === 'TimeoutError' ||
      name === 'AbortError' ||
      msg.includes('timeout') ||
      msg.includes('aborted') ||
      msg.includes('fetch failed')
    ) {
      upstreamUnreachableUntil = Date.now() + UPSTREAM_UNREACHABLE_COOLDOWN_MS;
    }
    return null;
  }
}

export async function getCachedPublicApiResponse(
  targetUrl: string,
  _targetPath: string,
  timeoutMs = 15000,
): Promise<PublicApiCacheResult | null> {
  const cached = cacheStore.get(targetUrl);
  const now = Date.now();

  if (cached) {
    const age = now - cached.fetchedAt;
    if (age <= FRESH_TTL_MS) {
      return {
        bodyText: cached.bodyText,
        contentType: cached.contentType,
        status: cached.status,
        cacheStatus: 'HIT',
      };
    }

    if (age <= STALE_TTL_MS) {
      // Revalidate in background
      void fetchFromUpstream(targetUrl, timeoutMs);
      return {
        bodyText: cached.bodyText,
        contentType: cached.contentType,
        status: cached.status,
        cacheStatus: 'STALE',
      };
    }
  }

  if (Date.now() < upstreamUnreachableUntil) {
    return null;
  }

  const existingInFlight = inFlightRequests.get(targetUrl);
  if (existingInFlight) {
    return existingInFlight;
  }

  const promise: Promise<PublicApiCacheResult | null> = (async (): Promise<PublicApiCacheResult | null> => {
    try {
      const fresh = await fetchFromUpstream(targetUrl, timeoutMs);
      if (fresh) {
        return {
          bodyText: fresh.bodyText,
          contentType: fresh.contentType,
          status: fresh.status,
          cacheStatus: 'MISS',
        };
      }
      if (cached) {
        return {
          bodyText: cached.bodyText,
          contentType: cached.contentType,
          status: cached.status,
          cacheStatus: 'STALE',
        };
      }
      return null;
    } finally {
      inFlightRequests.delete(targetUrl);
    }
  })();

  inFlightRequests.set(targetUrl, promise);
  return promise;
}

const TARGET_BASE_URL = 'https://cps.safarnameh24.com/api/v1';

export async function fetchCachedPublicJson<T = any>(
  path: string,
  timeoutMs = 4500,
): Promise<T | null> {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const targetUrl = `${TARGET_BASE_URL}${cleanPath}`;
  const cleanSubPath = cleanPath.replace(/^\//, '');

  if (isPublicCacheablePath(cleanSubPath)) {
    const cached = await getCachedPublicApiResponse(
      targetUrl,
      cleanSubPath,
      timeoutMs,
    );
    if (cached && cached.bodyText) {
      try {
        return JSON.parse(cached.bodyText) as T;
      } catch {
        // Fall back to direct fetch
      }
    }
    return null;
  }

  if (Date.now() < upstreamUnreachableUntil) {
    return null;
  }

  try {
    const res = await fetch(targetUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json, text/plain, */*',
        Origin: 'https://safarnameh24.com',
        Referer: 'https://safarnameh24.com/',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });

    upstreamUnreachableUntil = 0;

    if (!res.ok) return null;
    const json = (await res.json()) as T;
    return json;
  } catch {
    upstreamUnreachableUntil = Date.now() + UPSTREAM_UNREACHABLE_COOLDOWN_MS;
    return null;
  }
}

