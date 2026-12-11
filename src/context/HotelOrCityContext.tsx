import { usePathname } from 'next/navigation';
import {
  createContext,
  useReducer,
  useContext,
  ReactNode,
  useEffect,
} from 'react';
import { resolveCityNameAndSlug } from '@/lib/seo-cities';

type THotelOrCity = {
  city: string;
  hotel: string;
  citySlug: string;
  province: string;
  hotelSlug: string;
  residenceType?: string;
};

type HotelOrCity = {
  inputValue: string;
  value: THotelOrCity;
  confirmedValue: THotelOrCity;
};

type HotelOrCityAction =
  | {
      type: 'city';
      payload: {
        city: string;
        province: string;
        citySlug?: string;
      };
    }
  | {
      type: 'hotel';
      payload: {
        city: string;
        hotel: string;
        hotelSlug: string;
        citySlug?: string;
        residenceType?: string;
      };
    }
  | { type: 'input-value'; payload: string }
  | { type: 'confirmed-value'; payload?: undefined }
  | { type: 'clear-input-value'; payload?: undefined }
  | {
      type: 'first-render';
      payload: {
        city: string;
        province: string;
        citySlug?: string;
      };
    }
  | {
      type: 'reset';
      payload: undefined;
    };

const hotelOrCityState: THotelOrCity = {
  city: '',
  hotel: '',
  citySlug: '',
  province: '',
  hotelSlug: '',
  residenceType: '',
};

const initialState: HotelOrCity = {
  inputValue: '',
  value: hotelOrCityState,
  confirmedValue: hotelOrCityState,
};

// -----------------------------

const HotelOrCityReducer = (
  state: HotelOrCity,
  action: HotelOrCityAction,
): HotelOrCity => {
  const { type, payload } = action;

  switch (type) {
    case 'city':
      return {
        ...state,
        value: {
          hotel: '',
          hotelSlug: '',
          residenceType: '',
          city: payload.city,
          citySlug: payload.citySlug || '',
          province: payload.province,
        },
      };

    case 'hotel':
      return {
        ...state,
        value: {
          province: '',
          city: payload.city,
          hotel: payload.hotel,
          hotelSlug: payload.hotelSlug,
          citySlug: payload.citySlug || '',
          residenceType: payload.residenceType || '',
        },
      };

    case 'confirmed-value':
      return { ...state, confirmedValue: state.value };

    case 'input-value':
      return { ...state, inputValue: payload };

    case 'clear-input-value':
      return { ...state, inputValue: '' };

    case 'first-render':
      return {
        ...state,
        value: {
          hotel: '',
          hotelSlug: '',
          residenceType: '',
          city: payload.city,
          citySlug: payload.citySlug || '',
          province: payload.province,
        },
        confirmedValue: {
          hotel: '',
          hotelSlug: '',
          residenceType: '',
          city: payload.city,
          citySlug: payload.citySlug || '',
          province: payload.province,
        },
      };

    case 'reset':
      return {
        inputValue: '',
        value: hotelOrCityState,
        confirmedValue: hotelOrCityState,
      };

    default:
      return state;
  }
};

const HotelOrCityContext = createContext<HotelOrCity | undefined>(undefined);
const HotelOrCityDispatchContext = createContext<
  React.Dispatch<HotelOrCityAction> | undefined
>(undefined);

// --------------------------------------

function createInitialStateFromPathname(pathname: string): HotelOrCity {
  const segments = (pathname || '').split('/').filter(Boolean);
  const cityFromPath =
    segments.length === 2 && segments[0] === 'hotel' ? segments[1] : '';

  if (cityFromPath) {
    const resolved = resolveCityNameAndSlug(cityFromPath);
    const synced: THotelOrCity = {
      hotel: '',
      hotelSlug: '',
      city: resolved?.name || cityFromPath,
      citySlug: resolved?.slug || '',
      province: resolved?.province || resolved?.name || cityFromPath,
    };
    return {
      inputValue: '',
      value: synced,
      confirmedValue: synced,
    };
  }

  return initialState;
}

export const HotelOrCityProvider = ({
  children,
}: Readonly<{ children: ReactNode }>) => {
  const pathname = usePathname();
  const [state, dispatch] = useReducer(
    HotelOrCityReducer,
    pathname,
    createInitialStateFromPathname,
  );

  // === Initial-state in first-render
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const cityParam = params.get('city');
    const provinceParam = params.get('province');

    const segments = pathname.split('/').filter(Boolean);
    const cityFromPath =
      segments.length === 2 && segments[0] === 'hotel' ? segments[1] : '';

    const rawCity = cityParam || cityFromPath;

    if (rawCity) {
      const resolved = resolveCityNameAndSlug(rawCity);
      dispatch({
        type: 'first-render',
        payload: {
          city: resolved?.name || rawCity,
          citySlug: resolved?.slug || '',
          province: provinceParam || resolved?.province || resolved?.name || rawCity,
        },
      });
    } else {
      dispatch({
        type: 'reset',
        payload: undefined,
      });
    }
  }, [pathname]);

  return (
    <HotelOrCityContext.Provider value={state}>
      <HotelOrCityDispatchContext.Provider value={dispatch}>
        {children}
      </HotelOrCityDispatchContext.Provider>
    </HotelOrCityContext.Provider>
  );
};

export const useHotelOrCityContext = () => {
  const context = useContext(HotelOrCityContext);
  if (context === undefined) {
    throw new Error(
      '"useHotelOrCityContext" must be used in "HotelOrCityProvider"',
    );
  }
  return context;
};

export const useHotelOrCityDispatch = () => {
  const context = useContext(HotelOrCityDispatchContext);
  if (context === undefined) {
    throw new Error(
      '"useHotelOrCityDispatch" must be used in "HotelOrCityProvider"',
    );
  }
  return context;
};