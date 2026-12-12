import axios, { InternalAxiosRequestConfig } from 'axios';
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

interface FallbackRequestConfig extends InternalAxiosRequestConfig {
  _directFallback?: boolean;
}

export const generalInstance = axios.create({
  baseURL:
    typeof window !== 'undefined'
      ? '/api/v1'
      : DIRECT_API_BASE_URL,
});

generalInstance.interceptors.request.use(
  (config: FallbackRequestConfig) => {
    // Django APPEND_SLASH requirement: Ensure request URL path ends with a trailing slash '/'
    config.url = ensureTrailingSlash(config.url);

    if (
      typeof window !== 'undefined' &&
      !config._directFallback &&
      isProxyUnreachable()
    ) {
      config._directFallback = true;
      config.baseURL = DIRECT_API_BASE_URL;
      config.withCredentials = false;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

generalInstance.interceptors.response.use(
  (response) => {
    if (typeof window !== 'undefined') {
      reportBackendSuccess();
    }
    return response;
  },
  async (error) => {
    const config = error?.config as FallbackRequestConfig | undefined;

    if (
      typeof window !== 'undefined' &&
      config &&
      !config._directFallback &&
      isProxyTimeoutOrGatewayError(error)
    ) {
      markProxyUnreachable();
      config._directFallback = true;
      config.baseURL = DIRECT_API_BASE_URL;
      config.withCredentials = false;
      config.url = ensureTrailingSlash(config.url);
      return generalInstance(config);
    }

    if (typeof window !== 'undefined') {
      reportBackendFailure(error, config?.url);
    }

    return Promise.reject(error);
  },
);

type ServiceHelper<T = any> = {
  type?: 'arr' | 'obj';
  data?: { data: T };
  status: 'error' | 'pending' | 'success';
};

export function isEmptyOrInvalid<T = any>(props: ServiceHelper<T>) {
  const { type = 'arr', data, status } = props;

  if (status === 'pending') return false;
  if (status === 'error') return true;

  if (type === 'arr') {
    return !data?.data || !Array.isArray(data.data) || data.data.length === 0;
  }

  if (type === 'obj') {
    return (
      !data?.data ||
      typeof data.data !== 'object' ||
      Object.keys(data.data).length === 0
    );
  }

  return true;
}
