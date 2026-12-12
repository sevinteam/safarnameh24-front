import axios, {
  AxiosError,
  InternalAxiosRequestConfig,
} from 'axios';
import {
  clearAuthCookies,
  clearAuthTokens,
  extractTokensFromResponse,
  getStoredAccessToken,
  getStoredRefreshToken,
  hasAuthHint,
  saveAuthTokens,
} from './authCookies';
import {
  DIRECT_API_BASE_URL,
  ensureTrailingSlash,
  isProxyTimeoutOrGatewayError,
  isProxyUnreachable,
  markProxyUnreachable,
} from './proxyFallback';
import {
  reportBackendFailure,
  reportBackendSuccess,
} from './backendStatus';

interface RetryableRequest extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _directFallback?: boolean;
}

const getBaseUrl = () => {
  if (typeof window !== 'undefined') {
    return '/api/v1';
  }
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    (process.env.NODE_ENV === 'development'
      ? 'http://127.0.0.1:8000/api/v1'
      : 'https://cps.safarnameh24.com/api/v1')
  );
};

export const axiosInstance = axios.create({
  baseURL: getBaseUrl(),
  withCredentials: true,
});

// یک Promise مشترک برای جلوگیری از Refresh هم‌زمان
let refreshPromise: Promise<string | undefined> | null = null;

const refreshAccessToken = (): Promise<string | undefined> => {
  if (!refreshPromise) {
    const refreshToken = getStoredRefreshToken();
    refreshPromise = axios
      .post(
        `${getBaseUrl()}/token/refresh/`,
        refreshToken ? { refresh: refreshToken } : {},
        {
          withCredentials: true,
        },
      )
      .then((res) => {
        const { access, refresh } = extractTokensFromResponse(res.data);
        if (access || refresh) {
          saveAuthTokens({ access, refresh });
        }
        return access;
      })
      .catch((err) => {
        clearAuthTokens();
        clearAuthCookies();
        throw err;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};

// ارسال درخواست‌ها همراه با توکن Bearer در صورت وجود و کوکی‌های HttpOnly
axiosInstance.interceptors.request.use(
  (config: RetryableRequest) => {
    const token = getStoredAccessToken();
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (
      typeof window !== 'undefined' &&
      !config._directFallback &&
      isProxyUnreachable()
    ) {
      config._directFallback = true;
      config.baseURL = DIRECT_API_BASE_URL;
      config.withCredentials = false;
      config.url = ensureTrailingSlash(config.url);
    }

    return config;
  },
  (error) => Promise.reject(error),
);

axiosInstance.interceptors.response.use(
  (response) => {
    if (typeof window !== 'undefined') {
      reportBackendSuccess();
    }
    return response;
  },

  async (error: AxiosError) => {
    const originalRequest = error.config as
      | RetryableRequest
      | undefined;

    if (
      typeof window !== 'undefined' &&
      originalRequest &&
      !originalRequest._directFallback &&
      isProxyTimeoutOrGatewayError(error)
    ) {
      markProxyUnreachable();
      originalRequest._directFallback = true;
      originalRequest.baseURL = DIRECT_API_BASE_URL;
      originalRequest.withCredentials = false;
      originalRequest.url = ensureTrailingSlash(originalRequest.url);
      return axiosInstance(originalRequest);
    }

    if (typeof window !== 'undefined') {
      reportBackendFailure(error, originalRequest?.url);
    }

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    // جلوگیری از حلقه بی‌نهایت
    if (originalRequest._retry) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url || '';

    // خود درخواست Refresh نباید دوباره Refresh شود.
    if (requestUrl.includes('/token/refresh/')) {
      return Promise.reject(error);
    }

    // اگر هیچ نشانه‌ای از نشست یا توکن رفرش وجود ندارد، درخواست /token/refresh/ بی‌نتیجه نزنیم
    if (!getStoredRefreshToken() && !hasAuthHint()) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const refreshedAccess = await refreshAccessToken();

      if (refreshedAccess && originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${refreshedAccess}`;
      } else if (originalRequest.headers?.Authorization) {
        delete originalRequest.headers.Authorization;
      }

      // مرورگر کوکی جدید را ارسال می‌کند.
      return axiosInstance(originalRequest);
    } catch (refreshError) {
      // درخواست اصلی را به حالت مهمان تبدیل نمی‌کنیم.
      // مخصوصاً درخواست رزرو نباید بدون احراز هویت تکرار شود.
      return Promise.reject(refreshError);
    }
  },
);