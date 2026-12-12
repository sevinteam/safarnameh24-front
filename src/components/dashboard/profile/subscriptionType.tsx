// Forcing next.js to render this component as client side component
'use client';

// Importing part
import { SubscriptionTypeComponentPropsType } from '@/types/dashboard/component';
import { cn, hexToRgba } from '@/utils/utils';
import { ReactNode, useEffect, useState } from 'react';
import Image from 'next/image';
import Tooltip from '../ui/tooltip';
import useUserInfo from '@/hooks/dashboard/useUserInfo';
import { useApiQuery } from '@/hooks/dashboard/useApiQuery';
import {
  GETCurrentSubscription,
  GETSubscriptionInvoiceItem,
  GETSubscriptionInvoices,
  GETSubscriptionPackages,
  GETUserLevelItem,
  GETUserLevels,
} from '@/types/dashboard/api/get';
import { isExpiredISO } from '@/utils/date';
import Loading from '../ui/loading';
import { AlertCircle, Crown, Sparkle } from 'lucide-react';

const normalizeLevelText = (value?: string | null): string =>
  (value || '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\u200f\s]+/g, '')
    .trim();

// Creating and exporting SubscriptionType component as default
export default function SubscriptionType({
  className,
  stacked = false,
}: SubscriptionTypeComponentPropsType): ReactNode {
  // Defining hooks
  const [userLevel, setUserLevel] = useState<GETUserLevelItem>();
  const { level_name } = useUserInfo();
  const { isLoading, data, isError } = useApiQuery<GETUserLevels>({
    url: '/config/user-levels/',
    queryKey: ['user-levels'],
    options: {
      staleTime: 60 * 1000,
    },
  });

  const currentSubQuery = useApiQuery<GETCurrentSubscription>({
    url: '/subscription/subscription-info/',
    queryKey: ['current-subscription'],
    options: {
      staleTime: 0,
      refetchOnMount: 'always',
      refetchOnWindowFocus: true,
    },
  });

  const isExpired =
    !currentSubQuery.isLoading &&
    !currentSubQuery.isError &&
    (Boolean(currentSubQuery.data?.is_expired) ||
      (Boolean(currentSubQuery.data?.expiration_date) &&
        isExpiredISO(currentSubQuery.data?.expiration_date)));

  const packagesQuery = useApiQuery<
    | GETSubscriptionPackages[]
    | { data?: GETSubscriptionPackages[]; results?: GETSubscriptionPackages[] }
  >({
    url: '/subscription/packages/',
    queryKey: ['subscription-packages'],
    options: {
      staleTime: 60 * 1000,
      enabled: isExpired,
    },
  });

  const invoicesQuery = useApiQuery<
    GETSubscriptionInvoices | GETSubscriptionInvoiceItem[]
  >({
    url: '/subscription/invoices/?p=1',
    queryKey: ['subscription-invoices', '1'],
    options: {
      staleTime: 60 * 1000,
      enabled: isExpired,
    },
  });

  const allPackages: GETSubscriptionPackages[] = Array.isArray(packagesQuery.data)
    ? packagesQuery.data
    : packagesQuery.data &&
        typeof packagesQuery.data === 'object' &&
        'data' in packagesQuery.data &&
        Array.isArray(packagesQuery.data.data)
      ? packagesQuery.data.data
      : packagesQuery.data &&
          typeof packagesQuery.data === 'object' &&
          'results' in packagesQuery.data &&
          Array.isArray(packagesQuery.data.results)
        ? packagesQuery.data.results
        : [];

  const invoiceList: GETSubscriptionInvoiceItem[] = Array.isArray(invoicesQuery.data)
    ? invoicesQuery.data
    : (invoicesQuery.data?.results ?? []);

  const renewalCost = currentSubQuery.data?.renewal_cost;
  const matchedPreviousPackage =
    isExpired && renewalCost !== null && renewalCost !== undefined
      ? allPackages.find((pkg) => Number(pkg.monthly_cost) === Number(renewalCost))
      : undefined;
  const latestApprovedInvoice = isExpired
    ? invoiceList.find((inv) => {
        const st = String(inv.status || '').toLowerCase();
        return (
          inv.is_approved === true ||
          ['successful', 'successfull', 'approved', 'accepted', 'paid', 'confirmed', 'verified'].includes(st)
        );
      }) || invoiceList[0]
    : undefined;
  const previousPlanLabel = isExpired
    ? matchedPreviousPackage?.name ||
      matchedPreviousPackage?.upgrade_to_level ||
      latestApprovedInvoice?.package_name ||
      latestApprovedInvoice?.name ||
      null
    : null;
  const normalizedLevel = (userLevel?.title || level_name || '').trim();
  const isGuestLevel =
    !normalizedLevel ||
    normalizedLevel.includes('میهمان') ||
    normalizedLevel.includes('مهمان');

  // Using useEffect to set level of user
  useEffect(() => {
    if (!isLoading && !isError && data?.data) {
      const normalizedTarget = normalizeLevelText(level_name);
      const levelObj =
        data.data.find((item) => item.title === level_name) ||
        data.data.find(
          (item) => normalizeLevelText(item.title) === normalizedTarget,
        ) ||
        (!level_name ? data.data[0] : undefined);
      setUserLevel(levelObj);
    }
  }, [isLoading, isError, data, level_name]);

  const rawColor = userLevel?.color?.trim();
  const levelColor =
    rawColor && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(rawColor)
      ? rawColor
      : '#5570F1';

  const vectorUrl =
    userLevel?.vector ||
    userLevel?.image ||
    (typeof userLevel?.icon === 'string'
      ? userLevel.icon
      : userLevel?.icon?.url) ||
    null;

  const displayTitle = userLevel?.title || level_name || '-';

  // Conditional rendering
  if (isLoading) {
    return (
      <div
        className={cn(
          'relative overflow-hidden rounded-2xl border border-black/[0.08] bg-[#F7F7F8] px-4 py-3.5 lg:px-5 lg:py-4 flex items-center justify-start gap-3.5 text-[#333333] transition-all duration-300 opacity-75',
          className,
        )}
      >
        <div className="size-12 lg:size-14 rounded-xl bg-black/5 flex items-center justify-center shrink-0">
          <Loading className="bg-black/60" />
        </div>
        <div className="w-full overflow-hidden">
          <span className="font-bold text-[13px] lg:text-[15px] text-[#333333] block text-right truncate mb-1">
            سطح کاربری شما
          </span>
          <span className="text-[12px] font-medium text-black/50 block text-right truncate">
            در حال دریافت اطلاعات ...
          </span>
        </div>
      </div>
    );
  } else if (isError) {
    return (
      <div
        className={cn(
          'relative overflow-hidden rounded-2xl border border-red-200 bg-red-50/70 px-4 py-3.5 lg:px-5 lg:py-4 flex items-center justify-start gap-3.5 text-red-900',
          className,
        )}
      >
        <div className="size-12 lg:size-14 rounded-xl bg-red-100 border border-red-200 flex items-center justify-center shrink-0 text-red-600">
          <AlertCircle className="size-6" />
        </div>
        <div className="w-full overflow-hidden">
          <span className="font-bold text-[13px] lg:text-[15px] block text-right truncate mb-1">
            سطح کاربری شما
          </span>
          <span className="text-[12px] font-semibold text-red-700 block text-right truncate">
            مشکلی در دریافت اطلاعات رخ داد !
          </span>
        </div>
      </div>
    );
  } else if (data && !isError && !isLoading) {
    return (
      <Tooltip content="* با خرید پکیج اشتراک، سطح کاربری خود را ارتقا دهید تا از تخفیفات ویژه هتل‌ها بهره‌مند شوید.">
        <div
          className={cn(
            'relative overflow-hidden rounded-2xl border border-black/[0.08] bg-[#F7F7F8] flex items-center justify-start shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-all duration-300',
            stacked
              ? 'px-3.5 py-2.5 lg:px-4 lg:py-2 gap-3'
              : 'px-4 py-3.5 lg:px-5 lg:py-4 gap-3.5',
            className,
          )}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 10% 55%, ${hexToRgba(levelColor, 0.2)} 0%, ${hexToRgba(levelColor, 0.06)} 38%, transparent 72%)`,
            }}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-2 w-[30%] overflow-hidden"
            style={{ color: levelColor }}
          >
            <Sparkle
              className="absolute top-3 left-2 size-2.5 opacity-80"
              fill="currentColor"
              strokeWidth={0}
            />
            <Sparkle
              className="absolute top-7 left-7 size-3.5 opacity-55"
              fill="currentColor"
              strokeWidth={0}
            />
            <Sparkle
              className="absolute bottom-3 left-4 size-1.5 opacity-75"
              fill="currentColor"
              strokeWidth={0}
            />
            <Sparkle
              className="absolute bottom-5 left-12 size-3 opacity-50"
              fill="currentColor"
              strokeWidth={0}
            />
            <Sparkle
              className="absolute top-4 left-16 size-1.5 opacity-60"
              fill="currentColor"
              strokeWidth={0}
            />
            <Sparkle
              className="absolute top-9 left-20 size-2 opacity-70"
              fill="currentColor"
              strokeWidth={0}
            />
          </div>

          <div className="relative z-10 flex size-12 lg:size-14 shrink-0 items-center justify-center">
            {vectorUrl ? (
              <Image
                alt={displayTitle}
                src={vectorUrl}
                width={56}
                height={56}
                referrerPolicy="no-referrer"
                className="size-12 lg:size-14 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.12)]"
              />
            ) : (
              <div
                style={{
                  color: levelColor,
                  backgroundColor: hexToRgba(levelColor, 0.14),
                }}
                className="flex size-12 lg:size-14 items-center justify-center rounded-2xl"
              >
                <Crown className="size-6 lg:size-7" />
              </div>
            )}
          </div>

          <div className="relative z-10 flex-1 min-w-0">
            <div
              className={cn(
                stacked
                  ? 'flex flex-col items-start justify-center gap-1'
                  : 'flex flex-wrap items-center justify-start gap-2.5',
              )}
            >
              <span
                className={cn(
                  'font-bold text-[#333333] whitespace-nowrap',
                  stacked
                    ? 'text-[13px] lg:text-[14px] leading-5'
                    : 'text-[13px] lg:text-[15px]',
                )}
              >
                سطح کاربری شما
              </span>
              <span
                style={{
                  color: levelColor,
                  backgroundColor: hexToRgba(levelColor, 0.14),
                }}
                className={cn(
                  'inline-flex items-center justify-center font-extrabold truncate max-w-full',
                  stacked
                    ? 'rounded-lg px-3 py-0.5 text-[12px] lg:text-[13px] leading-5'
                    : 'rounded-md px-3.5 py-1 text-[13px] lg:text-[14px] leading-tight',
                )}
              >
                {displayTitle}
              </span>
            </div>
            {isExpired && isGuestLevel && previousPlanLabel && (
              <span
                className={cn(
                  'block truncate text-right font-medium text-black/55',
                  stacked ? 'mt-0.5 text-[10px] leading-tight' : 'mt-1.5 text-[11px]',
                )}
              >
                {`منقضی شده • پلن قبلی: ${previousPlanLabel}`}
              </span>
            )}
          </div>
        </div>
      </Tooltip>
    );
  }
}
