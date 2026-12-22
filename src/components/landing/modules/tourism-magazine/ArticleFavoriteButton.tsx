'use client';

import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCheckAuth } from '@/hooks';
import { axiosInstance } from '@/utils/axios';
import { generalInstance } from '@/utils/services';
import { safeDecode } from '@/lib/seo';
import { AddCollection } from '@/components/landing/modules/hotel/molecules/favorite-button/AddCollection';
import AddCollectionButton from '@/components/landing/modules/hotel/molecules/favorite-button/AddCollectionButton';
import { AuthGuardReaction } from '@/components/landing/modules/hotel/molecules/favorite-button/AuthGuardReaction';
import { CollectionList } from '@/components/landing/modules/hotel/molecules/favorite-button/CollectionList';
import { CollectionWrapper } from '@/components/landing/modules/hotel/molecules/favorite-button/CollectionWrapper';
import { FavoriteIcon } from '@/components/landing/modules/hotel/molecules/favorite-button/FavoriteIcon';
import useCallReactions from '@/components/landing/modules/hotel/molecules/favorite-button/helpers/useCallReactions';
import {
  isFallbackArticleFavoritedInStore,
  removeFallbackArticleFromAllCollections,
  useFallbackBlogFavorites,
} from '@/utils/blogFavoriteFallback';

type Props = {
  articleId?: number;
  articleSlug: string;
  title: string;
  summary: string;
  imageUrl: string;
  dateStr?: string;
};

export default function ArticleFavoriteButton({
  articleId,
  articleSlug,
  title,
  summary,
  imageUrl,
  dateStr = '',
}: Props) {
  const [guardIsOpen, setGuardIsOpen] = useState(false);
  const [collectionsOpen, setOpenCollection] = useState(false);
  const [addCollectionOpen, setAddCollectionOpen] = useState(false);

  const queryClient = useQueryClient();
  const callReactions = useCallReactions('article');
  const fallbackStore = useFallbackBlogFavorites();

  const { isAuthenticated, loading: authLoading } = useCheckAuth();

  // Resolve backend numeric article id if not supplied from server render
  const { data: articleLookup } = useQuery<number | null>({
    enabled: Boolean(articleSlug && typeof articleId !== 'number'),
    retry: false,
    staleTime: 1000 * 60 * 10,
    queryKey: ['blog-article-id', articleSlug],
    queryFn: async () => {
      try {
        const res = await generalInstance.get(
          `/blog/articles/${encodeURIComponent(safeDecode(articleSlug))}/`,
        );
        const id = res?.data?.id;
        return typeof id === 'number' && Number.isFinite(id) ? id : null;
      } catch {
        return null;
      }
    },
  });

  const resolvedArticleId =
    typeof articleId === 'number' && Number.isFinite(articleId)
      ? articleId
      : (articleLookup ?? undefined);

  // Fetch user favorite collections (same endpoint as hotel page)
  const { data: collectionsResponse, status: collectionsStatus } = useQuery({
    enabled: isAuthenticated && !authLoading,
    retry: false,
    queryKey: ['hotel-favorite-collections'],
    queryFn: () => axiosInstance('/favorite/website/collections/'),
  });

  const collectionsList = Array.isArray(collectionsResponse?.data)
    ? collectionsResponse.data
    : [];

  // Check article favorite status on backend when numeric id exists
  const { data: favoriteStatus } = useQuery({
    enabled: Boolean(
      isAuthenticated && !authLoading && typeof resolvedArticleId === 'number',
    ),
    retry: false,
    queryKey: ['article-favorite-status', resolvedArticleId],
    queryFn: () =>
      axiosInstance(
        `/favorite/favorites/${resolvedArticleId}/status/?type=article`,
      ),
  });

  const isBackendFavorite = Boolean(favoriteStatus?.data?.is_favorited);
  const isFallbackFavorite =
    isAuthenticated &&
    isFallbackArticleFavoritedInStore(fallbackStore, articleSlug);
  const isFavorite =
    typeof resolvedArticleId === 'number'
      ? isBackendFavorite
      : isFallbackFavorite;

  const { mutate: unsaveArticle, isPending: isUnsaving } = useMutation({
    mutationFn: async () => {
      if (typeof resolvedArticleId === 'number') {
        return axiosInstance.delete(
          `favorite/items/${resolvedArticleId}/?type=article`,
        );
      }
      removeFallbackArticleFromAllCollections(articleSlug);
      return { fallback: true };
    },
    onSuccess: () => {
      callReactions({ type: 'success', context: 'favorite-unsaved' });
      queryClient.refetchQueries({ queryKey: ['article-favorite-status'] });
      queryClient.invalidateQueries({
        queryKey: ['hotel-favorite-collections'],
      });
      queryClient.invalidateQueries({ queryKey: ['favorites', 'collections'] });
      queryClient.invalidateQueries({ queryKey: ['favorites', 'list'] });
    },
    onError: () => {
      callReactions({ type: 'error', context: 'favorite-unsaved' });
    },
  });

  function handleOpenAddCollection() {
    setOpenCollection(false);
    setAddCollectionOpen(true);
  }

  function handleClick() {
    if (isUnsaving) return;

    if (!isAuthenticated) {
      setGuardIsOpen(true);
      return;
    }

    if (isFavorite) {
      unsaveArticle();
      return;
    }

    if (collectionsStatus !== 'pending' && collectionsList.length === 0) {
      setAddCollectionOpen(true);
      return;
    }

    setOpenCollection(true);
  }

  return (
    <>
      <CollectionWrapper
        open={collectionsOpen}
        onOpenChange={setOpenCollection}
      >
        <CollectionList
          itemId={resolvedArticleId}
          itemType="article"
          articleMeta={{
            slug: articleSlug,
            title,
            summary,
            thumbnail: imageUrl,
            publishedDate: dateStr || new Date().toISOString(),
          }}
          closeCollectionList={() => setOpenCollection(false)}
        />
        <AddCollectionButton openAddCollection={handleOpenAddCollection} />
      </CollectionWrapper>

      <AddCollection
        open={addCollectionOpen}
        onOpenChange={setAddCollectionOpen}
        onCreated={() => setOpenCollection(true)}
      />

      <AuthGuardReaction isOpen={guardIsOpen} setOpen={setGuardIsOpen} />

      <button
        type="button"
        onClick={handleClick}
        aria-label={isFavorite ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
        aria-pressed={isFavorite}
        className={`relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl transition-all duration-300 ease-in-out active:scale-95 ${
          isFavorite
            ? 'bg-cs-red/10'
            : 'bg-zinc-100/70 hover:bg-zinc-200/70'
        }`}
      >
        <AnimatePresence>
          {isFavorite ? (
            <FavoriteIcon key="is-favorite" color="#F30F26" />
          ) : (
            <FavoriteIcon key="not-favorite" color="#666" />
          )}
        </AnimatePresence>
      </button>
    </>
  );
}
