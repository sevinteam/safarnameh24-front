// Forcing next.js to render this component as client side component
'use client';

// Importing part
import { SubscriptionTypeComponentPropsType } from '@/types/dashboard/component';
import { cn } from '@/utils/utils';
import { ReactNode, useEffect, useState } from 'react';
import Image from 'next/image';
import starsBg from '../../../../public/image/subscriptionStars.png';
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
import IconsaxIcons from '@/components/icons/iconsaxIcons';

// Creating and exporting SubscriptionType component as default
export default function SubscriptionType({
  className,
}: SubscriptionTypeComponentPropsType): ReactNode {
  // Defining hooks
  const [userLevel, setUserLevel] = useState<GETUserLevelItem>();
  const { level_name } = useUserInfo();
  const { isLoading, data, isError } = useApiQuery<GETUserLevels>({
    url: '/config/user-levels/',
    queryKey: ['user-levels'],
    options: {
      staleTime: Infinity,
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
      const levelObj = data.data.find((item) => item.title === level_name);
      setUserLevel(levelObj);
    }
  }, [isLoading, isError, data, level_name]);

  // Conditional rendering
  if (isLoading) {
    return (
      <div
        className={cn(
          'lg:rounded-[10px] rounded-[14px] bg-gradient-to-tr to-[#282828] from-[#282828] lg:p-4 p-[14px] flex items-center justify-start gap-3 text-white overflow-hidden relative group transition-all duration-500 opacity-50 cursor-not-allowed',
          className,
        )}
      >
        <Image
          alt="عکس ستاره ها"
          src={starsBg.src}
          width={340}
          height={180}
          className="absolute top-0 left-0 w-full object-cover scale-105 h-full pointer-events-none"
        />
        <div className="border-2 border-current lg:w-[50px] lg:h-[50px] w-[45px] h-[45px] aspect-square shrink-0 flex items-center justify-center lg:rounded-md rounded-[8px]">
          <Loading className="bg-white" />
        </div>
        <div className="w-full overflow-hidden">
          <span className="font-semibold lg:text-cs08 text-[12px] text-current block text-right truncate lg:mb-2 mb-[4px]">
            سطح کاربری شما
          </span>
          <span className="lg:font-semibold font-bold lg:text-cs08 text-[14px] text-current block text-right truncate">
            در حال دریافت اطلاعات ...
          </span>
        </div>
      </div>
    );
  } else if (isError) {
    return (
      <div
        className={cn(
          'lg:rounded-lg rounded-[12px] bg-gradient-to-tr bg-[#282828] to-cs-red/20 from-cs-red  lg:p-4 p-[14px] flex items-center justify-start gap-3 text-white overflow-hidden relative',
          className,
        )}
      >
        <Image
          alt="عکس ستاره ها"
          src={starsBg.src}
          width={340}
          height={180}
          className="absolute top-0 left-0 w-full object-cover scale-105 h-full pointer-events-none"
        />
        <div className="border-2 border-current lg:w-[50px] lg:h-[50px] w-[45px] h-[45px] aspect-square shrink-0 flex items-center justify-center lg:rounded-md rounded-[8px]">
          <IconsaxIcons
            name="Alarm"
            color="white"
            className="lg:w-[20px] lg:h-[20px] w-[27px] h-[27px]"
          />
        </div>
        <div className="w-full overflow-hidden">
          <span className="font-semibold lg:text-cs08 text-[12px] text-current block text-right truncate lg:mb-2 mb-[4px]">
            سطح کاربری شما
          </span>
          <span className="lg:font-semibold font-bold lg:text-cs08 text-[14px] text-current block text-right truncate">
            مشکلی در دریافت اطلاعات درخ داد !
          </span>
        </div>
      </div>
    );
  } else if (data && !isError && !isLoading) {
    return (
      <Tooltip content="* با خرید پکیج اشتراک، سطح کاربری خود را ارتقا دهید تا از تخفیفات ویژه هتل‌ها بهره‌مند شوید.">
        <div
          style={{
            background: `linear-gradient(to top right,#282828, ${userLevel?.color})`,
          }}
          className={cn(
            'lg:rounded-lg rounded-[12px]  lg:p-4 p-[14px] flex items-center justify-start gap-3 text-white overflow-hidden relative',
            className,
          )}
        >
          <Image
            alt="عکس ستاره ها"
            src={starsBg.src}
            width={340}
            height={180}
            className="absolute top-0 left-0 w-full object-cover scale-105 h-full pointer-events-none"
          />
          <div className="border-2 border-current lg:w-[50px] lg:h-[50px] w-[45px] h-[45px] aspect-square shrink-0 flex items-center justify-center lg:rounded-md rounded-[8px] relative overflow-hidden">
            {userLevel?.icon?.url ? (
              <Image
                alt={userLevel.icon.title || ''}
                src={userLevel.icon.url}
                width={30}
                height={30}
                className="size-[30px]"
              />
            ) : (
              <IconsaxIcons
                name="Crown1"
                color="white"
                className="size-[22px]"
              />
            )}
          </div>
          <div className="w-full overflow-hidden">
            <span className="font-semibold lg:text-cs08 text-[12px] text-current block text-right truncate lg:mb-2 mb-[4px]">
              سطح کاربری شما
            </span>
            <span className="lg:font-semibold font-bold lg:text-cs08 text-[14px] text-current block text-right truncate">
              {userLevel?.title || level_name || '-'}
            </span>
            {isExpired && isGuestLevel && previousPlanLabel && (
              <span className="mt-1 block truncate text-right text-[11px] font-medium text-white/80">
                {`منقضی شده • پلن قبلی: ${previousPlanLabel}`}
              </span>
            )}
          </div>
        </div>
      </Tooltip>
    );
  }
}
