import Image from 'next/image';
import image from '@/assets/images/hero-section.svg';
import SearchAndFilter from './molecules/SearchAndFilter';

// ---------------------------

export function HeroSection() {
  return (
    <section className="relative mb-6 hidden w-full max-w-7xl lg:block">
      <div className="relative -mx-8 h-[26rem] overflow-hidden bg-neutral-200 xl:rounded-[2rem]">
        <Image src={image} alt="Hero Section" fill className="object-cover" />
      </div>

      <SearchAndFilter />
    </section>
  );
}
