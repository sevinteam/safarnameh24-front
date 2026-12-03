// Importing part
import { userFetchedInfoContext } from '@/components/dashboard/page';
import { GETPersonalProfile } from '@/types/dashboard/api/get';
import { useContext } from 'react';

// Creating and exporting useUserInfo custom hook which takes info of user which was once fetched while getting inside dashboard pages
// Via React context
const DEFAULT_USER_INFO: GETPersonalProfile = {
  level_name: '',
  address: '',
  email: '',
  first_name: '',
  image: '',
  last_name: '',
  level: 0,
  national_code: '',
  postal_code: '',
  phone_number: '',
  card_numbers: [],
};

export default function useUserInfo(): GETPersonalProfile {
  const context = useContext(userFetchedInfoContext);
  const raw = context?.data;
  if (!raw) {
    return DEFAULT_USER_INFO;
  }

  return {
    ...DEFAULT_USER_INFO,
    ...raw,
    card_numbers: Array.isArray(raw.card_numbers) ? raw.card_numbers : [],
  };
}
