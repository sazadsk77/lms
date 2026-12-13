import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type InternalAxiosRequestConfig,
} from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from '@/api/client/axiosClient';
import { ApiError, normalizeApiError } from '@/api/client/errorNormalizer';
import { resolveApiUrl } from '@/api/client/urlResolver';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';

describe('API URL resolution & centralized client', () => {
  it('preserves /lms_v3 base path and action query strings', () => {
    expect(resolveApiUrl('https://lms.childinfo.in/lms_v3/', API_ENDPOINTS.auth.login)).toBe(
      'https://lms.childinfo.in/lms_v3/api/auth/login.php',
    );
    expect(
      resolveApiUrl(
        'https://lms.childinfo.in/lms_v3',
        API_ENDPOINTS.videosAndAccess.grantStudentAccess,
      ),
    ).toBe('https://lms.childinfo.in/lms_v3/index.php?action=Student_access');
  });

  it('injects Authorization Bearer token when tokenProvider returns a token', async () => {
    let capturedAuthHeader: unknown;
    let capturedUrl: string | undefined;

    const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
      capturedAuthHeader = config.headers.get('Authorization');
      capturedUrl = config.url;
      return {
        data: { success: true },
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      };
    };

    const client = createApiClient({
      baseUrl: 'https://lms.childinfo.in/lms_v3',
      tokenProvider: { getToken: () => 'test-token-placeholder' },
    });
    client.defaults.adapter = adapter;

    await client.get(API_ENDPOINTS.auth.me);
    expect(capturedAuthHeader).toBe('Bearer test-token-placeholder');
    expect(capturedUrl).toBe('https://lms.childinfo.in/lms_v3/api/auth/me.php');
  });

  it('treats HTTP 200 with success: false or Success: false as business error', async () => {
    const adapter: AxiosAdapter = async (config) => ({
      data: { Success: false, message: 'Duplicate entry' },
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
    });

    const client = createApiClient({ baseUrl: 'https://lms.childinfo.in/lms_v3' });
    client.defaults.adapter = adapter;

    await expect(client.post(API_ENDPOINTS.auth.login, {})).rejects.toMatchObject({
      name: 'ApiError',
      code: 'BUSINESS_ERROR',
      message: 'Duplicate entry',
    });
  });

  it('invokes onUnauthorized callback on HTTP 401', async () => {
    const onUnauthorized = vi.fn();
    const adapter: AxiosAdapter = async (config) =>
      Promise.reject(
        new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
          status: 401,
          statusText: 'Unauthorized',
          headers: new AxiosHeaders(),
          config,
          data: { success: false, message: 'Unauthorized' },
        }),
      );

    const client = createApiClient({
      baseUrl: 'https://lms.childinfo.in/lms_v3',
      tokenProvider: { getToken: () => null, onUnauthorized },
    });
    client.defaults.adapter = adapter;

    await expect(client.get(API_ENDPOINTS.auth.me)).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('normalizes timeout, network, and non-JSON errors', () => {
    const timeoutErr = normalizeApiError({
      isAxiosError: true,
      code: 'ECONNABORTED',
      message: 'timeout of 15000ms exceeded',
    });
    expect(timeoutErr.code).toBe('TIMEOUT');

    const networkErr = normalizeApiError({
      isAxiosError: true,
      message: 'Network Error',
    });
    expect(networkErr.code).toBe('NETWORK_ERROR');

    const htmlErr = normalizeApiError({
      isAxiosError: true,
      message: 'Request failed',
      response: { status: 502, data: '<html>Bad Gateway</html>' },
    });
    expect(htmlErr.code).toBe('SERVER_ERROR');
    expect(htmlErr.status).toBe(502);
  });
});
