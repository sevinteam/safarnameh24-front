import {
  clearAuthCookies,
  clearAuthTokens,
  getStoredRefreshToken,
} from '@/utils/authCookies';

import { LogOut } from 'lucide-react';
import { axiosInstance } from '@/utils/axios';
import { useMutation } from '@tanstack/react-query';

// --------------------------------------------

export function LogoutButton() {
  const { mutate, status } = useMutation({
    mutationFn: () => {
      return axiosInstance({
        method: 'POST',
        url: '/auth/logout/',
        data: {
          refresh_token: getStoredRefreshToken(),
        },
      });
    },
    onError: (error) => {
      console.error(error);
    },
    onSuccess: () => {
      clearAuthTokens();
      sessionStorage.removeItem('upn');
      clearAuthCookies();
      window.location.reload();
    },
  });

  return (
    <button
      onClick={() => mutate()}
      disabled={status === 'pending'}
      className={'flex w-full items-center gap-2.5 border-t py-4'}
    >
      <LogOut className="size-5 text-neutral-500" />

      <span className="text-sm font-semibold text-neutral-800">
        خروج از حساب کاربری
      </span>
    </button>
  );
}
