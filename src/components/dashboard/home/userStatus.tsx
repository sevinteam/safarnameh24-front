'use client';

// Importing part
import { ICCharSuccess } from '@/components/icons/ICChartSuccess';
import { ICCup } from '@/components/icons/ICCup';
import { ICSMSTracking } from '@/components/icons/ICSMSTracking';
import { ICVerify } from '@/components/icons/ICVerify';
import { useApiQuery } from '@/hooks/dashboard/useApiQuery';
import useCustomerClubPoints from '@/hooks/dashboard/useCustomerClubPoints';
import useUserInfo from '@/hooks/dashboard/useUserInfo';
import {
  GETCurrentSubscription,
  GETReservation,
  GETReservationItem,
  GETSubscriptionChart,
  GETUserPoints,
} from '@/types/dashboard/api/get';
import { UserStatusComponentPropsType } from '@/types/dashboard/component';
import { axiosInstance } from '@/utils/axios';
import { useQuery } from '@tanstack/react-query';
import moment from 'jalali-moment';
import { ReactNode } from 'react';
import UserStatusInfo from './userStatusInfo';

// Defining some fake data to render for unrelated cards
const data = {
  ticketsCount: 110,
};

const toEnglishDigits = (str: string): string =>
  str
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));

const toDayKey = (rawDate: string): string => {
  const trimmed = toEnglishDigits(String(rawDate || '')).trim();
  const jalaliMatch = trimmed.match(/^(1[34]\d{2})[/-](\d{1,2})[/-](\d{1,2})/);
  if (jalaliMatch) {
    const m = moment(
      `${jalaliMatch[1]}/${jalaliMatch[2]}/${jalaliMatch[3]}`,
      'jYYYY/jM/jD',
    );
    if (m.isValid()) return m.format('YYYY-MM-DD');
  }
  const parsed = moment(trimmed);
  return parsed.isValid() ? parsed.format('YYYY-MM-DD') : trimmed;
};

const parsePurchaseAmount = (value: unknown): number | null => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const englishDigits = toEnglishDigits(value).replace(/[^\d]/g, '');
    if (!englishDigits) return null;
    const parsed = Number(englishDigits);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

// Creating and exporting UserStatus component as default
export default function UserStatus({
  className,
}: UserStatusComponentPropsType): ReactNode {
  const userInfo = useUserInfo();
  const { points: clubPoints } = useCustomerClubPoints();

  const pointsQuery = useApiQuery<GETUserPoints>({
    url: '/crm/customer-club/points/',
    queryKey: ['user-points'],
    options: {
      staleTime: Infinity,
    },
  });

  const subscriptionInfoQuery = useApiQuery<GETCurrentSubscription>({
    url: '/subscription/subscription-info/',
    queryKey: ['current-subscription'],
    options: {
      staleTime: 0,
      refetchOnMount: 'always',
      refetchOnWindowFocus: true,
    },
  });

  const dailyPurchasesQuery = useApiQuery<
    | GETSubscriptionChart
    | { data?: GETSubscriptionChart; results?: GETSubscriptionChart }
  >({
    url: '/subscription/daily-purchases/',
    queryKey: ['subscription-daily-purchases'],
    options: {
      staleTime: 60 * 1000,
    },
  });

  const reservationsQuery = useQuery<{
    totalCount: number;
    successfulCount: number;
    dailyCounts: { date: string; value: number }[];
    successfulDailyCounts: { date: string; value: number }[];
  }>({
    queryKey: ['user-reservations-summary-clean'],
    staleTime: 60 * 1000,
    queryFn: async () => {
      const { data: firstPage } = await axiosInstance.get<
        GETReservation | GETReservationItem[]
      >('/hotel/reservation/user-reservations/?p=1');

      let allItems: GETReservationItem[] = [];
      let totalPages = 1;
      let totalCount = 0;

      if (Array.isArray(firstPage)) {
        allItems = firstPage;
        totalCount = firstPage.length;
      } else if (firstPage && typeof firstPage === 'object') {
        if (Array.isArray(firstPage.results)) {
          allItems = [...firstPage.results];
        }
        totalPages = Number(firstPage.total_pages) || 1;
        totalCount = Number(firstPage.count) || allItems.length;
      }

      if (totalPages > 1) {
        const remainingRequests = [];
        for (let page = 2; page <= totalPages; page += 1) {
          remainingRequests.push(
            axiosInstance
              .get<GETReservation>(
                `/hotel/reservation/user-reservations/?p=${page}`,
              )
              .then((res) =>
                Array.isArray(res.data?.results) ? res.data.results : [],
              )
              .catch(() => [] as GETReservationItem[]),
          );
        }
        const restPages = await Promise.all(remainingRequests);
        for (const items of restPages) {
          allItems.push(...items);
        }
        if (allItems.length > totalCount) {
          totalCount = allItems.length;
        }
      }

      const successfulItems = allItems.filter(
        (item) =>
          String(item?.payment_status || '').toLowerCase() === 'paid' &&
          item?.cancellation_status !== 'approved',
      );

      const countsByDay = new Map<string, number>();
      for (const item of allItems) {
        if (!item?.created_at) continue;
        const key = toDayKey(item.created_at);
        if (!key) continue;
        countsByDay.set(key, (countsByDay.get(key) || 0) + 1);
      }

      const successfulCountsByDay = new Map<string, number>();
      for (const item of successfulItems) {
        if (!item?.created_at) continue;
        const key = toDayKey(item.created_at);
        if (!key) continue;
        successfulCountsByDay.set(
          key,
          (successfulCountsByDay.get(key) || 0) + 1,
        );
      }

      for (let offset = 6; offset >= 0; offset -= 1) {
        const dayKey = moment().subtract(offset, 'days').format('YYYY-MM-DD');
        if (!countsByDay.has(dayKey)) {
          countsByDay.set(dayKey, 0);
        }
        if (!successfulCountsByDay.has(dayKey)) {
          successfulCountsByDay.set(dayKey, 0);
        }
      }

      const dailyCounts = Array.from(countsByDay.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-10)
        .map(([date, value]) => ({
          date,
          value,
        }));

      const successfulDailyCounts = Array.from(
        successfulCountsByDay.entries(),
      )
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-10)
        .map(([date, value]) => ({
          date,
          value,
        }));

      return {
        totalCount,
        successfulCount: successfulItems.length,
        dailyCounts,
        successfulDailyCounts,
      };
    },
  });

  const rawDailyPurchases = dailyPurchasesQuery.data;
  const dailyPurchases = Array.isArray(rawDailyPurchases)
    ? rawDailyPurchases
    : rawDailyPurchases &&
        typeof rawDailyPurchases === 'object' &&
        'data' in rawDailyPurchases &&
        Array.isArray(rawDailyPurchases.data)
      ? rawDailyPurchases.data
      : rawDailyPurchases &&
          typeof rawDailyPurchases === 'object' &&
          'results' in rawDailyPurchases &&
          Array.isArray(rawDailyPurchases.results)
        ? rawDailyPurchases.results
        : [];

  const dailyTotalsByDay = new Map<string, number>();
  for (const item of dailyPurchases) {
    const key = toDayKey(item.date);
    const amount = Number(item.total) || 0;
    dailyTotalsByDay.set(key, (dailyTotalsByDay.get(key) || 0) + amount);
  }

  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayKey = moment().subtract(offset, 'days').format('YYYY-MM-DD');
    if (!dailyTotalsByDay.has(dayKey)) {
      dailyTotalsByDay.set(dayKey, 0);
    }
  }

  const dailyChartValues = Array.from(dailyTotalsByDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-10)
    .map(([date, value]) => ({
      date,
      value,
    }));

  const dailyPurchaseSum =
    dailyPurchases.length > 0
      ? dailyPurchases.reduce((sum, item) => sum + (Number(item.total) || 0), 0)
      : null;

  const profilePurchaseAmount = parsePurchaseAmount(
    userInfo?.total_purchase_formatted,
  );
  const subscriptionPurchaseAmount = parsePurchaseAmount(
    subscriptionInfoQuery.data?.purchased_amount,
  );

  const totalSuccessfulPurchase =
    profilePurchaseAmount !== null && profilePurchaseAmount > 0
      ? profilePurchaseAmount
      : subscriptionPurchaseAmount !== null && subscriptionPurchaseAmount > 0
        ? subscriptionPurchaseAmount
        : dailyPurchaseSum !== null && dailyPurchaseSum > 0
          ? dailyPurchaseSum
          : (profilePurchaseAmount ??
            subscriptionPurchaseAmount ??
            dailyPurchaseSum ??
            0);

  const isPurchaseLoading =
    profilePurchaseAmount === null &&
    subscriptionInfoQuery.isLoading &&
    dailyPurchasesQuery.isLoading;

  const resolvedClubPoints = Number(pointsQuery.data?.points ?? clubPoints ?? 0);
  const rawDailyPoints = pointsQuery.data?.daily_points;
  const dailyPointsValues = (() => {
    if (!Array.isArray(rawDailyPoints)) {
      return [];
    }
    const pointsByDay = new Map<string, number>();
    for (const item of rawDailyPoints) {
      const key = toDayKey(item.date);
      const val = Number(item.points ?? item.total ?? item.value ?? 0) || 0;
      pointsByDay.set(key, (pointsByDay.get(key) || 0) + val);
    }
    for (let offset = 6; offset >= 0; offset -= 1) {
      const dayKey = moment().subtract(offset, 'days').format('YYYY-MM-DD');
      if (!pointsByDay.has(dayKey)) {
        pointsByDay.set(dayKey, 0);
      }
    }
    return Array.from(pointsByDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-10)
      .map(([date, value]) => ({
        date,
        value,
      }));
  })();

  const successfulReservationCount =
    reservationsQuery.data?.successfulCount ?? 0;
  const successfulDailyValues =
    reservationsQuery.data?.successfulDailyCounts ?? [];

  // Returning JSx
  return (
    <div className={className}>
      <div className="lg:grid hidden grid-cols-4 gap-8">
        <UserStatusInfo
          className="lg:shrink shrink-0"
          loading={reservationsQuery.isLoading}
          data={{
            icon: (
              <ICCharSuccess className="lg:w-[19px] lg:h-[19px] w-[20px] h-[20px] text-black" />
            ),
            title: 'تعداد رزرو های موفق من',
            value: {
              count: successfulReservationCount,
              unit: 'رزرو',
            },
            barMode: {
              unit: 'رزرو موفق',
              value: successfulDailyValues,
            },
          }}
        />
        <UserStatusInfo
          className="lg:shrink shrink-0"
          data={{
            icon: (
              <ICSMSTracking className="lg:w-[19px] lg:h-[19px] w-[20px] h-[20px] text-black" />
            ),
            title: 'مجموع تیکت های من',
            value: {
              count: data.ticketsCount,
              unit: 'تیکت',
            },
            barMode: {
              unit: 'تیکت',
              value: [
                { date: new Date().toISOString(), value: 12 },
                { date: new Date().toISOString(), value: 12 },
              ],
            },
          }}
        />
        <UserStatusInfo
          className="lg:shrink shrink-0"
          loading={isPurchaseLoading}
          zeroLabel="0 تومان"
          data={{
            icon: (
              <ICVerify className="lg:w-[19px] lg:h-[19px] w-[20px] h-[20px] text-black" />
            ),
            title: 'مبلغ کل خرید موفق آمیز',
            value: {
              count: totalSuccessfulPurchase,
              unit: 'تومان',
            },
            barMode: {
              unit: 'تومان',
              value: dailyChartValues,
            },
          }}
        />
        <UserStatusInfo
          className="lg:shrink shrink-0"
          loading={pointsQuery.isLoading && clubPoints === 0}
          data={{
            icon: (
              <ICCup className="lg:w-[19px] lg:h-[19px] w-[20px] h-[20px] text-black" />
            ),
            title: 'امتیاز باشگاه مشتری من',
            value: {
              count: resolvedClubPoints,
              unit: 'امتیاز',
            },
            barMode: {
              unit: 'امتیاز',
              value: dailyPointsValues,
            },
          }}
        />
      </div>
      <div className="lg:hidden grid grid-cols-1 gap-[12px]">
        <UserStatusInfo
          className="lg:shrink shrink-0"
          loading={pointsQuery.isLoading && clubPoints === 0}
          data={{
            icon: (
              <ICCup className="lg:w-[19px] lg:h-[19px] w-[20px] h-[20px] text-black" />
            ),
            title: 'امتیاز باشگاه مشتری من',
            value: {
              count: resolvedClubPoints,
              unit: 'امتیاز',
            },
            barMode: {
              unit: 'امتیاز',
              value: dailyPointsValues,
            },
          }}
        />
        <UserStatusInfo
          className="lg:shrink shrink-0"
          loading={isPurchaseLoading}
          zeroLabel="0 تومان"
          data={{
            icon: (
              <ICVerify className="lg:w-[19px] lg:h-[19px] w-[20px] h-[20px] text-black" />
            ),
            title: 'مبلغ کل خرید موفق آمیز',
            value: {
              count: totalSuccessfulPurchase,
              unit: 'تومان',
            },
            barMode: {
              unit: 'تومان',
              value: dailyChartValues,
            },
          }}
        />
        <UserStatusInfo
          className="lg:shrink shrink-0"
          data={{
            icon: (
              <ICSMSTracking className="lg:w-[19px] lg:h-[19px] w-[20px] h-[20px] text-black" />
            ),
            title: 'مجموع تیکت های من',
            value: {
              count: data.ticketsCount,
              unit: 'تیکت',
            },
            barMode: {
              unit: 'تیکت',
              value: [
                { date: new Date().toISOString(), value: 12 },
                { date: new Date().toISOString(), value: 12 },
              ],
            },
          }}
        />
        <UserStatusInfo
          className="lg:shrink shrink-0"
          loading={reservationsQuery.isLoading}
          data={{
            icon: (
              <ICCharSuccess className="lg:w-[19px] lg:h-[19px] w-[20px] h-[20px] text-black" />
            ),
            title: 'تعداد رزرو های موفق من',
            value: {
              count: successfulReservationCount,
              unit: 'رزرو',
            },
            barMode: {
              unit: 'رزرو موفق',
              value: successfulDailyValues,
            },
          }}
        />
      </div>
    </div>
  );
}
