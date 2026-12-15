import 'swiper/css';
import 'swiper/css/pagination';
import '@/styles/swiper-pagination.css';

import { Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';
import { ResilientHotelImage } from '../../../molecules/pictures/hotelImageUtils';

type Props = {
  pictures: string[];
  ref: React.RefObject<SwiperType | null>;
  setActiveIndex: (index: number) => void;
  hotelName?: string;
  cityName?: string;
  categoryTitle?: string;
};

// --------------------------------

export default function Pictures(props: Props) {
  const { pictures, ref, setActiveIndex, hotelName, cityName, categoryTitle } = props;

  const normalizedCategory =
    categoryTitle && categoryTitle !== 'پیشفرض' ? `${categoryTitle} ` : '';
  const hotelLabel = hotelName
    ? hotelName.trim().startsWith('هتل')
      ? hotelName.trim()
      : `هتل ${hotelName.trim()}`
    : 'هتل';
  const hotelContext = `${hotelLabel}${cityName && !hotelLabel.includes(cityName) ? ` در ${cityName}` : ''}`;

  return (
    <div className="full-size">
      <Swiper
        slidesPerView={1}
        initialSlide={0}
        modules={[Pagination]}
        pagination={{
          enabled: true,
          clickable: true,
          dynamicBullets: true,
        }}
        className="swiper-pagination-dynamic-custom"
        onSwiper={(swiper) => {
          ref.current = swiper;
          if (swiper.activeIndex !== 0) {
            swiper.slideTo(0, 0);
          }
        }}
        onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
      >
        {pictures?.map(
          (image, index) =>
            image && (
              <SwiperSlide
                key={`${image}-${index}`}
                className="bg-zinc-800 select-none overflow-hidden"
              >
                <ResilientHotelImage
                  fill
                  src={image}
                  alt={`عکس ${normalizedCategory}${hotelContext} - تصویر ${index + 1}`}
                  className="object-cover"
                />

                <div className="absolute pointer-events-none inset-0 top-2/3 bg-gradient-to-t from-[#0E0E0E]/50 to-transparent" />
              </SwiperSlide>
            ),
        )}
      </Swiper>
    </div>
  );
}
