'use client';

import { axiosInstance } from '@/utils/axios';
import { useQuery } from '@tanstack/react-query';

import { CollectionListItem } from './CollectionListItem';
import { CollectionListLoading } from './CollectionListLoading';

import { FallbackSavedArticle } from '@/utils/blogFavoriteFallback';

type Collection = {
  id: number;
  name: string;
  thumbnail: string;
  item_count: number;
};

type ApiResponse = { data: Collection[] };

type Props = {
  hotelId?: number;
  itemId?: number;
  itemType?: 'hotel' | 'article';
  articleMeta?: Omit<FallbackSavedArticle, 'savedAt'>;
  onSaved?: () => void;
  closeCollectionList: () => void;
};

// -----------------------------

export function CollectionList(props: Props) {
  const {
    closeCollectionList,
    hotelId,
    itemId,
    itemType = 'hotel',
    articleMeta,
    onSaved,
  } = props;

  const resolvedItemId = itemId ?? hotelId;

  const { data, status } = useQuery<ApiResponse>({
    queryKey: ['hotel-favorite-collections'],
    queryFn: () => axiosInstance('/favorite/website/collections/'),
  });

  return (
    <div className="mr-6 ml-4 space-y-4 gap-4 custom-scrollbar overflow-auto md:max-h-56">
      {status === 'pending' ? (
        <CollectionListLoading />
      ) : Array.isArray(data?.data) ? (
        data.data.map((collection) => (
          <CollectionListItem
            {...collection}
            hotelId={hotelId}
            itemId={resolvedItemId}
            itemType={itemType}
            articleMeta={articleMeta}
            onSaved={onSaved}
            key={collection.id}
            closeCollectionList={closeCollectionList}
          />
        ))
      ) : null}
    </div>
  );
}
