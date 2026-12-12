'use client';

import { cn } from '@/utils/utils';
import { LogIn, User } from 'lucide-react';

import { useUserAccountContext } from '@/context/UserAccountContext';

type Props = {
  className?: string;
  variant?: 'small' | 'large';
  secondaryOnClick?: () => void;
};

// ---------------------------------

export function LoginTrigger(props: Props) {
  const { variant = 'small', className, secondaryOnClick } = props;

  const { toggle } = useUserAccountContext();

  return (
    <button
      onClick={() => {
        toggle();
        secondaryOnClick && secondaryOnClick();
      }}

      className={cn(
        'flex-center aspect-square h-11 gap-1.5 rounded-full bg-zinc-100 transition hover:bg-zinc-200/50 lg:aspect-auto lg:h-10 lg:rounded-xl lg:px-4',
        className,
      )}
    >
      <LogIn className="hidden size-5 text-neutral-600 lg:block" />
      <User className="size-5 text-neutral-600 lg:hidden" />

      <span
        className={cn(
          'text-sm font-semibold text-neutral-800',
          variant === 'small' ? 'hidden lg:block' : '',
        )}
      >
        ورود
      </span>
    </button>
  );
}
