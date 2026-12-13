import { z } from 'zod';

const envSchema = z.object({
  VITE_API_BASE_URL: z
    .string()
    .trim()
    .min(1, 'VITE_API_BASE_URL is required')
    .refine((val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    }, 'VITE_API_BASE_URL must be a valid http or https URL'),
  VITE_API_TIMEOUT_MS: z.coerce.number().int().positive().max(120000).default(15000),
});

export interface AppEnv {
  apiBaseUrl: string;
  apiTimeoutMs: number;
}

/**
 * Normalizes an API base URL by trimming whitespace and stripping trailing slashes
 * while preserving the deployment subpath (e.g., /lms_v3).
 */
export function normalizeApiBaseUrl(rawUrl: string): string {
  return rawUrl.trim().replace(/\/+$/, '');
}

/**
 * Parses and validates raw environment variables.
 * Accepts an explicit record for isolated unit testing.
 */
export function parseEnv(rawEnv: Record<string, unknown>): AppEnv {
  const withDefaults: Record<string, unknown> = {
    VITE_API_BASE_URL: rawEnv.VITE_API_BASE_URL ?? 'https://lms.childinfo.in/lms_v3',
    VITE_API_TIMEOUT_MS: rawEnv.VITE_API_TIMEOUT_MS ?? 15000,
  };

  const parsed = envSchema.parse(withDefaults);
  return {
    apiBaseUrl: normalizeApiBaseUrl(parsed.VITE_API_BASE_URL),
    apiTimeoutMs: parsed.VITE_API_TIMEOUT_MS,
  };
}

export const appEnv: AppEnv = parseEnv(
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env as Record<string, unknown>)
    : {},
);
