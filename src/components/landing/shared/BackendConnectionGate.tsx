'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ConnectionFallbackCard } from '../modules/home/HomeConnectionFallback';
import {
  getBackendStatusSnapshot,
  isBackendDownError,
  markBackendDownNow,
  subscribeBackendStatus,
} from '@/utils/backendStatus';

type Props = {
  children: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  bottomBar?: React.ReactNode;
};

const CORE_QUERY_PREFIXES = [
  'main-configs',
  'config-banners-home',
  'suggested-hotels',
  'suggested-hotels-by-city',
  'most-visited-cities',
  'best-hotels',
  'hotel-list',
];

const BYPASS_PATHS = ['/contact-us', '/privacypolicy'];

export function BackendConnectionGate({
  children,
  header,
  footer,
  bottomBar,
}: Props) {
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const isBackendDown = useSyncExternalStore(
    subscribeBackendStatus,
    getBackendStatusSnapshot,
    () => false,
  );

  useEffect(() => {
    const evaluateCache = () => {
      const queries = queryClient.getQueryCache().getAll();
      let coreDownErrorCount = 0;

      for (const query of queries) {
        const firstKey = String(query.queryKey?.[0] ?? '');
        const isCore = CORE_QUERY_PREFIXES.some((prefix) =>
          firstKey.startsWith(prefix),
        );
        if (!isCore) continue;

        if (
          query.state.status === 'error' &&
          isBackendDownError(query.state.error)
        ) {
          coreDownErrorCount += 1;
        }
      }

      if (coreDownErrorCount >= 2) {
        markBackendDownNow();
      }
    };

    evaluateCache();
    const unsubscribe = queryClient.getQueryCache().subscribe(() => {
      evaluateCache();
    });

    return () => {
      unsubscribe();
    };
  }, [queryClient]);

  const isBypassedRoute = BYPASS_PATHS.some((path) =>
    pathname?.startsWith(path),
  );

  if (isBackendDown && !isBypassedRoute) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-screen-template items-center justify-center px-4 py-8">
        <ConnectionFallbackCard className="mt-0 lg:mt-0" />
      </main>
    );
  }

  return (
    <>
      {header}
      <div className="mx-auto max-w-screen-template">
        {children}
        {bottomBar}
        {footer}
      </div>
    </>
  );
}
