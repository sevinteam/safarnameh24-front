import Image from 'next/image';
import heroImage from '@/assets/images/hero-section.svg';
import SearchAndFilter from './molecules/SearchAndFilter';

const HERO_FADE_GRADIENT = `linear-gradient(
  to bottom,
  var(--clr-main-light) 0%,
  color-mix(in srgb, var(--clr-main-light) 90%, transparent) 5%,
  color-mix(in srgb, var(--clr-main-light) 20%, transparent) 30%,
  color-mix(in srgb, var(--clr-main-light) 20%, transparent) 75%,
  color-mix(in srgb, var(--clr-main-light) 0%, transparent) 100%
)`;

// ---------------------------

export function HeroSection() {
  return (
    <section className="relative mb-4 hidden h-[24rem] w-full max-w-7xl lg:block">
      <div className="relative h-full overflow-hidden bg-neutral-200 xl:rounded-[2rem]">
        <div className="absolute inset-x-0 top-0 z-20 h-1/2 bg-gradient-to-b from-[--clr-main-light]" />

        <Image
          fill
          priority
          src={heroImage}
          alt="Hero Section"
          className="z-10 object-cover"
        />
      </div>

      <SearchAndFilter />
    </section>
  );
}
