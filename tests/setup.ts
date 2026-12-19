import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, vi } from 'vitest';
import { apiClient } from '@/api/client/axiosClient';

const PRODUCTION_API_HOST = 'lms.childinfo.in';

beforeAll(() => {
  // Fail closed against accidental live production API calls in unit/integration tests
  apiClient.defaults.adapter = async (config) => {
    const targetUrl = `${config.baseURL ?? ''}${config.url ?? ''}`;
    throw new Error(
      `Blocked unmocked apiClient request in Vitest: ${(config.method ?? 'GET').toUpperCase()} ${targetUrl}`,
    );
  };

  if (typeof globalThis.fetch === 'function') {
    const originalFetch = globalThis.fetch.bind(globalThis);
    vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.includes(PRODUCTION_API_HOST)) {
        return Promise.reject(
          new Error(`Blocked unmocked fetch request in Vitest to production API: ${url}`),
        );
      }
      return originalFetch(input, init);
    });
  }
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.sessionStorage.clear();
});
