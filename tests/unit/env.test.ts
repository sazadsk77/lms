import { describe, expect, it } from 'vitest';
import { normalizeApiBaseUrl, parseEnv } from '@/app/config/env';

describe('Environment validation & URL normalization', () => {
  it('normalizes trailing slashes while preserving /lms_v3 subpath', () => {
    expect(normalizeApiBaseUrl('  https://lms.childinfo.in/lms_v3///  ')).toBe(
      'https://lms.childinfo.in/lms_v3',
    );
  });

  it('parses valid environment configuration with defaults', () => {
    const env = parseEnv({});
    expect(env.apiBaseUrl).toBe('https://lms.childinfo.in/lms_v3');
    expect(env.apiTimeoutMs).toBe(15000);
  });

  it('rejects invalid non-http(s) API base URLs', () => {
    expect(() => parseEnv({ VITE_API_BASE_URL: 'ftp://invalid.example.com' })).toThrow();
    expect(() => parseEnv({ VITE_API_BASE_URL: 'not-a-url' })).toThrow();
  });
});
