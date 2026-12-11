'use client';

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import Link from 'next/link';
import Image from 'next/image';

import { ChevronLeft, User } from 'lucide-react';
import { items } from './molecules/user-profile/constants';
import { GETPersonalProfile } from '@/types/dashboard/api/get';
import { LogoutButton } from './molecules/user-profile/logout-button';

type Props = {
  userInfo?: GETPersonalProfile;
};

// --------------------------------------------

export default function UserProfile(props: Props) {
  const { userInfo } = props;

  const user = {
    phoneNumber: userInfo?.phone_number ?? '',
    wallet:
      userInfo?.wallet?.balance_formatted ??
      (typeof userInfo?.wallet?.balance === 'number'
        ? `${userInfo.wallet.balance.toLocaleString('fa-IR')} تومان`
        : ''),
    name:
      userInfo && (userInfo.first_name || userInfo.last_name)
        ? `${userInfo.first_name || ''} ${userInfo.last_name || ''}`.trim()
        : 'حساب کاربری',
  };

  const image = userInfo?.image;
  const profileUrl = '/dashboard/profile';

  return (
    <>
      {/* Small-screen */}
      <Drawer>
        <DrawerTrigger className="flex-center size-11 rounded-full bg-neutral-100 transition lg:hidden">
          <User className="size-5 text-neutral-500" />
        </DrawerTrigger>

        <DrawerContent>
          <DrawerHeader className="hidden">
            <DrawerTitle className="hidden"></DrawerTitle>
            <DrawerDescription className="hidden"></DrawerDescription>
          </DrawerHeader>

          <Link
            href={profileUrl}
            className="flex items-center gap-3 border-b pb-4"
          >
            <div className="flex-center relative size-12 overflow-hidden rounded-full border">
              {image ? (
                <Image fill src={image} alt="user-avatar" />
              ) : (
                <User className="size-5 text-neutral-400" />
              )}
            </div>

            <div className="grid gap-1 text-sm font-medium">
              <span className="truncate">{user.name}</span>
              <span className="text-neutral-500">{user.phoneNumber}</span>
            </div>

            <ChevronLeft className="mr-auto size-5 shrink-0 text-neutral-400" />
          </Link>

          <div className="divide-y">
            {items.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex w-full items-center gap-2.5 py-4"
              >
                <item.icon className="size-5 shrink-0 text-neutral-500" />
                <span className="text-sm font-semibold text-neutral-800">
                  {item.label}
                </span>

                {item.id === 'wallet' && (
                  <span className="mr-auto text-sm font-medium text-neutral-500">
                    {user.wallet}
                  </span>
                )}
              </Link>
            ))}
          </div>

          <LogoutButton />
        </DrawerContent>
      </Drawer>

      {/* Large-screen */}
      <DropdownMenu dir="rtl">
        <DropdownMenuTrigger className="lg:flex-center hidden size-11 rounded-full bg-cs-red/10 transition">
          <User className="size-5 text-cs-red" />
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          sideOffset={12}
          className="min-w-64 rounded-xl px-4"
        >
          <Link
            href={profileUrl}
            className="flex items-center gap-3 border-b py-4"
          >
            <div className="flex-center relative size-12 overflow-hidden rounded-full border">
              {image ? (
                <Image fill src={image} alt="user-avatar" />
              ) : (
                <User className="size-5 text-neutral-400" />
              )}
            </div>

            <div className="grid gap-1 text-sm font-medium">
              <span className="max-w-40 truncate">{user.name}</span>
              <span className="text-neutral-500">{user.phoneNumber}</span>
            </div>

            <ChevronLeft className="mr-auto size-5 text-neutral-400" />
          </Link>

          <div className="divide-y">
            {items.map((item) => (
              <DropdownMenuItem
                key={item.id}
                className="p-0 focus:bg-transparent"
              >
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex w-full items-center gap-2.5 py-3.5"
                >
                  <item.icon className="!size-5 shrink-0 text-neutral-500" />
                  <span className="text-sm font-semibold text-neutral-800">
                    {item.label}
                  </span>

                  {item.id === 'wallet' && (
                    <span className="mr-auto text-sm font-medium text-neutral-500">
                      {user.wallet}
                    </span>
                  )}
                </Link>
              </DropdownMenuItem>
            ))}
          </div>

          <LogoutButton />
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
