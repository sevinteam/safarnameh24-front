// Forcing next.js to render this component as client side component
'use client';

// Importing part
import { ReactNode } from 'react';
import moment from 'jalali-moment';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import Link from 'next/link';
import { cn } from '@/utils/utils';
import { ICStatus } from '@/components/icons/ICStatus';
import { numberSeparation } from '@/utils';
import { LatestReservationsTableProps } from '@/types/dashboard/component';
import { handleZeroBeforeNumber } from '@/utils/string';
import { ICBank } from '@/components/icons/ICBank';
import { ICMoneyTick } from '@/components/icons/ICMoneyTick';
import { useApiQuery } from '@/hooks/dashboard/useApiQuery';
import { GETReservation, GETReservationItem } from '@/types/dashboard/api/get';
import { Skeleton } from '@/components/ui/skeleton';

const toEnglishDigits = (str: string | number): string =>
  String(str || '')
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));

const toPersianDigits = (str: string | number): string =>
  String(str || '').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

interface FormattedDateTime {
  date: string;
  time: string;
}

const formatReservationDateTime = (
  rawDate?: string | null,
  rawTime?: string | null,
): FormattedDateTime => {
  if (!rawDate) {
    const now = moment().locale('fa');
    return {
      date: toPersianDigits(now.format('jYYYY/jMM/jDD')),
      time: toPersianDigits(now.format('HH:mm')),
    };
  }

  const trimmed = toEnglishDigits(String(rawDate)).trim();
  const trimmedTime = rawTime ? toEnglishDigits(String(rawTime)).trim() : '';

  // 1. Check if rawDate is already in Jalali format (starts with 13xx or 14xx)
  const jalaliMatch = trimmed.match(
    /^(1[34]\d{2})[/-](\d{1,2})[/-](\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::\d{1,2})?)?/,
  );

  if (jalaliMatch) {
    const year = jalaliMatch[1];
    const month = jalaliMatch[2].padStart(2, '0');
    const day = jalaliMatch[3].padStart(2, '0');
    let hour = jalaliMatch[4] ? jalaliMatch[4].padStart(2, '0') : '';
    let minute = jalaliMatch[5] ? jalaliMatch[5].padStart(2, '0') : '';

    if (!hour && trimmedTime) {
      const timeMatch = trimmedTime.match(/(\d{1,2}):(\d{1,2})/);
      if (timeMatch) {
        hour = timeMatch[1].padStart(2, '0');
        minute = timeMatch[2].padStart(2, '0');
      }
    }

    return {
      date: toPersianDigits(`${year}/${month}/${day}`),
      time: hour && minute ? toPersianDigits(`${hour}:${minute}`) : '',
    };
  }

  // 2. If it is Gregorian / ISO (e.g. 2024-... or 2026-11-30T06:20:00Z)
  const m = moment(trimmed);
  if (m.isValid()) {
    const jm = m.locale('fa');
    let timeStr = jm.format('HH:mm');
    if ((!timeStr || timeStr === '00:00') && trimmedTime) {
      const timeMatch = trimmedTime.match(/(\d{1,2}):(\d{1,2})/);
      if (timeMatch) {
        timeStr = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2].padStart(2, '0')}`;
      }
    }
    return {
      date: toPersianDigits(jm.format('jYYYY/jMM/jDD')),
      time: toPersianDigits(timeStr),
    };
  }

  return {
    date: toPersianDigits(trimmed),
    time: trimmedTime ? toPersianDigits(trimmedTime) : '',
  };
};

function ReservationTableRow({
  item,
  index,
  totalLength,
}: {
  item: GETReservationItem;
  index: number;
  totalLength: number;
}): ReactNode {
  const invoiceQuery = useApiQuery<{
    total_price?: number;
    price?: number;
    total?: number;
  }>({
    url: item.tracking_code ? `/hotel/reservation/invoice/${item.tracking_code}/` : '',
    queryKey: ['home-reservation-invoice', item.tracking_code],
    options: {
      enabled: Boolean(item.tracking_code),
      staleTime: 60 * 1000,
    },
  });

  const priceVal = Number(
    item.price ??
    item.total_price ??
    item.amount ??
    item.total ??
    invoiceQuery.data?.total_price ??
    invoiceQuery.data?.price ??
    invoiceQuery.data?.total ??
    0
  );

  const formattedPrice =
    priceVal > 0
      ? `${toPersianDigits(numberSeparation(priceVal))} تومان`
      : invoiceQuery.isLoading
        ? 'در حال دریافت...'
        : '۰ تومان';

  const isAccepted =
    String(item.payment_status || '').toLowerCase() === 'paid' &&
    !item.cancellation_status;
  const isCancelled = Boolean(item.cancellation_status);
  const statusType = isCancelled
    ? 'cancled'
    : isAccepted
      ? 'accepted'
      : 'pending';

  const rawDate =
    item.created_at ||
    (item as any).created_date_jalali ||
    (item as any).created ||
    (item as any).date;
  const rawTime = (item as any).created_time;
  const dateTime = formatReservationDateTime(rawDate, rawTime);

  return (
    <TableRow className="hover:bg-white border-black/10 px-0 font-sans">
      <TableCell
        className={cn(
          'px-0 w-8',
          index === 0
            ? 'pt-0 pb-5'
            : index + 1 === totalLength
              ? 'pt-5 pb-0'
              : 'py-5',
        )}
      >
        <div className="h-12 w-8 rounded-md bg-gray-100 flex items-center justify-center">
          <span className="font-normal text-[12.5px] text-black block text-num-en">
            {toPersianDigits(handleZeroBeforeNumber(index + 1))}
          </span>
        </div>
      </TableCell>
      <TableCell
        className={cn(
          'px-3 overflow-hidden w-[200px] min-w-[200px] max-w-[200px]',
          index === 0
            ? 'pt-0 pb-5'
            : index + 1 === totalLength
              ? 'pt-5 pb-0'
              : 'py-5',
        )}
      >
        <div className="flex items-center justify-start gap-3">
          <div className="h-12 w-12 rounded-md bg-gray-100 flex items-center justify-center shrink-0">
            <ICBank className="w-5 h-5 text-black" />
          </div>
          <div className="overflow-hidden flex-1">
            <span className="text-cs75 font-bold text-black truncate block text-right mb-1 font-sans">
              نام هتل :
            </span>
            <span className="text-cs75 font-semibold text-gray-600 truncate block text-right font-sans">
              {item.hotel_name || 'هتل'}
            </span>
          </div>
        </div>
      </TableCell>
      <TableCell
        className={cn(
          'px-3 w-[200px] min-w-[200px] max-w-[200px]',
          index === 0
            ? 'pt-0 pb-5'
            : index + 1 === totalLength
              ? 'pt-5 pb-0'
              : 'py-5',
        )}
      >
        <div className="flex items-center justify-start gap-3">
          <div className="h-12 w-12 rounded-md bg-gray-100 flex items-center justify-center shrink-0">
            <ICMoneyTick className="w-5 h-5 text-black" />
          </div>
          <div className="overflow-hidden flex-1">
            <span className="text-cs75 font-bold text-black truncate block text-right mb-1 font-sans">
              مبلغ :
            </span>
            <span className="text-cs75 font-semibold text-gray-600 truncate block text-right font-sans">
              {formattedPrice}
            </span>
          </div>
        </div>
      </TableCell>
      <TableCell
        className={cn(
          'px-3 w-[200px] min-w-[200px] max-w-[200px]',
          index === 0
            ? 'pt-0 pb-5'
            : index + 1 === totalLength
              ? 'pt-5 pb-0'
              : 'py-5',
        )}
      >
        <div className="flex items-center justify-start gap-3">
          <div className="h-12 w-12 rounded-md bg-gray-100 flex items-center justify-center shrink-0">
            <ICStatus className="w-5 h-5 text-black" />
          </div>
          <div className="overflow-hidden flex-1">
            <span className="text-cs75 font-bold text-black truncate block text-right mb-1 font-sans">
              وضعیت :
            </span>
            <span className="text-cs75 font-semibold text-gray-600 truncate block text-right font-sans">
              {statusType === 'accepted'
                ? 'پرداخت موفقیت آمیز'
                : statusType === 'cancled'
                  ? 'لغو شده'
                  : 'در انتظار پرداخت'}
            </span>
          </div>
        </div>
      </TableCell>
      <TableCell
        className={cn(
          'px-0 w-[300px]',
          index === 0
            ? 'pt-0 pb-5'
            : index + 1 === totalLength
              ? 'pt-5 pb-0'
              : 'py-5',
        )}
      >
        <div className="flex justify-end gap-3 items-center">
          <div
            dir="ltr"
            className="bg-gray-100 h-10 px-3.5 rounded-md flex items-center justify-center gap-2 font-sans text-cs75 font-semibold text-gray-600 select-none"
          >
            <span className="truncate">{dateTime.date}</span>
            {dateTime.time ? (
              <span className="truncate">{dateTime.time}</span>
            ) : null}
          </div>
          {statusType === 'accepted' ? (
            <Link
              href={`/dashboard/reservations/${item.tracking_code}`}
              className="bg-green-100/50 h-10 w-[125px] transition-all duration-500 hover:bg-green-100 px-3 rounded-md flex items-center justify-center gap-2"
            >
              <span className="font-semibold text-cs07 text-green-500 block truncate text-right">
                مشاهده تاییدیه
              </span>
            </Link>
          ) : (
            <div
              className={cn(
                'h-10 w-[125px] px-3 rounded-md flex items-center justify-center gap-2',
                statusType === 'cancled'
                  ? 'bg-red-100/50 text-red-500'
                  : 'bg-gray-100/50 text-gray-500',
              )}
            >
              <span className="font-semibold text-cs07 text-current block truncate text-right whitespace-nowrap">
                {statusType === 'cancled' ? 'لغو شده' : 'در انتظار پرداخت'}
              </span>
            </div>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

function ReservationMobileCard({
  item,
  index,
  totalLength,
}: {
  item: GETReservationItem;
  index: number;
  totalLength: number;
}): ReactNode {
  const invoiceQuery = useApiQuery<{
    total_price?: number;
    price?: number;
    total?: number;
  }>({
    url: item.tracking_code ? `/hotel/reservation/invoice/${item.tracking_code}/` : '',
    queryKey: ['home-reservation-invoice-mobile', item.tracking_code],
    options: {
      enabled: Boolean(item.tracking_code),
      staleTime: 60 * 1000,
    },
  });

  const priceVal = Number(
    item.price ??
    item.total_price ??
    item.amount ??
    item.total ??
    invoiceQuery.data?.total_price ??
    invoiceQuery.data?.price ??
    invoiceQuery.data?.total ??
    0
  );

  const formattedPrice =
    priceVal > 0
      ? `${toPersianDigits(numberSeparation(priceVal))} تومان`
      : invoiceQuery.isLoading
        ? 'در حال دریافت...'
        : '۰ تومان';

  const isAccepted =
    String(item.payment_status || '').toLowerCase() === 'paid' &&
    !item.cancellation_status;
  const isCancelled = Boolean(item.cancellation_status);
  const statusType = isCancelled
    ? 'cancled'
    : isAccepted
      ? 'accepted'
      : 'pending';

  const rawDate =
    item.created_at ||
    (item as any).created_date_jalali ||
    (item as any).created ||
    (item as any).date;
  const rawTime = (item as any).created_time;
  const dateTime = formatReservationDateTime(rawDate, rawTime);

  return (
    <div
      className={cn(
        'font-sans',
        index + 1 === totalLength
          ? ''
          : 'mb-[20px] border-b-[1.3px] border-b-black/10 pb-[20px]',
      )}
    >
      <div className="flex items-center justify-between gap-3 mb-[20px]">
        <div className="flex items-center justify-start gap-[10px]">
          <div className="h-[40px] w-[30px] rounded-[5px] bg-gray-100 flex items-center justify-center">
            <span className="font-bold text-[12px] text-black block text-num-en">
              {toPersianDigits(handleZeroBeforeNumber(index + 1))}
            </span>
          </div>
          <div
            dir="ltr"
            className="bg-gray-100 h-[40px] px-3 rounded-[6px] flex items-center justify-center gap-2 font-sans text-cs75 font-semibold text-gray-600 select-none"
          >
            <span className="truncate">{dateTime.date}</span>
            {dateTime.time ? (
              <span className="truncate">{dateTime.time}</span>
            ) : null}
          </div>
        </div>
        {statusType === 'accepted' ? (
          <Link
            href={`/dashboard/reservations/${item.tracking_code}`}
            className="bg-green-100/50 hover:bg-green-100 text-green-500 w-[100px] h-[40px] box-border transition-all duration-500 px-[12px] rounded-[6px] flex items-center justify-center"
          >
            <span className="font-medium text-cs07 text-current block truncate text-right whitespace-nowrap">
              مشاهده تاییدیه
            </span>
          </Link>
        ) : (
          <div
            className={cn(
              'w-[100px] h-[40px] box-border transition-all duration-500 px-[12px] rounded-[6px] flex items-center justify-center',
              statusType === 'cancled'
                ? 'bg-red-100/50 text-red-500'
                : 'bg-gray-100/50 text-gray-500',
            )}
          >
            <span className="font-medium text-cs07 text-current block truncate text-right whitespace-nowrap">
              {statusType === 'cancled' ? 'لغو شده' : 'در انتظار پرداخت'}
            </span>
          </div>
        )}
      </div>
      <div className="flex items-center justify-start gap-[10px] mb-[25px]">
        <div className="h-[43px] w-[43px] rounded-[7px] bg-gray-100 flex items-center justify-center shrink-0">
          <ICBank className="w-[20px] h-[20px] text-black" />
        </div>
        <div>
          <span className="text-[12px] font-bold text-black truncate block text-right mb-1">
            نام هتل :
          </span>
          <span className="text-cs75 font-semibold text-gray-600 truncate block text-right">
            {item.hotel_name || 'هتل'}
          </span>
        </div>
      </div>
      <div className="flex items-center justify-start gap-[10px] mb-[25px]">
        <div className="h-[43px] w-[43px] rounded-[7px] bg-gray-100 flex items-center justify-center shrink-0">
          <ICMoneyTick className="w-[20px] h-[20px] text-black" />
        </div>
        <div>
          <span className="text-[12px] font-bold text-black truncate block text-right mb-1">
            مبلغ :
          </span>
          <span className="text-cs75 font-semibold text-gray-600 truncate block text-right">
            {formattedPrice}
          </span>
        </div>
      </div>
      <div className="flex items-center justify-start gap-[10px]">
        <div className="h-[43px] w-[43px] rounded-[7px] bg-gray-100 flex items-center justify-center shrink-0">
          <ICStatus className="w-[20px] h-[20px] text-black" />
        </div>
        <div>
          <span className="text-[12px] font-bold text-black truncate block text-right mb-1">
            وضعیت :
          </span>
          <span className="text-cs75 font-semibold text-gray-600 truncate block text-right">
            {statusType === 'accepted'
              ? 'پرداخت موفقیت آمیز'
              : statusType === 'cancled'
                ? 'لغو شده'
                : 'در انتظار پرداخت'}
          </span>
        </div>
      </div>
    </div>
  );
}

// Creating and exporting LatestReservationsTable component as default
export default function LatestReservationsTable({
  className,
}: LatestReservationsTableProps): ReactNode {
  const reservationsQuery = useApiQuery<
    GETReservation | GETReservationItem[]
  >({
    url: '/hotel/reservation/user-reservations/?p=1',
    queryKey: ['latest-reservations-home'],
  });

  const rawData = reservationsQuery.data;
  const list = Array.isArray(rawData)
    ? rawData
    : rawData && typeof rawData === 'object' && 'results' in rawData && Array.isArray(rawData.results)
      ? rawData.results
      : [];

  const items = list.slice(0, 3);

  return (
    <div
      className={cn(
        'bg-white lg:p-[22px] p-[15px] border border-black/10 w-full lg:rounded-[12px] rounded-[14px]',
        className,
      )}
    >
      <div className="flex items-center justify-between lg:gap-5 gap-3 lg:mb-5 mb-[25px]">
        <span className="block truncate text-right w-full font-bold lg:text-cs85 text-[12px] text-black">
          لیست رزرو های اخیر
        </span>
        <Link
          href="/dashboard/reservations"
          className="lg:rounded-lg rounded-[6px] lg:font-normal font-medium lg:w-[125px] w-[100px] lg:text-cs08 text-[10px] text-white bg-black lg:px-8 px-[12px] lg:py-3 py-0 lg:h-auto h-[33px] flex items-center justify-center whitespace-nowrap shrink-0"
        >
          مشاهده همه
        </Link>
      </div>

      {reservationsQuery.isLoading ? (
        <div className="flex flex-col gap-4 py-4">
          <Skeleton className="h-16 w-full rounded-md" />
          <Skeleton className="h-16 w-full rounded-md" />
          <Skeleton className="h-16 w-full rounded-md" />
        </div>
      ) : items.length === 0 ? (
        <div className="py-10 text-center text-sm font-medium text-gray-500">
          رزروی یافت نشد.
        </div>
      ) : (
        <>
          <Table dir="rtl" className="lg:table hidden font-sans">
            <TableBody>
              {items.map((item, index) => (
                <ReservationTableRow
                  key={index}
                  item={item}
                  index={index}
                  totalLength={items.length}
                />
              ))}
            </TableBody>
          </Table>

          <div className="lg:hidden flex flex-col font-sans">
            {items.map((item, index) => (
              <ReservationMobileCard
                key={index}
                item={item}
                index={index}
                totalLength={items.length}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
