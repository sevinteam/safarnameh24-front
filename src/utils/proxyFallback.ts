export const DIRECT_API_BASE_URL = 'https://cps.safarnameh24.com/api/v1';

const PROXY_COOLDOWN_MS = 60_000;

declare global {
  interface Window {
    __zarvanProxyUnreachableUntil?: number;
  }
}

function canFallbackDirect(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'safarnameh24.com' || host.endsWith('.safarnameh24.com');
}

export function isProxyUnreachable(): boolean {
  if (!canFallbackDirect()) return false;
  const until = window.__zarvanProxyUnreachableUntil ?? 0;
  return Date.now() < until;
}

export function markProxyUnreachable(ttlMs = PROXY_COOLDOWN_MS): void {
  if (!canFallbackDirect()) return;
  window.__zarvanProxyUnreachableUntil = Date.now() + ttlMs;
}

export function clearProxyUnreachable(): void {
  if (typeof window === 'undefined') return;
  window.__zarvanProxyUnreachableUntil = 0;
}

export function ensureTrailingSlash(url?: string): string | undefined {
  if (!url) return url;
  if (url.includes('?')) {
    const [path, query] = url.split('?');
    const isFile = /\.[a-zA-Z0-9]+$/.test(path);
    if (path && !isFile && !path.endsWith('/')) {
      return `${path}/?${query}`;
    }
    return url;
  }
  const isFile = /\.[a-zA-Z0-9]+$/.test(url);
  if (!isFile && !url.endsWith('/')) {
    return `${url}/`;
  }
  return url;
}

export function isProxyTimeoutOrGatewayError(error: any): boolean {
  if (!canFallbackDirect()) return false;
  const status = error?.response?.status;
  return status === 502 || status === 504;
}
