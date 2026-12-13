export interface TokenProvider {
  getToken: () => string | null;
  onUnauthorized?: () => void;
}

/**
 * Default fail-closed token provider used prior to Phase 04 authentication implementation.
 */
export const nullTokenProvider: TokenProvider = {
  getToken: () => null,
};
