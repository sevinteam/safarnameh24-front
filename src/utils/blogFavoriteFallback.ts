'use client';

import { useSyncExternalStore } from 'react';

export type FallbackSavedArticle = {
  slug: string;
  title: string;
  summary: string;
  thumbnail: string;
  publishedDate: string;
  savedAt: string;
};

type FallbackFavoriteStore = Record<string, FallbackSavedArticle[]>;

const STORAGE_KEY = 'safarnameh24_blog_favorite_collections_v1';
const CHANGE_EVENT = 'safarnameh24-blog-favorites-changed';
const EMPTY_STORE: FallbackFavoriteStore = {};

let cachedRaw: string | null = null;
let cachedSnapshot: FallbackFavoriteStore = EMPTY_STORE;

function readStore(): FallbackFavoriteStore {
  if (typeof window === 'undefined') return EMPTY_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedSnapshot;
    }
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = EMPTY_STORE;
      return EMPTY_STORE;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      cachedSnapshot = parsed as FallbackFavoriteStore;
      return cachedSnapshot;
    }
    cachedSnapshot = EMPTY_STORE;
    return EMPTY_STORE;
  } catch {
    return EMPTY_STORE;
  }
}

function writeStore(nextStore: FallbackFavoriteStore): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = JSON.stringify(nextStore);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedSnapshot = nextStore;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

function subscribe(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function useFallbackBlogFavorites(): FallbackFavoriteStore {
  return useSyncExternalStore(subscribe, readStore, () => EMPTY_STORE);
}

export function saveFallbackArticleToCollection(
  collectionId: number | string,
  article: Omit<FallbackSavedArticle, 'savedAt'>,
): void {
  const store = readStore();
  const key = String(collectionId);
  const existing = Array.isArray(store[key]) ? store[key] : [];
  const filtered = existing.filter((item) => item.slug !== article.slug);

  const nextStore: FallbackFavoriteStore = {
    ...store,
    [key]: [
      {
        ...article,
        savedAt: new Date().toISOString(),
      },
      ...filtered,
    ],
  };

  writeStore(nextStore);
}

export function removeFallbackArticleFromCollection(
  collectionId: number | string,
  slug: string,
): void {
  const store = readStore();
  const key = String(collectionId);
  const existing = Array.isArray(store[key]) ? store[key] : [];
  const nextList = existing.filter((item) => item.slug !== slug);

  const nextStore: FallbackFavoriteStore = { ...store };
  if (nextList.length > 0) {
    nextStore[key] = nextList;
  } else {
    delete nextStore[key];
  }

  writeStore(nextStore);
}

export function removeFallbackArticleFromAllCollections(slug: string): void {
  const store = readStore();
  const nextStore: FallbackFavoriteStore = {};

  for (const [collectionKey, items] of Object.entries(store)) {
    if (!Array.isArray(items)) continue;
    const remaining = items.filter((item) => item.slug !== slug);
    if (remaining.length > 0) {
      nextStore[collectionKey] = remaining;
    }
  }

  writeStore(nextStore);
}

export function isFallbackArticleFavoritedInStore(
  store: FallbackFavoriteStore,
  slug: string,
): boolean {
  return Object.values(store).some(
    (items) => Array.isArray(items) && items.some((item) => item.slug === slug),
  );
}
