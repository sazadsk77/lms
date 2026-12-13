import { createContext, useContext, type ReactNode } from 'react';
import type { AuthSessionSnapshot } from '@/types/roles';

const FAIL_CLOSED_SESSION: AuthSessionSnapshot = {
  isAuthenticated: false,
  role: null,
  userId: null,
  schoolId: null,
};

const AuthContext = createContext<AuthSessionSnapshot>(FAIL_CLOSED_SESSION);

/**
 * Auth provider boundary for Phase 02.
 * Fails closed until Phase 04 implements unified JWT authentication.
 */
export function AuthProvider({
  children,
  value = FAIL_CLOSED_SESSION,
}: {
  children: ReactNode;
  value?: AuthSessionSnapshot;
}) {
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuthSession(): AuthSessionSnapshot {
  return useContext(AuthContext);
}
