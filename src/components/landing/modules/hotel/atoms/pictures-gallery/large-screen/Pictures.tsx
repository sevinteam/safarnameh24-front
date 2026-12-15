import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';
import '@/styles/swiper-pagination.css';
import '@/styles/swiper.css';

import { Swiper, SwiperSlide } from 'swiper/react';
import { Swiper as SwiperType } from 'swiper/types';
import { Navigation, Pagination } from 'swiper/modules';
import { ResilientHotelImage } from '../../../molecules/pictures/hotelImageUtils';

type Props = {
  pictures: string[];
  ref: React.RefObject<SwiperType | null>;
  setActiveIndex: (index: number) => void;
  initialSlide?: number;
  hotelName?: string;
  cityName?: string;
  categoryTitle?: string;
};

// --------------------------------

export default function Pictures(props: Props) {
  const {
    pictures,
    ref,
    setActiveIndex,
    initialSlide = 0,
    hotelName,
    cityName,
    categoryTitle,
  } = props;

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
        initialSlide={initialSlide}
        pagination={{
          enabled: true,
          clickable: true,
          dynamicBullets: true,
        }}
        navigation={{
          enabled: true,
        }}
        modules={[Pagination, Navigation]}
        className="swiper-pagination-dynamic-custom DHotelGallery-swiper"
        onSwiper={(swiper) => {
          ref.current = swiper;
          if (swiper.activeIndex !== initialSlide) {
            swiper.slideTo(initialSlide, 0);
          }
        }}
        onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
      >
        {pictures?.map(
          (image, index) =>
            image && (
              <SwiperSlide
                key={`${image}-${index}`}
                className="select-none overflow-hidden bg-zinc-100"
              >
                <ResilientHotelImage
                  fill
                  src={image}
                  sizes="(max-width: 1024px) 70vw, 704px"
                  alt={`عکس ${normalizedCategory}${hotelContext} - تصویر ${index + 1}`}
                  className="object-cover"
                />

                <div className="pointer-events-none absolute inset-0 top-2/3 bg-gradient-to-t from-[#0E0E0E]/50 to-transparent" />
              </SwiperSlide>
            ),
        )}
      </Swiper>
    </div>
  );
}
