'use client';

import { BiError } from 'react-icons/bi';
import { HotelCustomerReview, HotelReviewsAverage } from '@/types';
import { useQuery } from '@tanstack/react-query';
import { generalInstance } from '@/utils/services';
import { Skeleton } from '@/components/ui/skeleton';

type Props = {
  hotelSlug: string;
  reviews?: HotelCustomerReview[];
};
type ApiResponse = HotelReviewsAverage | { data: HotelReviewsAverage };

function getScoreLabel(score: number): string {
  if (score < 3) return 'ضعیف';
  if (score <= 4) return 'خوب';
  if (score < 5) return 'خیلی خوب';
  return 'عالی';
}

// --------------------------------------

export default function ReviewsAverage(props: Props) {
  const { hotelSlug, reviews = [] } = props;

  const { data, status } = useQuery<ApiResponse>({
    queryKey: ['hotel-comments-average', hotelSlug],
    enabled: Boolean(hotelSlug),
    queryFn: () =>
      generalInstance(`/hotel/hotels/${hotelSlug}/comments/points-summary/`),
  });

  const summary: Partial<HotelReviewsAverage> | undefined =
    data && typeof data === 'object'
      ? 'data' in data && data.data && typeof data.data === 'object'
        ? data.data
        : (data as HotelReviewsAverage)
      : undefined;

  const summaryItems = Array.isArray(summary?.items)
    ? summary.items.filter(
        (item) => item && typeof item.title === 'string' && item.title.trim(),
      )
    : [];

  const validReviewStars = reviews
    .map((r) => Number(r?.stars))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 5);

  const fallbackAverage =
    validReviewStars.length > 0
      ? Math.round(
          (validReviewStars.reduce((sum, n) => sum + n, 0) /
            validReviewStars.length) *
            10,
        ) / 10
      : 0;

  const apiAverage = Number(summary?.average_score);
  const itemsAverage =
    summaryItems.length > 0
      ? Math.round(
          (summaryItems.reduce(
            (sum, item) => sum + (Number(item.average) || 0),
            0,
          ) /
            summaryItems.length) *
            10,
        ) / 10
      : 0;

  const averageScore =
    Number.isFinite(apiAverage) && apiAverage > 0
      ? apiAverage
      : itemsAverage > 0
        ? itemsAverage
        : fallbackAverage;

  if (status === 'pending' && averageScore <= 0 && summaryItems.length === 0) {
    return <Skeleton className="h-full min-h-[18rem] w-full rounded-xl" />;
  }

  if (
    status !== 'pending' &&
    averageScore <= 0 &&
    summaryItems.length === 0 &&
    validReviewStars.length === 0
  ) {
    return (
      <div className="bg-white p-5 flex flex-col items-center justify-center gap-2 border overflow-hidden h-full rounded-xl">
        <BiError color="#666" size={40} />
        <p className="text-zinc-600 text-center text-cs85/6 font-bold">
          خطا در واکشی اطلاعات ...
        </p>
      </div>
    );
  }

  const starCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: validReviewStars.filter((n) => Math.round(n) === star).length,
  }));

  return (
    <div className="bg-white p-5 pb-8 flex flex-col border overflow-hidden h-full rounded-xl">
      {/* Rate | Comment */}
      <div className="flex-between items-center">
        <div className="text-zinc-800 text-lg font-black flex-center gap-2">
          <span>{averageScore}</span>
          <span>امتیاز</span>
        </div>

        <div
          className={`text-cs08 font-semibold px-4 py-2 rounded-md ${
            averageScore < 3
              ? 'bg-red-500/10 text-red-500'
              : 'bg-green-500/10 text-green-500'
          }`}
        >
          {getScoreLabel(averageScore)}
        </div>
      </div>

      {/* Standards or Star Distribution Fallback */}
      {summaryItems.length > 0 ? (
        <div className="mt-6 space-y-6">
          {summaryItems.map((standard, index) => {
            const avg = Number(standard.average) || 0;
            const widthPct = Math.max(0, Math.min(100, (avg / 5) * 100));
            return (
              <div key={standard.title + index} className="space-y-2.5">
                <div className="text-zinc-800 text-cs08 font-bold flex-between">
                  <span>{standard.title}</span>
                  <span>{avg}</span>
                </div>

                <div className="relative bg-zinc-200 h-[4px] overflow-hidden rounded-full">
                  <div
                    style={{ width: `${widthPct}%` }}
                    className="absolute inset-y-0 left-0 bg-cs-dark-blue rounded-full"
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {starCounts.map(({ star, count }) => {
            const widthPct =
              validReviewStars.length > 0
                ? (count / validReviewStars.length) * 100
                : 0;
            return (
              <div key={star} className="space-y-2">
                <div className="text-zinc-800 text-cs08 font-bold flex-between">
                  <span>امتیاز {star} از ۵</span>
                  <span>{count} نظر</span>
                </div>

                <div className="relative bg-zinc-200 h-[4px] overflow-hidden rounded-full">
                  <div
                    style={{ width: `${widthPct}%` }}
                    className="absolute inset-y-0 left-0 bg-cs-dark-blue rounded-full"
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
