import { cn } from '@/utils/utils';
import Link from 'next/link';
import Image from 'next/image';

import logo from '@/assets';
import { routes } from '@/config/routes';

type Props = {
  className?: string;
  showTitle?: boolean;
  showSubtitle?: boolean;
  imageClassName?: string;
};

// ------------------------------

export function Brand(props: Props) {
  const { className, imageClassName } = props;

  const title = 'زروان تریپ ';
  const subtitle = 'آژانس رزرو آنلاین هتل';

  return (
    <Link
      href={routes.index}
      className={cn('flex w-fit items-center gap-3 text-right', className)}
    >
      <Image
        priority
        quality={80}
        sizes="80px"
        src={logo}
        alt={title}
        className={cn(
          'h-12 w-auto shrink-0 object-contain',
          imageClassName,
        )}
      />

      <div className="flex flex-col gap-1 text-sm font-extrabold capitalize">
        <span>{title}</span>
        <span>{subtitle}</span>
      </div>
    </Link>
  );
}
