import { NextRequest, NextResponse } from 'next/server';
import { getCachedPriceRangeResponse } from '@/lib/priceRangeCache';
import {
  fetchWithTransientRetry,
  getCachedPublicApiResponse,
  isPublicCacheablePath,
} from '@/lib/publicApiCache';

const TARGET_BASE_URL = 'https://cps.safarnameh24.com/api/v1';
const UPSTREAM_COOLDOWN_MS = 2_000;
const endpointCooldownUntil = new Map<string, number>();

function getSafeFallbackResponse(targetPath: string): NextResponse | null {
  const p = targetPath.toLowerCase().replace(/\/+$/, '');
  if (p === 'config/coming-soon') {
    return NextResponse.json(
      { data: { is_active: false }, fallback: true },
      { status: 200, headers: { 'cache-control': 'no-store' } },
    );
  }
  if (p === 'config/banners') {
    return NextResponse.json(
      { page_title: 'صفحه اصلی', banners: [], fallback: true },
      { status: 200, headers: { 'cache-control': 'no-store' } },
    );
  }
  if (
    p === 'config/header-menus' ||
    p === 'config/quick-access' ||
    p === 'config/licenses' ||
    p === 'config/social-media' ||
    p === 'hotel/cities/homepage' ||
    p === 'hotel/hotels/amazing-hotels'
  ) {
    return NextResponse.json([], {
      status: 200,
      headers: { 'cache-control': 'no-store' },
    });
  }
  if (p === 'hotels/recommended-hotels' || p === 'hotel/hotels') {
    return NextResponse.json(
      { count: 0, results: [], data: [], fallback: true },
      { status: 200, headers: { 'cache-control': 'no-store' } },
    );
  }
  if (p === 'config/main' || p === 'config/contact-info') {
    return NextResponse.json(
      { data: {}, fallback: true },
      { status: 200, headers: { 'cache-control': 'no-store' } },
    );
  }
  return null;
}

async function proxyHandler(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const resolvedParams = await params;
  const path = resolvedParams.path ? resolvedParams.path.join('/') : '';
  let search = req.nextUrl.search;

  // Always ensure trailing slash for Django API endpoints unless it is a file with extension
  const isFile = /\.[a-zA-Z0-9]+$/.test(path);
  const targetPath =
    isFile || !path ? path : path.endsWith('/') ? path : `${path}/`;

  if (targetPath === 'config/banners/' && (!search || !search.includes('path='))) {
    search = search ? `${search}&path=/` : '?path=/';
  }

  const targetUrl = `${TARGET_BASE_URL}/${targetPath}${search}`;
  const isReadOnlyMethod = req.method === 'GET' || req.method === 'HEAD';

  if (isReadOnlyMethod && Date.now() < (endpointCooldownUntil.get(targetUrl) ?? 0)) {
    const fallbackRes = getSafeFallbackResponse(targetPath);
    if (fallbackRes) return fallbackRes;
    return NextResponse.json(
      {
        error: 'Backend request timed out',
        details: 'Upstream backend temporarily unreachable',
      },
      { status: 504 },
    );
  }

  if (req.method === 'GET' && targetPath === 'hotel/hotels/price-range/') {
    const cachedEntry = await getCachedPriceRangeResponse(targetUrl);
    if (cachedEntry) {
      return new NextResponse(cachedEntry.bodyText, {
        status: 200,
        headers: {
          'content-type': cachedEntry.contentType,
          'cache-control': 'no-store',
        },
      });
    }
    return NextResponse.json(
      {
        error: 'Backend request timed out',
        details: 'Price range upstream request failed',
      },
      { status: 504 },
    );
  }

  const hasAuthHeader = Boolean(req.headers.get('authorization'));
  const isComingSoonPath = targetPath === 'config/coming-soon/';
  if (
    req.method === 'GET' &&
    !hasAuthHeader &&
    isPublicCacheablePath(targetPath)
  ) {
    const cachedPublic = await getCachedPublicApiResponse(
      targetUrl,
      targetPath,
      isComingSoonPath ? 7000 : 15000,
    );
    if (cachedPublic) {
      return new NextResponse(cachedPublic.bodyText, {
        status: cachedPublic.status,
        headers: {
          'content-type': cachedPublic.contentType,
          'cache-control':
            'public, max-age=60, s-maxage=120, stale-while-revalidate=300',
          'x-proxy-cache': cachedPublic.cacheStatus,
        },
      });
    }
    if (isComingSoonPath) {
      return NextResponse.json(
        { data: { is_active: false }, fallback: true },
        { status: 200, headers: { 'cache-control': 'no-store' } },
      );
    }
  }

  const requestHeaders = new Headers();
  const isLoginEndpoint = targetPath === 'auth/' || targetPath === 'token/';
  const excludedHeaders = new Set([
    'host',
    'connection',
    'content-length',
    'origin',
    'referer',
    'accept-encoding',
    'x-forwarded-host',
    'x-forwarded-proto',
    'x-forwarded-port',
    'forwarded',
    'x-cloud-trace-context',
    'traceparent',
    'tracestate',
    'baggage',
    'priority',
    'sec-fetch-site',
    'sec-fetch-mode',
    'sec-fetch-dest',
    'sec-fetch-user',
    'sec-ch-ua',
    'sec-ch-ua-mobile',
    'sec-ch-ua-platform',
    'x-client-data',
  ]);

  req.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (isLoginEndpoint && lower === 'cookie') {
      return;
    }
    if (!excludedHeaders.has(lower)) {
      requestHeaders.set(key, value);
    }
  });

  requestHeaders.set('origin', 'https://safarnameh24.com');
  requestHeaders.set('referer', 'https://safarnameh24.com/');

  const originHeader = req.headers.get('origin') || '';
  const refererHeader = req.headers.get('referer') || '';
  const hostHeader = req.headers.get('host') || '';
  const isHttps =
    req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() === 'https' ||
    req.nextUrl.protocol === 'https:' ||
    originHeader.startsWith('https://') ||
    refererHeader.startsWith('https://') ||
    hostHeader.endsWith('.run.app') ||
    hostHeader.endsWith('safarnameh24.com');

  let body: any = undefined;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    try {
      const buffer = await req.arrayBuffer();
      if (buffer && buffer.byteLength > 0) {
        body = buffer;
      }
    } catch {
      body = undefined;
    }
  }

  try {
    const timeoutSignal = AbortSignal.timeout(isReadOnlyMethod ? 30000 : 25000);
    const signal =
      typeof AbortSignal.any === 'function' && req.signal
        ? AbortSignal.any([req.signal, timeoutSignal])
        : timeoutSignal;

    let res: Response;
    try {
      res = await fetchWithTransientRetry(
        targetUrl,
        {
          method: req.method,
          headers: requestHeaders,
          body,
          cache: 'no-store',
          signal,
        },
        isReadOnlyMethod ? 1 : 0,
        180,
      );
    } catch (primaryErr) {
      if (isReadOnlyMethod) {
        const altUrl = targetUrl.includes('cps.safarnameh24.com')
          ? targetUrl.replace('cps.safarnameh24.com', 'cps.safarnameh24.com')
          : targetUrl.replace('cps.safarnameh24.com', 'cps.safarnameh24.com');
        res = await fetchWithTransientRetry(
          altUrl,
          {
            method: req.method,
            headers: requestHeaders,
            body,
            cache: 'no-store',
            signal: AbortSignal.timeout(8000),
          },
          0,
          100,
        );
      } else {
        throw primaryErr;
      }
    }

    endpointCooldownUntil.delete(targetUrl);

    const responseHeaders = new Headers();
    res.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (
        lower !== 'content-encoding' &&
        lower !== 'content-length' &&
        lower !== 'set-cookie'
      ) {
        responseHeaders.set(key, value);
      }
    });

    const extractedTokens: { access?: string; refresh?: string } = {};

    if (typeof (res.headers as any).getSetCookie === 'function') {
      const cookies = (res.headers as any).getSetCookie() as string[];
      for (const rawCookie of cookies) {
        // Extract cookie name/value for token endpoints so iframe environments
        // where third-party cookies are blocked can still authenticate via Bearer
        const firstPart = rawCookie.split(';')[0] || '';
        const eqIdx = firstPart.indexOf('=');
        if (eqIdx > 0) {
          const cookieName = firstPart.slice(0, eqIdx).trim().toLowerCase();
          const cookieVal = firstPart.slice(eqIdx + 1).trim();
          if (
            cookieVal &&
            (cookieName === 'access_token' || cookieName === 'access')
          ) {
            extractedTokens.access = cookieVal;
          } else if (
            cookieVal &&
            (cookieName === 'refresh_token' || cookieName === 'refresh')
          ) {
            extractedTokens.refresh = cookieVal;
          }
        }

        let rewritten = rawCookie
          .replace(/;\s*domain=[^;]*/gi, '')
          .replace(/;\s*path=[^;]*/gi, '');
        rewritten += '; Path=/';

        if (isHttps) {
          if (/;\s*samesite=/i.test(rewritten)) {
            rewritten = rewritten.replace(
              /;\s*samesite=(lax|strict|none)/gi,
              '; SameSite=None',
            );
          } else {
            rewritten += '; SameSite=None';
          }
          if (!/;\s*secure\b/i.test(rewritten)) {
            rewritten += '; Secure';
          }
        } else {
          rewritten = rewritten
            .replace(/;\s*secure\b/gi, '')
            .replace(/;\s*samesite=none/gi, '; SameSite=Lax');
        }
        responseHeaders.append('set-cookie', rewritten);
      }
    }

    const responseData = await res.arrayBuffer();

    const isTokenEndpoint =
      res.ok &&
      (targetPath === 'token/' || targetPath === 'token/refresh/');

    if (
      isTokenEndpoint &&
      (extractedTokens.access || extractedTokens.refresh)
    ) {
      const contentType = res.headers.get('content-type') || '';
      if (!contentType || contentType.includes('application/json')) {
        try {
          const text = new TextDecoder().decode(responseData);
          const parsed = text ? JSON.parse(text) : {};
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            if (extractedTokens.access && !parsed.access && !parsed.access_token) {
              parsed.access = extractedTokens.access;
            }
            if (extractedTokens.refresh && !parsed.refresh && !parsed.refresh_token) {
              parsed.refresh = extractedTokens.refresh;
            }
            if (!contentType) {
              responseHeaders.set('content-type', 'application/json; charset=utf-8');
            }
            return new NextResponse(JSON.stringify(parsed), {
              status: res.status,
              statusText: res.statusText,
              headers: responseHeaders,
            });
          }
        } catch {
          // Fall through and return raw responseData buffer
        }
      }
    }

    const bodyForResponse =
      res.status === 204 || res.status === 304 ? null : responseData;

    return new NextResponse(bodyForResponse, {
      status: res.status,
      statusText: res.statusText,
      headers: responseHeaders,
    });
  } catch (err: unknown) {
    if (
      req.signal?.aborted ||
      (err instanceof Error &&
        (err.name === 'AbortError' ||
          err.message.includes('aborted') ||
          (err as any)?.cause?.name === 'AbortError'))
    ) {
      return new NextResponse(null, { status: 499 });
    }

    const errorName = err instanceof Error ? err.name : '';
    const isTimeout =
      errorName === 'TimeoutError' ||
      errorName === 'AbortError' ||
      (err instanceof Error &&
        (err.message.includes('timeout') || err.message.includes('aborted')));

    if (isTimeout) {
      endpointCooldownUntil.set(targetUrl, Date.now() + UPSTREAM_COOLDOWN_MS);
    }

    if (isReadOnlyMethod) {
      const fallbackRes = getSafeFallbackResponse(targetPath);
      if (fallbackRes) {
        return fallbackRes;
      }
    }

    const message = err instanceof Error ? err.message : 'Network error';

    return NextResponse.json(
      {
        error: isTimeout ? 'Backend request timed out' : 'Backend proxy error',
        details: message,
      },
      { status: isTimeout ? 504 : 502 },
    );
  }
}

export const GET = proxyHandler;
export const POST = proxyHandler;
export const PUT = proxyHandler;
export const DELETE = proxyHandler;
export const PATCH = proxyHandler;
export const OPTIONS = proxyHandler;
export const HEAD = proxyHandler;
