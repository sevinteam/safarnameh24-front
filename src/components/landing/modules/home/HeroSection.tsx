import Image from 'next/image';
import heroImage from '@/assets/images/hero-section.webp';
import SearchAndFilter from './molecules/SearchAndFilter';

// ---------------------------

export function HeroSection() {
  return (
    <section className="relative mb-6 hidden h-[24rem] w-full max-w-7xl lg:block">
      <div className="relative h-full overflow-hidden xl:rounded-[2rem]">
        <div className="absolute inset-x-0 top-0 z-20 h-1/2 bg-gradient-to-b from-[--clr-main-light]" />

        <Image
          fill
          priority
          fetchPriority="high"
          quality={75}
          sizes="(min-width: 1024px) 1280px, 1px"
          src={heroImage}
          alt="زروان تریپ  - رزرو آنلاین هتل در سراسر ایران با بهترین قیمت"
          className="z-10 object-cover"
        />
      </div>

      <SearchAndFilter />
    </section>
  );
}
