// Forcing next.js to render this component as client side component
'use client';

// Importing part
import { RoomTablePropsType } from '@/types/dashboard/component';
import { ReactNode, useState } from 'react';
import { cn } from '@/utils/utils';
import {
  Table,
  TableHeader,
  TableHead,
  TableRow,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import { handleZeroBeforeNumber } from '@/utils/string';
import IconsaxIcons from '@/components/icons/iconsaxIcons';
import Image from 'next/image';
import { numberSeparation } from '@/utils';
import Tooltip from '../ui/tooltip';
import TakeGiftRuleDialog from './dialog/takeGiftRuleDialog';
import GiftGainErrorDialog from './dialog/giftGainErrorDialog';
import GiftGainedDialog from './dialog/giftGainedDialogOpened';
import { Skeleton } from '@/components/ui/skeleton';
import zarvantripLogo from '../../../../public/image/logo/white.webp';
import CustomPagination from '../ui/customPagination';
import EmptyTable from '../api/emptyTable';
import useCustomerClubPoints from '@/hooks/dashboard/useCustomerClubPoints';
import toast from '../ui/customSonner/toast';

// Creating and exporting RoomTable component as default
export default function RoomTable({
  className,
  data,
  loading = false,
  paginationActiveIndex,
  setPaginationActiveIndex,
  paginationCount,
  refetch,
}: RoomTablePropsType): ReactNode {
  // Defining state of component
  const [rules, setRules] = useState<string | undefined>();
  const [code, setCode] = useState<string | undefined>();
  const [type, setType] = useState<'room' | 'hotel' | undefined>();
  const [acceptRulesDialogOpened, setAcceptRulesDialogOpened] =
    useState<boolean>(false);
  const [giftGainedDialogOpened, setGiftGainedDialogOpened] =
    useState<boolean>(false);
  const [giftGainErrorDialogOpened, setGiftGainErrorDialogOpened] =
    useState<boolean>(false);

  const customerClubPoints = useCustomerClubPoints();

  // Returning JSX
  return (
    <section
      className={cn(
        'overflow-hidden bg-transparent px-[24px] lg:rounded-lg lg:bg-white lg:px-0',
        data?.length !== 0 && 'border-black/10 lg:border',
        className,
      )}
    >
      <GiftGainErrorDialog
        isOpened={giftGainErrorDialogOpened}
        refetch={() => refetch && refetch()}
        closeFn={() => {
          setGiftGainErrorDialogOpened(false);
          setRules(undefined);
          setCode(undefined);
        }}
      />
      <GiftGainedDialog
        isOpened={giftGainedDialogOpened}
        code={code || ''}
        closeFn={() => {
          setGiftGainedDialogOpened(false);
          setRules(undefined);
          setCode(undefined);
        }}
      />
      <TakeGiftRuleDialog
        isOpened={acceptRulesDialogOpened}
        refetch={() => refetch && refetch()}
        setGiftGainErrorDialogOpened={setGiftGainErrorDialogOpened}
        setGiftGainedDialogOpened={setGiftGainedDialogOpened}
        rules={rules}
        type={type || 'room'}
        code={code || ''}
        closeFn={() => {
          setAcceptRulesDialogOpened(false);
          setRules(undefined);
          setType(undefined);
        }}
      />
      {loading ? (
        <div className="hidden items-center justify-between gap-3 px-3 py-5 lg:flex">
          <span
            onClick={() => setGiftGainedDialogOpened(true)}
            className="block w-full truncate text-right font-bold text-black lg:text-cs85"
          >
            مشتری گرامی در این لیست امتیازاتی که به شما تعلق میگیرد قرار میگیرد.
          </span>
          <CustomPagination loading count={2} />
        </div>
      ) : data && data.length !== 0 ? (
        <div className="hidden items-center justify-between gap-3 px-3 py-5 lg:flex">
          <span
            onClick={() => setGiftGainedDialogOpened(true)}
            className="block w-full truncate text-right font-bold text-black lg:text-cs85"
          >
            مشتری گرامی در این لیست امتیازاتی که به شما تعلق میگیرد قرار میگیرد.
          </span>
          <CustomPagination
            loading={loading}
            count={paginationCount || 12}
            activeIndex={paginationActiveIndex}
            setActiveIndex={setPaginationActiveIndex}
          />
        </div>
      ) : (
        false
      )}
      {loading ? (
        <>
          <Table dir="rtl" className="hidden border-none lg:table">
            <TableHeader className="border-y border-y-black/10 bg-gray-100">
              <TableRow className="border-none">
                <TableHead className="w-8 truncate p-3 text-right text-xs font-medium text-gray-400">
                  ردیف
                </TableHead>
                <TableHead className="w-16 p-3" />
                <TableHead className="truncate p-3 text-right text-xs font-medium text-gray-400">
                  اتاق
                </TableHead>
                <TableHead className="truncate p-3 text-right text-xs font-medium text-gray-400">
                  کد تخفیف
                </TableHead>
                <TableHead className="truncate p-3 text-right text-xs font-medium text-gray-400">
                  مبلغ تخفیف
                </TableHead>
                <TableHead className="truncate p-3 text-right text-xs font-medium text-gray-400">
                  امتیاز مورد نیاز
                </TableHead>
                <TableHead className="truncate p-3 text-right text-xs font-medium text-gray-400">
                  تاریخ انقضای کد تخفیف
                </TableHead>
                <TableHead className="w-[30%] truncate text-right text-xs font-medium" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...new Array(18)].map((item, index) => (
                <TableRow
                  key={index}
                  className={cn(
                    'bg-white hover:bg-white',
                    index + 1 !== 18
                      ? 'border-b border-b-black/10'
                      : 'border-b-0',
                  )}
                >
                  <TableCell className="w-[30px] p-3">
                    <Skeleton className="h-[30px] w-full rounded-[5px]" />
                  </TableCell>
                  <TableCell className="w-[50px] p-3">
                    <Skeleton className="size-[50px] rounded-[5px]" />
                  </TableCell>
                  <TableCell className="p-3">
                    <Skeleton className="h-[20px] w-[100px] rounded-[5px]" />
                  </TableCell>
                  <TableCell className="flex items-center justify-start gap-2 p-3">
                    <Skeleton className="h-[20px] w-[100px] rounded-[5px]" />
                    <Skeleton className="h-3 w-3 rounded-full" />
                  </TableCell>
                  <TableCell className="p-3">
                    <Skeleton className="h-[20px] w-[100px] rounded-[5px]" />
                  </TableCell>
                  <TableCell className="p-3">
                    <Skeleton className="h-[20px] w-[100px] rounded-[5px]" />
                  </TableCell>
                  <TableCell className="p-3">
                    <Skeleton className="h-[20px] w-[100px] rounded-[5px]" />
                  </TableCell>
                  <TableCell className="flex items-center justify-end gap-3 p-3">
                    <Skeleton className="h-[40px] w-[125px] rounded-[5px]" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="mt-5 block lg:hidden">
            <div className="flex flex-col">
              {[...new Array(3)].map((item, index) => (
                <div
                  key={index}
                  className={
                    'mb-3 border-b-[1.5px] border-b-black/10 bg-transparent py-3 hover:bg-transparent'
                  }
                >
                  <div className="mb-[25px] flex items-center justify-between gap-3">
                    <div className="flex items-center justify-start gap-[12px]">
                      <Skeleton className="h-[60px] w-[60px] rounded-[8px]" />
                      <div>
                        <Skeleton className="mb-2 h-[18px] w-[100px] rounded-[8px]" />
                        <Skeleton className="h-[18px] w-[100px] rounded-[8px]" />
                      </div>
                    </div>
                    <Skeleton className="h-[40px] w-[105px] rounded-[8px]" />
                  </div>
                  <div className="mb-[25px] flex items-center justify-start gap-[10px]">
                    <Skeleton className="h-[43px] w-[43px] rounded-[8px]" />
                    <div>
                      <Skeleton className="mb-2 h-[18px] w-[100px] rounded-[8px]" />
                      <Skeleton className="h-[18px] w-[100px] rounded-[8px]" />
                    </div>
                  </div>
                  <div className="mb-[25px] flex items-center justify-start gap-[10px]">
                    <Skeleton className="h-[43px] w-[43px] rounded-[8px]" />
                    <div>
                      <Skeleton className="mb-2 h-[18px] w-[100px] rounded-[8px]" />
                      <div className="flex items-center justify-start gap-[10px]">
                        <Skeleton className="h-[18px] w-[100px] rounded-[8px]" />
                        <Skeleton className="h-[14px] w-[14px] rounded-full" />
                      </div>
                    </div>
                  </div>
                  <div className="mb-[25px] flex items-center justify-start gap-[12px]">
                    <Skeleton className="h-[43px] w-[43px] rounded-[8px]" />
                    <div>
                      <Skeleton className="mb-2 h-[18px] w-[100px] rounded-[8px]" />
                      <Skeleton className="h-[18px] w-[100px] rounded-[8px]" />
                    </div>
                  </div>
                  <div className="mb-[25px] flex items-center justify-start gap-[12px]">
                    <Skeleton className="h-[43px] w-[43px] rounded-[8px]" />
                    <div>
                      <Skeleton className="mb-2 h-[18px] w-[100px] rounded-[8px]" />
                      <Skeleton className="h-[18px] w-[100px] rounded-[8px]" />
                    </div>
                  </div>
                  <div className="flex items-center justify-start gap-[12px]">
                    <Skeleton className="h-[43px] w-[43px] rounded-[8px]" />
                    <div>
                      <Skeleton className="mb-2 h-[18px] w-[100px] rounded-[8px]" />
                      <Skeleton className="h-[18px] w-[100px] rounded-[8px]" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : data?.length === 0 ? (
        <EmptyTable
          title="لیست جوایز خالی است"
          description="متاسفانه هیچ ایتمی برای نمایش یدا نشد !"
        />
      ) : (
        <>
          <Table dir="rtl" className="hidden border-none lg:table">
            <TableHeader className="border-y border-y-black/10 bg-gray-100">
              <TableRow className="border-none">
                <TableHead className="w-8 truncate p-3 text-right text-xs font-medium text-gray-400">
                  ردیف
                </TableHead>
                <TableHead className="w-16 p-3" />
                <TableHead className="truncate p-3 text-right text-xs font-medium text-gray-400">
                  اتاق
                </TableHead>
                <TableHead className="truncate p-3 text-right text-xs font-medium text-gray-400">
                  کد تخفیف
                </TableHead>
                <TableHead className="truncate p-3 text-right text-xs font-medium text-gray-400">
                  مبلغ تخفیف
                </TableHead>
                <TableHead className="truncate p-3 text-right text-xs font-medium text-gray-400">
                  امتیاز مورد نیاز
                </TableHead>
                <TableHead className="truncate p-3 text-right text-xs font-medium text-gray-400">
                  تاریخ انقضای کد تخفیف
                </TableHead>
                <TableHead className="w-[30%] truncate text-right text-xs font-medium" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.map((item, index) => (
                <TableRow
                  key={index}
                  className={cn(
                    'bg-white hover:bg-white',
                    index + 1 !== data.length
                      ? 'border-b border-b-black/10'
                      : 'border-b-0',
                  )}
                >
                  <TableCell className="w-[30px] p-3">
                    <div className="flex h-[30px] w-full items-center justify-center rounded-[5px] bg-gray-100">
                      <span className="text-num-en block text-[12px] font-normal text-black">
                        {handleZeroBeforeNumber(index + 1)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="w-[50px] p-3">
                    <div className="relative flex size-[50px] shrink-0 items-center justify-center overflow-hidden rounded-[5px] border border-black/10 bg-gray-100 p-1">
                      <Image
                        alt={
                          item.discount_type === 'hotel'
                            ? item.hotel.hotel_name
                            : item.room.hotel_name
                        }
                        width={40}
                        height={40}
                        src={
                          item.discount_type === 'hotel'
                            ? item.hotel.main_image || zarvantripLogo.src
                            : item.room.hotel_main_image || zarvantripLogo.src
                        }
                        className="absolute left-0 top-0 h-full w-full object-cover"
                      />
                    </div>
                  </TableCell>
                  <TableCell className="p-3">
                    <Tooltip
                      content={
                        item.discount_type === 'room'
                          ? `${item.room.hotel_name} - ${item.room.title}`
                          : item.hotel.hotel_name
                      }
                    >
                      <span className="block max-w-[30ch] truncate text-right text-xs font-medium text-gray-600">
                        {item.discount_type === 'room'
                          ? `${item.room.hotel_name} - ${item.room.title}`
                          : item.hotel.hotel_name}
                      </span>
                    </Tooltip>
                  </TableCell>
                  <TableCell className="p-3">
                    <span className="block truncate text-right text-xs font-medium text-gray-600">
                      ********
                    </span>
                  </TableCell>
                  <TableCell className="p-3">
                    <span className="block truncate text-right text-xs font-medium text-gray-600">
                      {`${numberSeparation(item.discount_value)} تومان`}
                    </span>
                  </TableCell>
                  <TableCell className="p-3">
                    <span className="block truncate text-right text-xs font-medium text-gray-600">
                      {`${numberSeparation(item.required_points)} امتیاز`}
                    </span>
                  </TableCell>
                  <TableCell className="p-3">
                    <span className="block truncate text-right text-xs font-medium text-gray-600">
                      {item.expires_at || '-'}
                    </span>
                  </TableCell>
                  <TableCell className="flex items-center justify-end gap-3 p-3">
                    <button
                      onClick={() => {
                        if (customerClubPoints.points >= item.required_points) {
                          setAcceptRulesDialogOpened(true);
                          setRules(item.activation_rules);
                          setCode(item.code);
                          setType(item.discount_type);
                        } else {
                          toast({
                            title: 'امتیاز کافی نیست',
                            description: `برای فعال‌سازی این آیتم به ${item.required_points} امتیاز نیاز دارید.`,
                            theme: 'theme',
                          });
                        }
                      }}
                      className={
                        'flex h-[40px] w-[125px] items-center justify-center rounded-md border border-black/20 bg-white text-black transition-all duration-500 hover:bg-gray-100 disabled:bg-gray-100 disabled:text-gray-600'
                      }
                    >
                      <span className="text-xs font-medium text-current">
                        دریافت جایزه
                      </span>
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="mt-5 block lg:hidden">
            <div className="flex flex-col">
              {data?.map((item, index) => (
                <div
                  key={index}
                  className={
                    'mb-3 border-b-[1.5px] border-b-black/10 bg-transparent py-3 hover:bg-transparent'
                  }
                >
                  <div className="mb-[25px] flex items-center justify-between gap-3">
                    <div className="flex items-center justify-start gap-[12px]">
                      <div className="relative flex h-[60px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-black/10 bg-gray-100 p-1">
                        <Image
                          alt={
                            item.discount_type === 'hotel'
                              ? item.hotel.hotel_name
                              : item.room.hotel_name
                          }
                          src={
                            item.discount_type === 'hotel'
                              ? item.hotel.main_image || zarvantripLogo.src
                              : item.room.hotel_main_image || zarvantripLogo.src
                          }
                          width={60}
                          height={60}
                          className="absolute left-0 top-0 h-full w-full object-cover"
                        />
                      </div>
                      <div>
                        <span className="mb-2 block w-full truncate text-right text-[12px] font-semibold text-black">
                          {item.discount_type === 'room'
                            ? item.room.hotel_name
                            : item.hotel.hotel_name}
                        </span>
                        {item.discount_type === 'room' && (
                          <span className="block w-full truncate text-right text-[10px] font-semibold text-gray-500">
                            {item.room.hotel_name}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      className="flex h-[40px] w-[105px] shrink-0 items-center justify-center rounded-[7px] border border-black/20 bg-white text-black transition-all duration-500 hover:bg-gray-100 disabled:bg-gray-100 disabled:text-gray-600"
                      onClick={() => {
                        if (customerClubPoints.points >= item.required_points) {
                          setAcceptRulesDialogOpened(true);
                          setRules(item.activation_rules);
                          setCode(item.code);
                          setType(item.discount_type);
                        } else {
                          toast({
                            title: 'امتیاز کافی نیست',
                            description: `برای فعال‌سازی این آیتم به ${item.required_points} امتیاز نیاز دارید.`,
                            theme: 'theme',
                          });
                        }
                      }}
                    >
                      <span className="text-[10px] font-semibold text-current">
                        دریافت جایزه
                      </span>
                    </button>
                  </div>
                  <div className="mb-[25px] flex items-center justify-start gap-[10px]">
                    <div className="flex h-[43px] w-[43px] shrink-0 items-center justify-center rounded-[7px] bg-gray-100">
                      <IconsaxIcons
                        name="DocumentText"
                        className="h-[20px] w-[20px] text-black"
                      />
                    </div>
                    <div>
                      <span className="mb-1 block truncate text-right text-[12px] font-bold text-black">
                        اتاق :
                      </span>
                      <span className="block truncate text-right text-[10px] font-medium text-gray-600">
                        {item.discount_type === 'room'
                          ? item.room.title
                          : item.hotel.hotel_name}
                      </span>
                    </div>
                  </div>
                  <div className="mb-[25px] flex items-center justify-start gap-[10px]">
                    <div className="flex h-[43px] w-[43px] shrink-0 items-center justify-center rounded-[7px] bg-gray-100">
                      <IconsaxIcons
                        name="DiscountShape"
                        className="h-[20px] w-[20px] text-black"
                      />
                    </div>
                    <div>
                      <span className="mb-1 block truncate text-right text-[12px] font-bold text-black">
                        کد تخفیف :
                      </span>
                      <div>
                        <span className="block truncate text-right text-[10px] font-medium text-gray-600">
                          ********
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mb-[25px] flex items-center justify-start gap-[10px]">
                    <div className="flex h-[43px] w-[43px] shrink-0 items-center justify-center rounded-[7px] bg-gray-100">
                      <IconsaxIcons
                        name="Money"
                        className="h-[20px] w-[20px] text-black"
                      />
                    </div>
                    <div>
                      <span className="mb-1 block truncate text-right text-[12px] font-bold text-black">
                        مبلغ تخفیف :
                      </span>
                      <span className="block truncate text-right text-[10px] font-medium text-gray-600">
                        {`${numberSeparation(item.discount_value)} تومان`}
                      </span>
                    </div>
                  </div>
                  <div className="mb-[25px] flex items-center justify-start gap-[10px]">
                    <div className="flex h-[43px] w-[43px] shrink-0 items-center justify-center rounded-[7px] bg-gray-100">
                      <IconsaxIcons
                        name="Star1"
                        className="h-[20px] w-[20px] text-black"
                      />
                    </div>
                    <div>
                      <span className="mb-1 block truncate text-right text-[12px] font-bold text-black">
                        امتیاز مورد نیاز :
                      </span>
                      <span className="block truncate text-right text-[10px] font-medium text-gray-600">
                        {`${numberSeparation(item.required_points)} امتیاز`}
                      </span>
                    </div>
                  </div>
                  <div className="mb-[25px] flex items-center justify-start gap-[10px]">
                    <div className="flex h-[43px] w-[43px] shrink-0 items-center justify-center rounded-[7px] bg-gray-100">
                      <IconsaxIcons
                        name="Calendar"
                        className="h-[20px] w-[20px] text-black"
                      />
                    </div>
                    <div>
                      <span className="mb-1 block truncate text-right text-[12px] font-bold text-black">
                        تاریخ اعتبار کد تخفیف :
                      </span>
                      <span className="block truncate text-right text-[10px] font-medium text-gray-600">
                        {item.expires_at || '-'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <CustomPagination
            count={paginationCount || 12}
            activeIndex={paginationActiveIndex}
            setActiveIndex={setPaginationActiveIndex}
          />
        </>
      )}
    </section>
  );
}
