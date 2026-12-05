'use client';

import clsx from 'clsx';
import Link from 'next/link';

import { Book, Flash, Home2 } from 'iconsax-react';
import { usePathname } from 'next/navigation';

const BOTTOM_BAR_ICONS = {
  Home2,
  Book,
  Flash,
} as const;

type BottomBarIconName = keyof typeof BOTTOM_BAR_ICONS;

type Props = {
  href: string;
  title: string;
  icon: BottomBarIconName;
};

// -----------------------------

export function BottomBarItem(props: Props) {
  const { title, icon, href } = props;

  const pathname = usePathname();
  const isActive = href === '/' ? pathname === href : pathname.startsWith(href);
  const IconComponent = BOTTOM_BAR_ICONS[icon];

  return (
    <Link
      href={href}
      className="flex flex-col items-center gap-1 overflow-hidden"
    >
      <IconComponent
        size={18}
        variant={isActive ? 'Bold' : 'Outline'}
        color={isActive ? '#27272a' : '#71717a'}
      />

      <span
        className={clsx(
          'text-[clamp(0.65rem,3vw,0.75rem)] font-bold text-zinc-500',
          isActive && 'text-zinc-800',
        )}
      >
        {title}
      </span>
    </Link>
  );
}
