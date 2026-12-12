'use client';

import Link from 'next/link';
import { cn } from '@/utils/utils';

import { NAV_ITEMS } from './constants';
import { usePathname } from 'next/navigation';

// ------------------------------

export default function Navbar() {
  const pathname = usePathname();

  return (
    <div className="hidden items-center lg:flex">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className={cn(
            'relative flex items-center gap-2 px-4 font-semibold',
            item.href === pathname ? 'bg-input/60' : 'opacity-80',
          )}
        >
          <item.icon className="hidden size-5 text-neutral-600 xl:block" />
          <span className="text-sm text-black">{item.label}</span>
        </Link>
      ))}
    </div>
  );
}
