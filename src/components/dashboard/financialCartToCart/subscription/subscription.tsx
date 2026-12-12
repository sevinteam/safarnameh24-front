// Forcing next.js to render this component as client side component
'use client';

// Importing part
import IconsaxIcons from '@/components/icons/iconsaxIcons';
import { ReactNode, useState } from 'react';
import moment from 'jalali-moment';
import { numberSeparation } from '@/utils';
import { SubscriptionComponentPropsType } from '@/types/dashboard/component';
import { cn } from '@/utils/utils';
import { getRemainingDaysISO, isExpiredISO, isNearISO } from '@/utils/date';
import RenewSubscriptionDialog from '../dialog/renewSubscription';
import { useApiQuery } from '@/hooks/dashboard/useApiQuery';
import useUserInfo from '@/hooks/dashboard/useUserInfo';
import {
  GETCurrentSubscription,
  GETSubscriptionInvoiceItem,
  GETSubscriptionInvoices,
  GETSubscriptionPackages,
} from '@/types/dashboard/api/get';
import { Skeleton } from '@/components/ui/skeleton';
import { CalendarX2, Clock, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';

// Creating and exporting Subscription component as default
export default function Subscription({
  className,
}: SubscriptionComponentPropsType): ReactNode {
  // Defining hooks
  const [renewalDialogOpened, setRenewalDialogOpened] = useState<boolean>(false);
  const { level_name } = useUserInfo();
  const getData = useApiQuery<GETCurrentSubscription>({
    url: "/subscription/subscription-info/",
    queryKey: ["current-subscription"],
    options: {
      staleTime: 0,
      refetchOnMount: 'always',
      refetchOnWindowFocus: true,
    }
  });

  // Defining varaiables
  const loading = getData.isLoading;

  const hasExpirationDate = Boolean(getData.data?.expiration_date);
  const isExpired =
    !loading &&
    !getData.isError &&
    (Boolean(getData.data?.is_expired) ||
      (hasExpirationDate && isExpiredISO(getData.data?.expiration_date)));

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

  const isNearExpiry =
    !loading &&
    !getData.isError &&
    hasExpirationDate &&
    !isExpired &&
    Boolean(getData.data?.expiration_date && isNearISO(getData.data.expiration_date));
  const hasActiveSubscription = hasExpirationDate && !isExpired;
  const remainingDays = getRemainingDaysISO(getData.data?.expiration_date);
  const isLastDayOrOneDayBefore =
    hasActiveSubscription &&
    remainingDays !== null &&
    remainingDays <= 1;
  const showRenewButton =
    !loading &&
    !getData.isError &&
    (isExpired || isLastDayOrOneDayBefore);
  const effectiveLevelLabel = isExpired ? 'میهمان' : level_name || 'میهمان';
  const isGoldUser = effectiveLevelLabel
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .includes('طلایی');
  const formatSubscriptionType = (type?: string) => {
    if (type === 'auto') return 'تمدید خودکار';
    if (type === 'manual') return 'خرید اشتراک';
    if (!type || type === 'none' || type === 'ارتقا') {
      return isExpired || hasExpirationDate ? 'خرید اشتراک' : 'بدون اشتراک';
    }
    return type;
  };
  const isRenewalCostAvailable =
    getData.data?.renewal_cost !== null &&
    getData.data?.renewal_cost !== undefined;
  const matchedPreviousPackage =
    isExpired && isRenewalCostAvailable
      ? allPackages.find(
          (pkg) => Number(pkg.monthly_cost) === Number(getData.data?.renewal_cost),
        )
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
  const canRenewDirectly = showRenewButton && isRenewalCostAvailable;
  const remainingProgressPercent =
    remainingDays === null
      ? 100
      : Math.min(100, Math.max(8, Math.round((Math.max(remainingDays, 0) / 30) * 100)));
  const amountLabel = isRenewalCostAvailable ? 'هزینه تمدید :' : 'مجموع خرید :';
  const amountValue = isRenewalCostAvailable
    ? `${numberSeparation(Number(getData.data?.renewal_cost))} تومان`
    : getData.data?.purchased_amount !== null &&
        getData.data?.purchased_amount !== undefined
      ? `${numberSeparation(Number(getData.data?.purchased_amount))} تومان`
      : 'تعیین نشده';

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
            <IconsaxIcons
              name="Flash"
              className="w-[20px] h-[20px]"
              color="currentColor"
            />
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
        </div>
      </div>
      <div className="flex lg:flex-row flex-col items-center gap-3 w-full h-full lg:p-4 p-[14px] overflow-auto scrollbar-hide">
        {
          loading
            ? <Skeleton className='lg:w-[132px] w-full lg:h-full min-h-[126px] bg-gray-100 border border-black/10 lg:rounded-xl rounded-[10px] shrink-0' />
            : (
              <div
                className={cn(
                  'relative overflow-hidden lg:w-[132px] w-full lg:h-full min-h-[126px] border lg:rounded-xl rounded-[10px] shrink-0 flex flex-col items-center justify-between gap-2 p-3 text-center transition-all duration-300',
                  isExpired
                    ? 'bg-gradient-to-b from-red-50/95 via-white to-red-50/50 border-red-200 text-red-900 shadow-[0_2px_10px_rgba(239,68,68,0.06)]'
                    : isNearExpiry
                      ? 'bg-gradient-to-b from-amber-50/95 via-white to-amber-50/60 border-amber-200 text-amber-950 shadow-[0_2px_10px_rgba(245,158,11,0.08)]'
                      : hasActiveSubscription
                        ? 'bg-gradient-to-b from-emerald-50/90 via-white to-emerald-50/40 border-emerald-200/90 text-emerald-950 shadow-[0_2px_10px_rgba(16,185,129,0.06)]'
                        : 'bg-gradient-to-b from-gray-50 via-white to-gray-50/80 border-black/10 text-black/80',
                )}
              >
                <div className="w-full flex items-center justify-between gap-1.5">
                  <div
                    className={cn(
                      'size-7 rounded-lg flex items-center justify-center border shrink-0',
                      isExpired
                        ? 'bg-red-100/80 border-red-200 text-red-600'
                        : isNearExpiry
                          ? 'bg-amber-100/80 border-amber-200 text-amber-600'
                          : hasActiveSubscription
                            ? 'bg-emerald-100/70 border-emerald-200 text-emerald-600'
                            : 'bg-gray-100 border-black/10 text-black/65',
                    )}
                  >
                    {isExpired ? (
                      <CalendarX2 className="size-3.5" />
                    ) : isNearExpiry ? (
                      <Clock className="size-3.5" />
                    ) : hasActiveSubscription ? (
                      <ShieldCheck className="size-3.5" />
                    ) : (
                      <Sparkles className="size-3.5" />
                    )}
                  </div>
                  <span
                    className={cn(
                      'truncate rounded-md px-1.5 py-0.5 text-[10px] font-bold',
                      isExpired
                        ? 'bg-red-100/80 text-red-700'
                        : isNearExpiry
                          ? 'bg-amber-100/80 text-amber-800'
                          : hasActiveSubscription
                            ? 'bg-emerald-100/70 text-emerald-800'
                            : 'bg-black/5 text-black/65',
                    )}
                  >
                    {effectiveLevelLabel}
                  </span>
                </div>

                {isExpired ? (
                  <div className="flex flex-col items-center justify-center gap-0.5 my-auto w-full">
                    <span className="text-[14px] font-extrabold leading-tight text-red-700">
                      تمام شده
                    </span>
                    <span className="text-[10px] font-medium text-red-600/80">
                      آماده تمدید اشتراک
                    </span>
                  </div>
                ) : hasActiveSubscription ? (
                  <div className="flex flex-col items-center justify-center gap-1 my-auto">
                    {remainingDays !== null && remainingDays > 0 ? (
                      <>
                        <span className="text-[26px] font-black leading-none tracking-tight tabular-nums">
                          {numberSeparation(remainingDays)}
                        </span>
                        <span className="text-[10.5px] font-bold opacity-85">
                          روز مانده
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-[18px] font-black leading-tight">
                          امروز
                        </span>
                        <span className="text-[10px] font-bold opacity-85">
                          روز پایانی اشتراک
                        </span>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-0.5 my-auto">
                    <span className="text-[13px] font-bold leading-tight text-black/80">
                      بدون اشتراک
                    </span>
                    <span className="text-[10px] font-medium text-black/55">
                      پلن فعال ندارید
                    </span>
                  </div>
                )}

                {hasActiveSubscription ? (
                  <div className="w-full space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/5">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-500',
                          isNearExpiry ? 'bg-amber-500' : 'bg-emerald-500',
                        )}
                        style={{ width: `${remainingProgressPercent}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-1 rounded-full bg-black/5 overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        isExpired ? 'w-full bg-red-400/70' : 'w-1/3 bg-black/15',
                      )}
                    />
                  </div>
                )}
              </div>
            )
        }
        <div
          className={cn(
            'w-full h-full flex flex-col justify-center items-start',
            isExpired && previousPlanLabel ? 'lg:gap-3 gap-[10px]' : 'lg:gap-4 gap-[10px]',
          )}
        >
          {isNearExpiry ? (
            <div className="w-full rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-right">
              <div className="flex items-center gap-1.5 text-amber-800 font-semibold text-[11px]">
                <Clock className="size-3.5 shrink-0" />
                <span>اشتراک شما به‌زودی منقضی می‌شود</span>
              </div>
            </div>
          ) : (
            <span
              className={cn(
                'block text-right font-semibold lg:text-cs75 text-[10px] truncate w-full',
                isExpired ? 'text-red-600' : 'text-black',
              )}
            >
              {loading
                ? 'در حال بررسی...'
                : isExpired
                  ? 'کارت اشتراک منقضی شده!'
                  : hasActiveSubscription
                    ? 'کارت اشتراک فعال'
                    : 'کارت اشتراک ندارید!'}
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
                      {isExpired
                        ? 'تمام شده'
                        : getData.data.expiration_date
                          ? moment(getData.data.expiration_date).format('jYYYY/jMM/jDD')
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
                      {formatSubscriptionType(getData.data.subscription_type)}
                    </span>
                  ) : false
            }
          </div>
          {isExpired && previousPlanLabel && (
            <div className="flex items-center justify-between gap-3 w-full">
              <span className="block text-right font-medium text-black lg:text-cs07 text-[10px] truncate">
                پلن قبلی :
              </span>
              <span className="block text-left font-semibold text-black lg:text-cs07 text-[10px] truncate">
                {previousPlanLabel}
              </span>
            </div>
          )}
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
        {showRenewButton ? (
          <button
            type="button"
            disabled={loading || getData.isError}
            onClick={handleRenewOrPick}
            className={cn(
              'rounded-lg items-center justify-center gap-2 flex w-full px-3 h-[40px] text-cs07 font-semibold transition-all duration-300 !text-white',
              isExpired
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-amber-600 hover:bg-amber-700',
            )}
          >
            <RefreshCw className="size-4 !text-white" />
            <span className="!text-white">تمدید اشتراک</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={loading || getData.isError || !getData.data}
            className="bg-black hover:bg-black/85 rounded-lg items-center justify-center flex text-white w-full px-3 h-[40px] text-cs07 border border-black font-semibold transition-all duration-300 disabled:bg-white disabled:text-black/40 disabled:border-black/10"
            onClick={handleRenewOrPick}
          >
            {hasActiveSubscription
              ? isGoldUser
                ? 'مشاهده مزایای اشتراک'
                : 'ارتقا پکیج اشتراک'
              : 'خرید پکیج اشتراک'}
          </button>
        )}
      </div>
    </div>
  );
}
