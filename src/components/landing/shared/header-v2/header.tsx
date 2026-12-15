'use client';

import { usePathname, useRouter } from 'next/navigation';

import { Brand } from '@/components/landing/shared';

import { cn } from '@/utils/utils';
import { Container } from '@/components/landing/shared/';
// import AuthHandler from '../molecules/auth-handler';
// import CombineActions from '../molecules/combine-actions';
import Menu from './menu';
import Navbar from './navbar';
import { useQuery } from '@tanstack/react-query';
import { generalInstance } from '@/utils/services';
import NavLinks from '../header/NavLinks';
import CombineActions from './combine-actions';
import AuthHandler from './auth-handler';
// import { checkIsStickyHeader } from '../../model/utils';
// import { ThemeSwitcher } from '@/components/common/theme-switcher';

// ------------------------------

export function HeaderV2() {
  const pathname = usePathname();
  // const isSticky = checkIsStickyHeader(pathname);

  return (
    <header
      className={cn(
        'w-full border-b bg-white',
        'sticky inset-x-0 top-0 z-30 transition-transform duration-300 ease-in-out will-change-transform',
        // isSticky &&
        //   'sticky inset-x-0 top-0 z-50 transition-transform duration-300 ease-in-out will-change-transform',
      )}
    >
      <Container className="xl:px-5">
        <div className="flex h-20 items-center justify-between gap-6 xl:gap-12">
          <Brand />

          <div className="mr-8 hidden lg:block">
            <NavLinks />
          </div>

          <div className="flex-center gap-2 sm:gap-3">
            <CombineActions />
            <AuthHandler />
            <Menu />
          </div>
        </div>
      </Container>
    </header>
  );
}
