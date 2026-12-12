'use client';

import {
  LogIn,
  MoveLeft,
  ArrowLeft,
  ChevronLeft,
  Menu as MenuIcon,
  ClipboardCheck,
  Headphones,
} from 'lucide-react';

import {
  Sheet,
  SheetClose,
  SheetTitle,
  SheetHeader,
  SheetContent,
  SheetTrigger,
  SheetDescription,
} from '@/components/ui/sheet';

import Link from 'next/link';
import { Brand } from '@/components/landing/shared';

import { usePathname } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { NAV_ITEMS } from './constants';
import { useQuery } from '@tanstack/react-query';
import { generalInstance } from '@/utils/services';
import { Data, FALLBACK_NAV_LINKS } from '../header/NavLinks';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/utils/utils';
import { useState } from 'react';
import { LoginTrigger } from './login-trigger';

// ------------------------------

export default function Menu() {
  const pathname = usePathname();

  const {
    data: rawData,
    isPending,
    isError,
  } = useQuery<any>({
    queryKey: ['header-menus'],
    queryFn: async () => {
      const response = await generalInstance.get('/config/header-menus/');
      return response.data;
    },
  });

  const [isOpen, setOpen] = useState(false);
  const closeModal = () => setOpen(false);

  const data = Array.isArray(rawData?.data)
    ? rawData.data
    : Array.isArray(rawData)
      ? rawData
      : [];

  const navItems: Data[] =
    !isPending && (isError || data.length === 0) ? FALLBACK_NAV_LINKS : data;

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetTrigger className="p-2 lg:hidden">
        <MenuIcon className="size-5" />
      </SheetTrigger>

      <SheetContent
        side="left"
        className={'flex w-full flex-col gap-0 rounded-none p-0 sm:w-96'}
      >
        <SheetHeader className="h-20 flex-row items-center justify-between gap-2 border-b px-4">
          <Brand />

          <SheetClose className="p-2">
            <ArrowLeft className="size-5" />
          </SheetClose>

          <SheetTitle className={'hidden'}></SheetTitle>
          <SheetDescription className={'hidden'}></SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col overflow-auto p-4">
          {isPending ? (
            <div className="flex-center gap-4">
              {Array(5)
                .fill(null)
                .map((_, index) => (
                  <Skeleton key={index} className="h-6 w-20" />
                ))}
            </div>
          ) : (
            navItems.map((item) => {
              const href = item.page.path;
              const isActive =
                href === '/' ? pathname === href : pathname.startsWith(href);

              return (
                <Button
                  key={href}
                  onClick={closeModal}
                  className={'h-12 w-full justify-start'}
                  variant={isActive ? 'secondary' : 'link'}
                >
                  <Link
                    href={href}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 font-semibold',
                      isActive ? 'text-black' : 'text-neutral-500',
                    )}
                  >
                    <span>{item.title}</span>

                    <ChevronLeft className="mr-auto" />
                  </Link>
                </Button>
              );
            })
          )}
        </div>

        <div className="mt-auto grid grid-cols-2 gap-3 border-t p-4">
          <Button variant={'secondary'} className={'h-12 font-semibold'}>
            <ClipboardCheck />
            <span>پیگیری رزرو</span>
          </Button>

          <Button variant={'secondary'} className={'h-12 font-semibold'}>
            <Headphones />
            <span>پشتیبانی</span>
          </Button>

          {/* <LoginTrigger
            variant="large"
            secondaryOnClick={closeModal}
            className="col-span-2 aspect-auto h-12 justify-start gap-2.5 px-5"
          /> */}
        </div>
      </SheetContent>
    </Sheet>
  );
}
