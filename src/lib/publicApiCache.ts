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

const endpointCooldownUntil = new Map<string, number>();
const ENDPOINT_COOLDOWN_MS = 3_000;
const hostCooldownUntil = new Map<string, number>();
const HOST_COOLDOWN_MS =
  process.env.NODE_ENV === 'development' ? 60_000 : 15_000;

function getUrlOrigin(targetUrl: string): string {
  try {
    return new URL(targetUrl).origin;
  } catch {
    return targetUrl;
  }
}

function isHostCoolingDown(targetUrl: string): boolean {
  const until = hostCooldownUntil.get(getUrlOrigin(targetUrl)) ?? 0;
  return Date.now() < until;
}

function markHostDown(targetUrl: string): void {
  hostCooldownUntil.set(getUrlOrigin(targetUrl), Date.now() + HOST_COOLDOWN_MS);
}

function markHostUp(targetUrl: string): void {
  hostCooldownUntil.delete(getUrlOrigin(targetUrl));
}

function getEffectiveTimeout(timeoutMs: number): number {
  return process.env.NODE_ENV === 'development'
    ? Math.min(timeoutMs, 1800)
    : timeoutMs;
}

export function isPublicCacheablePath(targetPath: string): boolean {
  if (!targetPath) return false;
  const normalized = targetPath.toLowerCase();
  return PUBLIC_CACHEABLE_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

function getAlternateUrl(targetUrl: string): string | null {
  if (targetUrl.includes('cps.safarnameh24.com')) {
    return targetUrl.replace('cps.safarnameh24.com', 'cps.safarnameh24.com');
  }
  if (targetUrl.includes('cps.safarnameh24.com')) {
    return targetUrl.replace('cps.safarnameh24.com', 'cps.safarnameh24.com');
  }
  return null;
}

async function doFetch(url: string, timeoutMs: number): Promise<CachedApiResponse | null> {
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json, text/plain, */*',
      Origin: 'https://safarnameh24.com',
      Referer: 'https://safarnameh24.com/',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok && res.status !== 404) {
    return null;
  }

  const bodyText = await res.text();
  const contentType = res.headers.get('content-type') || 'application/json';
  return {
    bodyText,
    contentType,
    status: res.status,
    fetchedAt: Date.now(),
  };
}

async function fetchFromUpstream(
  targetUrl: string,
  timeoutMs = 12000,
): Promise<CachedApiResponse | null> {
  const cooldown = endpointCooldownUntil.get(targetUrl) ?? 0;
  if (Date.now() < cooldown) {
    return cacheStore.get(targetUrl) ?? null;
  }

  const effectiveTimeout = getEffectiveTimeout(timeoutMs);

  if (!isHostCoolingDown(targetUrl)) {
    try {
      const entry = await doFetch(targetUrl, effectiveTimeout);
      if (entry) {
        markHostUp(targetUrl);
        endpointCooldownUntil.delete(targetUrl);
        cacheStore.set(targetUrl, entry);
        return entry;
      }
      // HTTP response received (host is reachable)
      markHostUp(targetUrl);
    } catch {
      markHostDown(targetUrl);
    }
  }

  const altUrl = getAlternateUrl(targetUrl);
  if (altUrl && !isHostCoolingDown(altUrl)) {
    try {
      const entry = await doFetch(altUrl, Math.min(effectiveTimeout, 6000));
      if (entry) {
        markHostUp(altUrl);
        endpointCooldownUntil.delete(targetUrl);
        cacheStore.set(targetUrl, entry);
        return entry;
      }
      markHostUp(altUrl);
    } catch {
      markHostDown(altUrl);
    }
  }

  endpointCooldownUntil.set(targetUrl, Date.now() + ENDPOINT_COOLDOWN_MS);
  return cacheStore.get(targetUrl) ?? null;
}

export async function getCachedPublicApiResponse(
  targetUrl: string,
  _targetPath: string,
  timeoutMs = 12000,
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

  const cooldown = endpointCooldownUntil.get(targetUrl) ?? 0;
  if (Date.now() < cooldown && cached) {
    return {
      bodyText: cached.bodyText,
      contentType: cached.contentType,
      status: cached.status,
      cacheStatus: 'STALE',
    };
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

  const cooldown = endpointCooldownUntil.get(targetUrl) ?? 0;
  if (Date.now() < cooldown) {
    return null;
  }

  const effectiveTimeout = getEffectiveTimeout(timeoutMs);

  if (!isHostCoolingDown(targetUrl)) {
    try {
      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/json, text/plain, */*',
          Origin: 'https://safarnameh24.com',
          Referer: 'https://safarnameh24.com/',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(effectiveTimeout),
      });

      markHostUp(targetUrl);
      endpointCooldownUntil.delete(targetUrl);

      if (!res.ok) return null;
      const json = (await res.json()) as T;
      return json;
    } catch {
      markHostDown(targetUrl);
    }
  }

  const altUrl = getAlternateUrl(targetUrl);
  if (altUrl && !isHostCoolingDown(altUrl)) {
    try {
      const altRes = await fetch(altUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/json, text/plain, */*',
          Origin: 'https://safarnameh24.com',
          Referer: 'https://safarnameh24.com/',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(Math.min(effectiveTimeout, 6000)),
      });
      markHostUp(altUrl);
      if (altRes.ok) {
        endpointCooldownUntil.delete(targetUrl);
        return (await altRes.json()) as T;
      }
    } catch {
      markHostDown(altUrl);
    }
  }
  endpointCooldownUntil.set(targetUrl, Date.now() + ENDPOINT_COOLDOWN_MS);
  return null;
}

