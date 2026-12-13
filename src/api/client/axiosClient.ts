import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';
import { appEnv } from '@/app/config/env';
import {
  ApiError,
  isBusinessFailurePayload,
  normalizeApiError,
} from '@/api/client/errorNormalizer';
import { getActiveTokenProvider, type TokenProvider } from '@/api/client/tokenProvider';
import { resolveApiUrl } from '@/api/client/urlResolver';

export interface CreateApiClientOptions {
  baseUrl?: string;
  timeoutMs?: number;
  tokenProvider?: TokenProvider;
}

export function createApiClient(options: CreateApiClientOptions = {}): AxiosInstance {
  const baseUrl = (options.baseUrl ?? appEnv.apiBaseUrl).trim().replace(/\/+$/, '');
  const timeoutMs = options.timeoutMs ?? appEnv.apiTimeoutMs;
  const resolveTokenProvider = (): TokenProvider =>
    options.tokenProvider ?? getActiveTokenProvider();

  const client = axios.create({
    baseURL: baseUrl,
    timeout: timeoutMs,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  });

  client.interceptors.request.use((config) => {
    const token = resolveTokenProvider().getToken();
    if (token && token.trim().length > 0) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
    if (config.url && !/^https?:\/\//i.test(config.url)) {
      config.url = resolveApiUrl(baseUrl, config.url);
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => {
      if (isBusinessFailurePayload(response.data)) {
        const payload = response.data as Record<string, unknown>;
        const message =
          typeof payload.message === 'string' && payload.message.trim().length > 0
            ? payload.message
            : 'Operation failed.';
        return Promise.reject(
          new ApiError(message, 'BUSINESS_ERROR', response.status, response.data),
        );
      }
      return response;
    },
    (error: unknown) => {
      const normalized = normalizeApiError(error);
      if (normalized.status === 401) {
        resolveTokenProvider().onUnauthorized?.();
      }
      return Promise.reject(normalized);
    },
  );

  return client;
}

export const apiClient = createApiClient();

export function requestWithSignal<T = unknown>(
  config: AxiosRequestConfig,
  client: AxiosInstance = apiClient,
): Promise<T> {
  return client.request<T>(config).then((res) => res.data);
}
