'use client';

import clsx from 'clsx';
import SearchBar from './search/SearchBar';
import { useScrollPosition } from '@/hooks';
import useScrollToBottom from '@/hooks/useScrollToBottom';

type Props = {
  scrollFromTop?: number;
  fixedClassName?: string;
  staticClassName?: string;
  children?: React.ReactNode;
  childrenStatus?: { static?: boolean; fixed?: boolean };
  searchbarStatus?: { static?: boolean; fixed?: boolean };
};

// -----------------------------------------------

export default function StickyArea(props: Props) {
  const {
    children,
    fixedClassName,
    staticClassName,
    scrollFromTop = 300,
    searchbarStatus = { static: true, fixed: true },
    childrenStatus = { static: false, fixed: false },
  } = props;

  const isBottom = useScrollToBottom();
  const scrollPosition = useScrollPosition();

  const showStickyArea = !isBottom && scrollPosition > scrollFromTop;

  return (
    <>
      {/* === Static-Area */}
      <div className={clsx('flex flex-col gap-4 lg:hidden', staticClassName)}>
        {searchbarStatus?.static && <SearchBar />}
        {childrenStatus?.static && children}
      </div>

      {/* === Fixed-Area */}
      <div
        aria-hidden={!showStickyArea}
        className={clsx(
          'fixed inset-x-0 top-0 z-20 flex flex-col gap-4 border-b bg-white px-5 py-4 shadow-[0_0_2rem_rgba(0,0,0,0.1)] transition-transform duration-300 ease-in-out lg:hidden',
          showStickyArea
            ? 'translate-y-0'
            : '-translate-y-full pointer-events-none',
          fixedClassName,
        )}
      >
        {searchbarStatus.fixed && <SearchBar />}
        {childrenStatus?.fixed && children}
      </div>
    </>
  );
}
