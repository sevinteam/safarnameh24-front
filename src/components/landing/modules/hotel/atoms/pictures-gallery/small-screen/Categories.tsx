import 'swiper/css';
import '@/styles/swiper.css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

import { TGallery } from '@/types/landing';
import { Swiper, SwiperSlide } from 'swiper/react';
import { ResilientHotelImage } from '../../../molecules/pictures/hotelImageUtils';

type Props = {
  categories: TGallery;
  categoryIndex: number;
  setCategoryIndex: (index: number) => void;
  hotelName?: string;
  cityName?: string;
};

// --------------------------------

export default function Categories(props: Props) {
  const { categories, categoryIndex, setCategoryIndex, hotelName, cityName } = props;
  const hotelLabel = hotelName
    ? hotelName.trim().startsWith('هتل')
      ? hotelName.trim()
      : `هتل ${hotelName.trim()}`
    : 'هتل';
  const hotelContext = `${hotelLabel}${cityName && !hotelLabel.includes(cityName) ? ` در ${cityName}` : ''}`;

  return (
    <div className="-mx-6 overflow-hidden">
      <Swiper
        spaceBetween={15}
        className="h-full"
        slidesPerView={'auto'}
        slidesOffsetAfter={20}
        slidesOffsetBefore={20}
      >
        {categories?.map(
          (picture, index) =>
            picture.images[0] && (
              <SwiperSlide
                key={index}
                onClick={() => setCategoryIndex(index)}
                className={`max-w-32 bg-zinc-800 overflow-hidden border-2 rounded-xl ${
                  categoryIndex === index
                    ? 'border-white'
                    : 'border-transparent'
                }`}
              >
                <ResilientHotelImage
                  fill
                  alt={`گالری ${picture.title || 'تصاویر'} ${hotelContext}`}
                  src={picture.images[0]}
                  className="object-cover"
                />
              </SwiperSlide>
            ),
        )}
      </Swiper>
    </div>
  );
}
