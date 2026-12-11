'use client';

type Listener = () => void;

let backendDown = false;
let consecutiveFailures = 0;
let lastSuccessAt = 0;
const listeners = new Set<Listener>();

const CRITICAL_PATH_PREFIXES = [
  '/config/coming-soon',
  '/config/main',
  '/hotel/hotels/best-filter',
  '/hotel/hotels/suggested-hotels',
  '/hotel/hotels/most-visited-cities',
  '/hotel/hotels/amazing-hotels',
];

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribeBackendStatus(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getBackendStatusSnapshot(): boolean {
  return backendDown;
}

export function isBackendDownError(error: any): boolean {
  if (!error) return false;

  if (
    error?.code === 'ERR_CANCELED' ||
    error?.name === 'CanceledError' ||
    error?.__CANCEL__
  ) {
    return false;
  }

  const status = error?.response?.status;
  if (typeof status === 'number') {
    return status >= 500;
  }

  // No HTTP response means network error, timeout, DNS or server unreachable
  return true;
}

export function reportBackendSuccess(): void {
  if (typeof window === 'undefined') return;

  lastSuccessAt = Date.now();
  consecutiveFailures = 0;

  if (backendDown) {
    backendDown = false;
    notify();
  }
}

export function reportBackendFailure(error: any, url?: string): void {
  if (typeof window === 'undefined') return;
  if (!isBackendDownError(error)) return;

  consecutiveFailures += 1;

  const normalizedUrl = (url || '').toLowerCase();
  const isCritical = CRITICAL_PATH_PREFIXES.some((prefix) =>
    normalizedUrl.includes(prefix),
  );
  const noRecentSuccess = Date.now() - lastSuccessAt > 5000;

  if (
    !backendDown &&
    (consecutiveFailures >= 2 || (isCritical && noRecentSuccess))
  ) {
    backendDown = true;
    notify();
  }
}

export function markBackendDownNow(): void {
  if (typeof window === 'undefined') return;
  if (!backendDown) {
    backendDown = true;
    notify();
  }
}

export function resetBackendDownStatus(): void {
  if (typeof window === 'undefined') return;
  consecutiveFailures = 0;
  if (backendDown) {
    backendDown = false;
    notify();
  }
}
