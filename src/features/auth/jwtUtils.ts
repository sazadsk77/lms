export interface DecodedJwtClaims {
  exp?: number;
  iat?: number;
  sub?: string | number;
  [key: string]: unknown;
}

function decodeBase64Url(segment: string): string {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  return atob(padded);
}

/**
 * Parses a JWT payload strictly as untrusted client metadata.
 * Never verifies HS256 signatures on the frontend and never exposes signing secrets.
 * Returns null for malformed tokens.
 */
export function parseJwtPayload(token: string): DecodedJwtClaims | null {
  if (!token || typeof token !== 'string') {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    return null;
  }
  try {
    const json = decodeBase64Url(parts[1]);
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed as DecodedJwtClaims;
  } catch {
    return null;
  }
}

/**
 * Checks whether a JWT is structurally valid and not expired according to its `exp` claim.
 * Server-side verification via /api/auth/verify_token.php remains authoritative.
 */
export function isJwtClientValid(token: string, nowMs: number = Date.now()): boolean {
  const claims = parseJwtPayload(token);
  if (!claims) {
    return false;
  }
  if (typeof claims.exp === 'number') {
    return claims.exp * 1000 > nowMs;
  }
  return true;
}
