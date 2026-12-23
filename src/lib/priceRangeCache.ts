const TARGET_BASE_URL = 'https://cps.safarnameh24.com/api/v1';
const FRESH_TTL_MS = 10 * 60 * 1000;
const STALE_TTL_MS = 12 * 60 * 60 * 1000;
const UPSTREAM_TIMEOUT_MS = 90_000;

type CachedPriceRangeEntry = {
  bodyText: string;
  contentType: string;
  fetchedAt: number;
};

const cacheStore = new Map<string, CachedPriceRangeEntry>();
let lastKnownEntry: CachedPriceRangeEntry | null = null;
const inFlightRequests = new Map<
  string,
  Promise<CachedPriceRangeEntry | null>
>();

function formatPersianDateWithOffset(offsetDays: number): string {
  const dt = new Date(Date.now() + offsetDays * 86_400_000);
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(dt);

  const year = parts.find((p) => p.type === 'year')?.value ?? '';
  const month = parts.find((p) => p.type === 'month')?.value ?? '';
  const day = parts.find((p) => p.type === 'day')?.value ?? '';
  return `${year}-${month}-${day}`;
}

export function buildDefaultPriceRangeUrl(): string {
  const startDate = formatPersianDateWithOffset(0);
  const endDate = formatPersianDateWithOffset(1);
  const params = new URLSearchParams({
    'start-date': startDate,
    'end-date': endDate,
    passengers: '0',
  });
  return `${TARGET_BASE_URL}/hotel/hotels/price-range/?${params.toString()}`;
}

async function fetchAndCachePriceRange(
  targetUrl: string,
): Promise<CachedPriceRangeEntry | null> {
  const existing = inFlightRequests.get(targetUrl);
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    try {
      const res = await fetch(targetUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Origin: 'https://safarnameh24.com',
          Referer: 'https://safarnameh24.com/',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });

      if (!res.ok) {
        return null;
      }

      const bodyText = await res.text();
      const parsed = JSON.parse(bodyText) as {
        min_price?: unknown;
        max_price?: unknown;
        data?: { min_price?: unknown; max_price?: unknown };
      };
      const payload = parsed?.data ?? parsed;
      const minVal = Number(payload?.min_price);
      const maxVal = Number(payload?.max_price);

      if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
        return null;
      }

      const entry: CachedPriceRangeEntry = {
        bodyText,
        contentType: res.headers.get('content-type') || 'application/json',
        fetchedAt: Date.now(),
      };
      cacheStore.set(targetUrl, entry);
      lastKnownEntry = entry;
      return entry;
    } catch {
      return null;
    } finally {
      inFlightRequests.delete(targetUrl);
    }
  })();

  inFlightRequests.set(targetUrl, promise);
  return promise;
}

export async function getCachedPriceRangeResponse(
  targetUrl: string,
): Promise<CachedPriceRangeEntry | null> {
  const cached = cacheStore.get(targetUrl);
  const now = Date.now();

  if (cached) {
    const age = now - cached.fetchedAt;
    if (age <= FRESH_TTL_MS) {
      return cached;
    }
    if (age <= STALE_TTL_MS) {
      void fetchAndCachePriceRange(targetUrl);
      return cached;
    }
  }

  const fresh = await fetchAndCachePriceRange(targetUrl);
  return fresh ?? cached ?? lastKnownEntry ?? null;
}

export function warmDefaultPriceRange(): void {
  const defaultUrl = buildDefaultPriceRangeUrl();
  const cached = cacheStore.get(defaultUrl);
  if (cached && Date.now() - cached.fetchedAt <= FRESH_TTL_MS) {
    return;
  }
  void fetchAndCachePriceRange(defaultUrl);
}
