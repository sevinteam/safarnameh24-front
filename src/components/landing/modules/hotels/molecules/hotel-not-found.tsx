import Image from 'next/image';
import Link from 'next/link';

// ------------------------------

type Props = {
  city?: string;
};

export default function HotelNotFound({ city }: Props = {}) {
  return (
    <div className="flex flex-col items-center gap-6 py-8">
      <Image
        width={200}
        height={200}
        alt="not-found"
        src={'/image/logo/not-found.svg'}
        className="max-w-[50%] md:max-w-[30%]"
      />

      <div className="text-center space-y-2">
        <span className="text-cs09 font-bold lg:text-base">
          {city ? `موردی برای شهر ${city} یافت نشد !` : 'هتلی با این مشخصات یافت نشد !'}
        </span>

        <p className="text-zinc-500 text-cs08 font-semibold lg:text-cs85 max-w-md">
          در حال حاضر هتل‌های فعال سامانه در شهرهای تهران، مشهد و اصفهان در دسترس هستند.
        </p>

        <div className="pt-3 flex flex-wrap justify-center gap-2">
          <Link
            href="/hotel/tehran"
            className="rounded-lg bg-zinc-100 hover:bg-cs-blue hover:text-white px-3.5 py-2 text-xs font-bold text-zinc-700 transition-colors"
          >
            هتل‌های تهران (۵۸ هتل)
          </Link>
          <Link
            href="/hotel/mashhad"
            className="rounded-lg bg-zinc-100 hover:bg-cs-blue hover:text-white px-3.5 py-2 text-xs font-bold text-zinc-700 transition-colors"
          >
            هتل‌های مشهد (۱۰۵ هتل)
          </Link>
          <Link
            href="/hotel/isfahan"
            className="rounded-lg bg-zinc-100 hover:bg-cs-blue hover:text-white px-3.5 py-2 text-xs font-bold text-zinc-700 transition-colors"
          >
            هتل‌های اصفهان (۷۵ هتل)
          </Link>
        </div>
      </div>
    </div>
  );
}
