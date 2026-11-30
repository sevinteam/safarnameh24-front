// Forcing next.js to render this component as client side component
'use client';

// Importing part
import IconsaxIcons from '@/components/icons/iconsaxIcons';
import SubscriptionChart from './subscriptionChart';
import { ReactNode, useState } from 'react';
import moment from 'jalali-moment';
import { numberSeparation } from '@/utils';
import { SubscriptionComponentPropsType } from '@/types/dashboard/component';
import { ICChartDown } from '@/components/icons/ICChartDown';
import { cn } from '@/utils/utils';
import { isExpiredISO, isNearISO } from '@/utils/date';
import RenewSubscriptionDialog from '../dialog/renewSubscription';
import Tooltip from '../../ui/tooltip';
import SubscriptionDetailsDialog from '../dialog/subscriptionDetailDialog';
import { useApiQuery } from '@/hooks/dashboard/useApiQuery';
import { GETCurrentSubscription, GETSubscriptionChart } from '@/types/dashboard/api/get';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, Clock, RefreshCw } from 'lucide-react';

// Creating and exporting Subscription component as default
export default function Subscription({
  className,
}: SubscriptionComponentPropsType): ReactNode {
  // Defining hooks
  const [renewalDialogOpened, setRenewalDialogOpened] = useState<boolean>(false);
  const [detailsDialogOpened, setDetailsDialogOpened] = useState<boolean>(false);
  const getData = useApiQuery<GETCurrentSubscription>({
    url: "/subscription/subscription-info/",
    queryKey: ["current-subscription"],
    options: {
      staleTime: 0,
      refetchOnMount: 'always',
      refetchOnWindowFocus: true,
    }
  });

  const chartsData = useApiQuery<GETSubscriptionChart>({
    url: "/subscription/daily-purchases/",
    queryKey: ["subscription-chart"],
    options: {
      enabled: !getData.isLoading,
      refetchInterval: Infinity,
      staleTime: Infinity
    }
  });

  // Defining varaiables
  const loading = [getData.isLoading, chartsData.isLoading].some(item => item === true);
  const chartItems = Array.isArray(chartsData.data) ? chartsData.data : [];

  const hasExpirationDate = Boolean(getData.data?.expiration_date);
  const isExpired =
    !loading &&
    !getData.isError &&
    (Boolean(getData.data?.is_expired) ||
      (hasExpirationDate && isExpiredISO(getData.data?.expiration_date)));
  const isNearExpiry =
    !loading &&
    !getData.isError &&
    hasExpirationDate &&
    !isExpired &&
    Boolean(getData.data?.expiration_date && isNearISO(getData.data.expiration_date));
  const hasActiveSubscription = hasExpirationDate && !isExpired;
  const formatSubscriptionType = (type?: string) => {
    if (!type || type === 'none' || type === 'ارتقا') return 'بدون اشتراک';
    if (type === 'auto') return 'تمدید خودکار';
    if (type === 'manual') return 'خرید پکیج اشتراک';
    return type;
  };
  const isRenewalCostAvailable =
    getData.data?.renewal_cost !== null &&
    getData.data?.renewal_cost !== undefined;
  const canRenewDirectly = (hasActiveSubscription || isExpired) && isRenewalCostAvailable;
  const amountLabel = isRenewalCostAvailable ? 'هزینه تمدید :' : 'مجموع خرید :';
  const amountValue = isRenewalCostAvailable
    ? `${numberSeparation(Number(getData.data?.renewal_cost))} تومان`
    : getData.data?.purchased_amount !== null &&
        getData.data?.purchased_amount !== undefined
      ? `${numberSeparation(Number(getData.data?.purchased_amount))} تومان`
      : 'تعیین نشده';
  const hasProgress = Boolean(getData.data?.progress);

  const handleRenewOrPick = () => {
    if (canRenewDirectly) {
      setRenewalDialogOpened(true);
      return;
    }
    const picker = document.getElementById('subscription-picker');
    if (picker) {
      picker.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  };

  // Returning JSX
  return (
    <div
      className={cn(
        'bg-white border lg:rounded-lg rounded-[14px] overflow-hidden flex flex-col justify-between items-center transition-colors duration-300',
        isExpired
          ? 'border-red-300 ring-1 ring-red-100'
          : isNearExpiry
            ? 'border-amber-300'
            : 'border-black/10',
        className,
      )}
    >
      {
        !loading && !getData.isError && getData.data?.progress && (
          <SubscriptionDetailsDialog
            data={getData.data.progress}
            open={detailsDialogOpened}
            onOpenChange={setDetailsDialogOpened}
          />
        )
      }
      <div
        className={cn(
          'lg:p-4 p-[14px] flex items-center justify-between border-b gap-3 shrink-0 w-full',
          isExpired
            ? 'border-b-red-200 bg-red-50/40'
            : 'border-b-black/10',
        )}
      >
        <div className='flex items-center justify-start gap-3 flex-1 overflow-hidden'>
          <div
            className={cn(
              'shrink-0 size-[45px] rounded-md flex items-center justify-center border',
              isExpired
                ? 'border-red-200 bg-red-100/80 text-red-600'
                : isNearExpiry
                  ? 'border-amber-200 bg-amber-50 text-amber-600'
                  : 'border-black/10 text-black',
            )}
          >
            {isExpired ? (
              <AlertTriangle className="w-[20px] h-[20px]" />
            ) : (
              <IconsaxIcons
                name="Flash"
                className="w-[20px] h-[20px]"
                color="currentColor"
              />
            )}
          </div>
          <div className="overflow-hidden w-full">
            <div className="flex items-center justify-start gap-1.5 mb-1">
              <span className="lg:text-cs75 text-[12px] font-semibold text-black truncate block text-right">
                کارت ویژه
              </span>
              {isExpired && (
                <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">
                  منقضی شده
                </span>
              )}
              {isNearExpiry && (
                <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200">
                  نزدیک به انقضا
                </span>
              )}
            </div>
            <p className="text-right truncate text-black/50 lg:text-cs75 text-[10px] lg:font-semibold font-bold">
              {isExpired
                ? 'اشتراک شما به پایان رسیده است'
                : 'کد تخفیف اختصاصی کارت اشتراکی'}
            </p>
          </div>
          <RenewSubscriptionDialog
            open={renewalDialogOpened}
            onOpenChange={setRenewalDialogOpened}
          />
          {loading ? (
            <Skeleton className="size-[45px] shrink-0 rounded-md" />
          ) : (
            <Tooltip
              content={
                getData.isError
                  ? 'خطا در دریافت اطلاعات اشتراک'
                  : isExpired
                    ? 'اشتراک شما تمام شده — برای تمدید کلیک کنید'
                    : hasActiveSubscription
                      ? 'تمدید اشتراک'
                      : 'خرید اشتراک جدید'
              }
            >
              <button
                type="button"
                disabled={getData.isError}
                aria-label={
                  canRenewDirectly ? 'تمدید اشتراک' : 'خرید اشتراک جدید'
                }
                onClick={handleRenewOrPick}
                className={cn(
                  'size-[45px] shrink-0 flex items-center justify-center rounded-md transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed',
                  isExpired
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : isNearExpiry
                      ? 'bg-black text-white hover:bg-black/85'
                      : 'bg-[#f2f2f2] text-black hover:bg-black/10',
                )}
              >
                <IconsaxIcons
                  name={canRenewDirectly ? 'Repeat' : 'Add'}
                  className="w-[20px] h-[20px]"
                  color="currentColor"
                />
              </button>
            </Tooltip>
          )}
        </div>
      </div>
      <div className="flex lg:flex-row flex-col items-center gap-3 w-full h-full lg:p-4 p-[14px] overflow-auto scrollbar-hide">
        {
          loading
            ? <Skeleton className='lg:w-[125px] w-full lg:h-full h-[145px] bg-gray-100 border-[1.5px] border-black/10 lg:rounded-lg rounded-[10px] shrink-0' />
            : chartsData.isError || chartItems.length === 0
              ? (
                <div className="lg:w-[125px] w-full lg:h-full h-[145px] bg-gray-100 border-[1.5px] border-black/10 lg:rounded-lg rounded-[10px] shrink-0 overflow-auto scrollbar-hide flex items-center flex-col justify-center">
                  <ICChartDown
                    className="lg:w-[60px] w-[40px] aspect-square block lg:mb-3 mb-2"
                    fill="currentColor"
                  />
                  <span className="lg:text-cs75 text-[14px] block text-center mx-auto truncate font-normal text-current">
                    مبلغ چارت نامعلوم
                  </span>
                </div>
              ) : (
                <div className="lg:w-[125px] w-full lg:h-full h-[145px] bg-gray-100 border-[1.5px] border-black/10 lg:rounded-lg rounded-[10px] shrink-0 overflow-auto scrollbar-hide flex items-end justify-start">
                  <SubscriptionChart chart={chartItems} />
                </div>
              )
        }
        <div className="w-full h-full flex flex-col justify-center lg:gap-4 gap-[10px] items-start">
          {isExpired ? (
            <div className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-right">
              <div className="flex items-center gap-1.5 text-red-700 font-bold lg:text-cs75 text-[11px]">
                <AlertTriangle className="size-3.5 shrink-0" />
                <span>اشتراک شما به اتمام رسیده است</span>
              </div>
              <p className="mt-1 text-[10px] leading-4 font-medium text-red-600/90">
                حساب شما روی سطح میهمان قرار گرفته است؛ برای بازگشت به اشتراک، تمدید کنید.
              </p>
            </div>
          ) : isNearExpiry ? (
            <div className="w-full rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-right">
              <div className="flex items-center gap-1.5 text-amber-800 font-semibold text-[11px]">
                <Clock className="size-3.5 shrink-0" />
                <span>اشتراک شما به‌زودی منقضی می‌شود</span>
              </div>
            </div>
          ) : (
            <span className="block text-right font-semibold text-black lg:text-cs75 text-[10px] truncate w-full">
              {loading ? 'در حال بررسی...' : hasActiveSubscription ? 'کارت اشتراک فعال' : 'کارت اشتراک ندارید!'}
            </span>
          )}
          <div className="flex items-center justify-between gap-3 w-full">
            <span className="block text-right font-medium text-black lg:text-cs07 text-[10px] truncate">
              تاریخ انقضا :
            </span>
            {
              loading
                ? <Skeleton className='h-[18px] rounded-md w-full' />
                : getData.isError
                  ? (
                    <span className="block text-left font-medium text-black lg:text-cs07 text-[10px] truncate">
                       خطا !
                    </span>
                  ) : !loading && !getData.isError && getData.data ? (
                    <span
                      className={cn(
                        'block text-left font-medium lg:text-cs07 text-[10px] truncate',
                        isExpired ? 'text-red-600 font-bold' : 'text-black',
                      )}
                    >
                      {getData.data.expiration_date
                        ? `${moment(getData.data.expiration_date).format('jYYYY/jMM/jDD')}${isExpired ? ' (پایان یافته)' : ''}`
                        : 'تعیین نشده'}
                    </span>
                  ) : false
            }
          </div>
          <div className="flex items-center justify-between gap-3 w-full">
            <span className="block text-right font-medium text-black lg:text-cs07 text-[10px] truncate">
              نوع :
            </span>
            {
              loading
                ? <Skeleton className='h-[18px] rounded-md w-full' />
                : getData.isError
                  ? (
                    <span className="block text-left font-medium text-black lg:text-cs07 text-[10px] truncate">
                       خطا
                    </span>
                  ) : !loading && !getData.isError && getData.data ? (
                    <span className="block text-left font-medium text-black lg:text-cs07 text-[10px] truncate">
                      {isExpired ? 'منقضی شده (نیازمند تمدید)' : formatSubscriptionType(getData.data.subscription_type)}
                    </span>
                  ) : false
            }
          </div>
          <div className="flex items-center justify-between gap-3 w-full">
            <span className="block text-right font-medium text-black lg:text-cs07 text-[10px] truncate">
              {amountLabel}
            </span>
            <span className="block text-left font-medium text-black lg:text-cs07 text-[10px] truncate">
              {
                loading
                  ? <Skeleton className='h-[18px] rounded-md w-full' />
                  : getData.isError
                    ? (
                      <span className="block text-left font-medium text-black lg:text-cs07 text-[10px] truncate">
                        خطا !
                      </span>
                    ) : !loading && !getData.isError && getData.data ? (
                      <span className="block text-left font-medium text-black lg:text-cs07 text-[10px] truncate">
                        {amountValue}
                      </span>
                    ) : false
              }
            </span>
          </div>
        </div>
      </div>
      <div className="px-4 pb-4 shrink-0 w-full flex flex-col gap-2">
        {isExpired ? (
          <button
            type="button"
            disabled={loading || getData.isError}
            onClick={handleRenewOrPick}
            className="bg-red-600 hover:bg-red-700 rounded-lg items-center justify-center gap-2 flex text-white w-full px-3 h-[40px] text-cs07 font-semibold transition-all duration-300"
          >
            <RefreshCw className="size-4" />
            <span>تمدید فوری اشتراک</span>
          </button>
        ) : hasProgress ? (
          <button
            disabled={loading || getData.isError || !getData.data}
            className="bg-black rounded-lg items-center justify-center flex text-white w-full px-3 h-[40px] text-cs07 border border-black font-semibold transition-all duration-500 disabled:bg-white disabled:text-black/40 disabled:border-black/10"
            onClick={() => setDetailsDialogOpened(true)}
          >
            جزییات استفاده کارت اشتراکی
          </button>
        ) : (
          <button
            type="button"
            disabled={loading || getData.isError || !getData.data}
            className="bg-black hover:bg-black/85 rounded-lg items-center justify-center flex text-white w-full px-3 h-[40px] text-cs07 border border-black font-semibold transition-all duration-300 disabled:bg-white disabled:text-black/40 disabled:border-black/10"
            onClick={handleRenewOrPick}
          >
            {canRenewDirectly ? 'تمدید اشتراک' : 'خرید پکیج اشتراک'}
          </button>
        )}
      </div>
    </div>
  );
}
