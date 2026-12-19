import { isBackendRole } from '@/api/adapters/roleAdapter';
import { parseJwtPayload } from '@/features/auth/jwtUtils';
import type { BackendRole } from '@/types/roles';

/**
 * Temporary explicit exception (AUTH-SESSION-002):
 * Stores ONLY the raw JWT string in a dedicated namespaced localStorage key.
 * Never store passwords, complete user profiles, student PII, or impersonation state.
 * Retain GAP-010 for future migration to HttpOnly cookie-backed sessions.
 */
export const AUTH_TOKEN_STORAGE_KEY = 'lms_v3_auth_token';

export function readStoredAuthToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}

export function writeStoredAuthToken(token: string): void {
  if (typeof window === 'undefined' || !token.trim()) {
    return;
  }
  try {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token.trim());
  } catch {
    // Ignore storage quota or restricted-mode errors safely.
  }
}

export function clearStoredAuthToken(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore restricted-mode storage errors safely.
  }
}

/**
 * Extracts a fallback role hint from JWT claims strictly as untrusted metadata
 * for calling GET /api/auth/me.php; backend verification remains authoritative.
 */
export function extractJwtRoleHint(token: string): BackendRole {
  const claims = parseJwtPayload(token);
  const rawRole = claims?.role;
  if (typeof rawRole === 'string' && isBackendRole(rawRole)) {
    return rawRole;
  }
  return 'student';
}
