'use client';

import { useCheckAuth } from '@/hooks';
import UserProfile from '../auth/UserProfile';
import { axiosInstance } from '@/utils/axios';
import { GETPersonalProfile } from '@/types/dashboard/api/get';
import { useQuery } from '@tanstack/react-query';

import { LoaderCircle } from 'lucide-react';
import { LoginTrigger } from './login-trigger';

// ------------------------------

export default function AuthHandler() {
  const { isAuthenticated, loading: authLoading } = useCheckAuth();

  const { isLoading: profileLoading, data: personalData } =
    useQuery<GETPersonalProfile>({
      enabled: isAuthenticated && !authLoading,
      retry: false,
      staleTime: 0,
      refetchOnMount: 'always',
      refetchOnWindowFocus: true,
      queryKey: ['natural-profiles'],
      queryFn: () =>
        axiosInstance('/natural-profiles/').then((data) => data.data),
    });

  if (authLoading || profileLoading) {
    return (
      <div className="flex-center size-10">
        <LoaderCircle className="size-5 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <UserProfile userInfo={personalData} />;
  }

  return <LoginTrigger />;
}
