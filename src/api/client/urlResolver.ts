/**
 * Resolves an API endpoint path against the configured base URL while preserving
 * any deployment subpath (such as /lms_v3) and raw query-string action parameters.
 */
export function resolveApiUrl(baseUrl: string, endpointPath: string): string {
  const cleanBase = baseUrl.trim().replace(/\/+$/, '');
  if (!endpointPath) {
    return cleanBase;
  }
  if (/^https?:\/\//i.test(endpointPath)) {
    throw new Error('Absolute URLs are not permitted in resolveApiUrl; pass a relative API path.');
  }
  const cleanPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  return `${cleanBase}${cleanPath}`;
}
