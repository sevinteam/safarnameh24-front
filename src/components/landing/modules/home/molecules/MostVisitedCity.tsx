import Link from 'next/link';
import Image from 'next/image';

type Props = {
  id: number;
  name: string;
  slug: string;
  image: string;
  province: string;
  hotels_number: number;
  priority?: boolean;
};

// ---------------------------

export default function MostVisitedCity(props: Props) {
  const { hotels_number, image, name, province, slug, priority = false } = props;
  const href = slug
    ? `/hotel/${encodeURIComponent(slug)}`
    : `/hotel?city=${encodeURIComponent(name)}&province=${encodeURIComponent(province)}`;

  return (
    <Link href={href} className="group relative flex cursor-pointer flex-col">
      {/* Image */}
      <div className="h-52 overflow-hidden rounded-2xl bg-zinc-200">
        {image && (
          <Image
            alt={name}
            src={
              image.startsWith('http://')
                ? image.replace('http://', 'https://')
                : image
            }
            width={300}
            height={300}
            priority={priority}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            quality={75}
            sizes="(max-width: 640px) 176px, 240px"
            referrerPolicy="no-referrer"
            className="full-size object-cover"
          />
        )}
      </div>

      {/* Number of residence */}
      <div className="flex-center absolute right-3.5 top-3.5 h-6 gap-1 rounded-lg bg-zinc-100 px-3 pt-1 text-cs07 font-bold text-zinc-800 opacity-100 transition-all duration-200 ease-in-out md:top-0 md:opacity-0 md:group-hover:top-3 md:group-hover:opacity-100 xl:h-7 xl:text-cs75">
        <span>{hotels_number ? hotels_number : 'بدون'}</span>
        <span>اقامتگاه</span>
      </div>

      {/* Province | City */}
      <div className="mt-4 flex items-center gap-1 truncate text-sm font-extrabold md:text-cs09">
        <span className="text-zinc-800">{province}</span>
        <span>,</span>
        <span className="text-zinc-500">{name}</span>
      </div>
    </Link>
  );
}
