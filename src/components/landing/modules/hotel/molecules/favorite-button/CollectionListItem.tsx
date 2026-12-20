import Image from 'next/image';
import { axiosInstance } from '@/utils/axios';
import loader from '@/styles/loader.module.css';

import useCallReactions from './helpers/useCallReactions';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Gallery } from 'iconsax-react';
import {
  FallbackSavedArticle,
  saveFallbackArticleToCollection,
  useFallbackBlogFavorites,
} from '@/utils/blogFavoriteFallback';

type Props = {
  id: number;
  name: string;
  hotelId?: number;
  itemId?: number;
  itemType?: 'hotel' | 'article';
  articleMeta?: Omit<FallbackSavedArticle, 'savedAt'>;
  onSaved?: () => void;
  thumbnail: string;
  item_count: number;
  closeCollectionList: () => void;
};

// -----------------------------

export function CollectionListItem(props: Props) {
  const {
    name,
    hotelId,
    itemId,
    itemType = 'hotel',
    articleMeta,
    onSaved,
    thumbnail,
    item_count,
    id: collectionId,
    closeCollectionList,
  } = props;

  const targetId = itemId ?? hotelId;
  const queryClient = useQueryClient();
  const callReactions = useCallReactions(itemType);
  const fallbackStore = useFallbackBlogFavorites();

  const fallbackItems = fallbackStore[String(collectionId)] ?? [];
  const totalCount = (item_count || 0) + fallbackItems.length;
  const previewThumb = thumbnail || fallbackItems[0]?.thumbnail || '';

  const { mutate, status } = useMutation({
    mutationFn: async () => {
      if (
        itemType === 'article' &&
        (typeof targetId !== 'number' || !Number.isFinite(targetId)) &&
        articleMeta
      ) {
        saveFallbackArticleToCollection(collectionId, articleMeta);
        return { fallback: true };
      }

      return axiosInstance.post(`favorite/collections/${collectionId}/items/`, {
        id: targetId,
        type: itemType,
      });
    },
    onSuccess: () => {
      if (itemType === 'article') {
        queryClient.refetchQueries({ queryKey: ['article-favorite-status'] });
      } else {
        queryClient.refetchQueries({ queryKey: ['hotel-favorite-status'] });
      }
      queryClient.invalidateQueries({
        queryKey: ['hotel-favorite-collections'],
      });
      queryClient.invalidateQueries({ queryKey: ['favorites', 'collections'] });
      queryClient.invalidateQueries({ queryKey: ['favorites', 'list'] });
      onSaved?.();
      closeCollectionList();
      callReactions({ type: 'success', context: 'favorite-saved' });
    },
    onError: () => {
      callReactions({ type: 'error', context: 'favorite-saved' });
    },
  });

  return (
    <button onClick={() => mutate()} className="h-16 flex gap-4">
      <div className="relative bg-zinc-100 w-16 aspect-square flex-center overflow-hidden rounded-cs-10">
        {previewThumb ? (
          <Image
            fill
            src={previewThumb}
            alt={name ? `تصویر مجموعه ${name}` : 'تصویر مجموعه علاقه‌مندی‌ها'}
            referrerPolicy="no-referrer"
            className="full-size object-cover"
          />
        ) : (
          <Gallery size={28} className="stroke-zinc-300" />
        )}
      </div>

      <div className="text-cs85 font-semibold flex flex-col items-start justify-center gap-2">
        <span className="max-w-48 text-zinc-800 font-bold truncate">
          {name}
        </span>
        {totalCount ? (
          <div className="text-zinc-500 text-cs08 flex gap-1">
            <span>{totalCount}</span>
            <span>مورد</span>
          </div>
        ) : (
          <span className="text-zinc-500 text-cs08">لیست خالی میباشد</span>
        )}
      </div>

      <div
        className={`fixed inset-0 z-30 bg-black/10 flex-center transition-all ${status === 'pending' ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
      >
        <span className={loader.dots} style={{ scale: '1.2' }} />
      </div>
    </button>
  );
}
