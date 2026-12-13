export interface TokenProvider {
  getToken: () => string | null;
  onUnauthorized?: () => void;
}

/**
 * Default fail-closed token provider used prior to authentication or outside AuthProvider.
 */
export const nullTokenProvider: TokenProvider = {
  getToken: () => null,
};

let activeTokenProvider: TokenProvider = nullTokenProvider;

export function setActiveTokenProvider(provider: TokenProvider): void {
  activeTokenProvider = provider;
}

export function getActiveTokenProvider(): TokenProvider {
  return activeTokenProvider;
}
