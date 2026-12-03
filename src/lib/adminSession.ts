import { axiosInstance } from '@/utils/axios';
import {
  clearAuthCookies,
  clearAuthTokens,
  extractTokensFromResponse,
  getStoredAccessToken,
  getStoredRefreshToken,
  hasAuthHint,
  saveAuthTokens,
  setAuthCookies,
} from '@/utils/authCookies';
import { convertToEnglishDigits } from '@/utils';

export interface AdminProfileInfo {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  image: string | null;
}

export type AdminSessionResult =
  | {
      status: 'authorized';
      admin: AdminProfileInfo;
      ticketingBackendReady: boolean;
    }
  | {
      status: 'unauthenticated';
      message: string;
    }
  | {
      status: 'forbidden';
      message: string;
    }
  | {
      status: 'error';
      message: string;
    };

export function toPersianDigits(value: string | number): string {
  return String(value ?? '').replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

/**
 * Normalizes any Persian/Arabic/Latin mobile input to a clean 10-digit suffix (9xxxxxxxxx).
 */
export function normalizeIranMobileSuffix(raw: string): string {
  let cleaned = convertToEnglishDigits(raw || '').replace(/[^\d]/g, '');
  if (cleaned.startsWith('0098') && cleaned.length > 4) {
    cleaned = cleaned.slice(4);
  } else if (cleaned.startsWith('98') && cleaned.length > 2) {
    cleaned = cleaned.slice(2);
  }
  cleaned = cleaned.replace(/^0+/, '');
  return cleaned.slice(0, 10);
}

export function isValidIranMobileSuffix(suffix: string): boolean {
  return /^9\d{9}$/.test(suffix);
}

async function fetchServerSession(accessToken?: string | null): Promise<Response> {
  const headers: Record<string, string> = {};
  const token = accessToken ?? getStoredAccessToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return fetch('/api/admins/session', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers,
  });
}

async function tryRefreshTokens(): Promise<string | undefined> {
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken && !hasAuthHint()) {
    return undefined;
  }

  const refreshRes = await fetch('/api/v1/token/refresh/', {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(refreshToken ? { refresh: refreshToken } : {}),
  });

  if (!refreshRes.ok) {
    return undefined;
  }

  try {
    const payload = await refreshRes.json();
    const { access, refresh } = extractTokensFromResponse(payload);
    if (access || refresh) {
      saveAuthTokens({ access, refresh });
    }
    setAuthCookies();
    return access;
  } catch {
    return undefined;
  }
}

async function verifyDirectFallback(): Promise<AdminSessionResult> {
  try {
    const [profileRes, adminInitRes] = await Promise.all([
      axiosInstance.get('/natural-profiles/'),
      axiosInstance.get('/hotel/reviews/admin/init/'),
    ]);

    const profileData = profileRes?.data?.data || profileRes?.data || {};
    if (
      ('is_staff' in profileData ||
        'is_superuser' in profileData ||
        'is_admin' in profileData) &&
      profileData.is_staff !== true &&
      profileData.is_superuser !== true &&
      profileData.is_admin !== true
    ) {
      return {
        status: 'forbidden',
        message:
          'حساب کاربری فعلی دسترسی مدیریت (ادمین) ندارد. ورود فقط با شماره ادمین مجاز است.',
      };
    }

    if (!adminInitRes?.data) {
      return {
        status: 'error',
        message: 'تایید دسترسی ادمین از سرور دریافت نشد.',
      };
    }

    return {
      status: 'authorized',
      ticketingBackendReady: false,
      admin: {
        firstName: profileData.first_name || 'ادمین',
        lastName: profileData.last_name || 'پشتیبانی',
        phoneNumber: profileData.phone_number || '',
        image: profileData.image || null,
      },
    };
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status;
    if (status === 401) {
      return {
        status: 'unauthenticated',
        message: 'برای دسترسی به پنل تیکتینگ ابتدا با شماره ادمین وارد شوید.',
      };
    }
    if (status === 403) {
      return {
        status: 'forbidden',
        message:
          'دسترسی غیرمجاز (فقط مخصوص ادمین). کاربران عادی امکان مشاهده تیکت‌های مدیریتی را ندارند.',
      };
    }
    return {
      status: 'error',
      message: 'ارتباط با سرور تایید هویت برقرار نشد. پنل تا رفع خطا قفل است.',
    };
  }
}

/**
 * Strictly verifies both authentication and admin privileges against the backend.
 * Fails closed on any error, 401, or 403.
 */
export async function verifyAdminSession(): Promise<AdminSessionResult> {
  try {
    let res = await fetchServerSession();

    if (res.status === 401) {
      const refreshedAccess = await tryRefreshTokens();
      if (refreshedAccess) {
        res = await fetchServerSession(refreshedAccess);
      }
    }

    if (res.status === 502 || res.status === 504) {
      return verifyDirectFallback();
    }

    const payload = await res.json().catch(() => ({}));

    if (res.status === 401) {
      return {
        status: 'unauthenticated',
        message:
          payload?.message ||
          'برای ورود به پنل تیکتینگ ابتدا با شماره ادمین وارد شوید.',
      };
    }

    if (res.status === 403) {
      return {
        status: 'forbidden',
        message:
          payload?.message ||
          'دسترسی غیرمجاز: حساب کاربری فعلی دسترسی ادمین ندارد.',
      };
    }

    if (res.ok && payload?.isAdmin === true) {
      setAuthCookies();
      return {
        status: 'authorized',
        ticketingBackendReady: Boolean(payload.ticketingBackendReady),
        admin: {
          firstName: payload?.admin?.firstName || 'ادمین',
          lastName: payload?.admin?.lastName || 'پشتیبانی',
          phoneNumber: payload?.admin?.phoneNumber || '',
          image: payload?.admin?.image || null,
        },
      };
    }

    return {
      status: 'error',
      message:
        payload?.message || 'امکان تایید دسترسی ادمین وجود ندارد.',
    };
  } catch {
    return {
      status: 'error',
      message: 'ارتباط با سرور برقرار نشد. دسترسی به صورت امن قفل شد.',
    };
  }
}

export async function logoutAdminSession(): Promise<void> {
  const refreshToken = getStoredRefreshToken();
  try {
    await axiosInstance.post('/auth/logout/', {
      ...(refreshToken ? { refresh_token: refreshToken } : {}),
    });
  } catch {
    // Always clear client tokens even if server logout call fails
  } finally {
    clearAuthTokens();
    clearAuthCookies();
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem('upn');
        sessionStorage.removeItem('admin_ticket_upn');
      } catch {
        // Ignore storage errors
      }
    }
  }
}
