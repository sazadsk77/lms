import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { isSupportedPortalRole } from '@/api/adapters/roleAdapter';
import { createApiClient } from '@/api/client/axiosClient';
import { ApiError } from '@/api/client/errorNormalizer';
import {
  nullTokenProvider,
  setActiveTokenProvider,
  type TokenProvider,
} from '@/api/client/tokenProvider';
import type { AuthenticatedUserProfile, RoleChoiceOption } from '@/api/contracts/auth';
import type { LoginRequest } from '@/api/contracts/common';
import { createAuthService } from '@/api/services/authService';
import { clearPortalCache } from '@/app/config/queryKeys';
import {
  AUTH_TOKEN_STORAGE_KEY,
  clearStoredAuthToken,
  extractJwtRoleHint,
  readStoredAuthToken,
  writeStoredAuthToken,
} from '@/features/auth/authStorage';
import { isJwtClientValid } from '@/features/auth/jwtUtils';
import { clearAllQuizSessions } from '@/features/quizzes/quizSessionStore';
import type { AuthSessionSnapshot, BackendRole, SchoolContextState } from '@/types/roles';

export type AuthStatus =
  | 'INITIALIZING'
  | 'UNAUTHENTICATED'
  | 'AUTHENTICATING'
  | 'ROLE_SELECTION_REQUIRED'
  | 'AUTHENTICATED'
  | 'SESSION_EXPIRED';

export interface AuthContextValue extends AuthSessionSnapshot {
  status: AuthStatus;
  user: AuthenticatedUserProfile | null;
  roleChoices: readonly RoleChoiceOption[];
  schoolContext: SchoolContextState;
  authError: string | null;
  restoreError?: string | null;
  login: (credentials: LoginRequest) => Promise<BackendRole | null>;
  selectRole: (role: BackendRole) => Promise<BackendRole | null>;
  cancelRoleSelection: () => void;
  logout: () => void;
  retrySessionRestore?: () => Promise<void>;
  verifySession: () => Promise<boolean>;
  getCurrentUser: () => Promise<AuthenticatedUserProfile | null>;
  setSuperadminSchoolContext: (schoolId: number | null) => void;
}

const DEFAULT_SCHOOL_CONTEXT: SchoolContextState = {
  activeSchoolId: null,
  isImpersonating: false,
};

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  value?: AuthSessionSnapshot;
  authServiceOverride?: ReturnType<typeof createAuthService>;
}

/**
 * Unified authentication & JWT session provider.
 * Uses namespaced localStorage JWT persistence (AUTH-SESSION-002 temporary exception)
 * paired with mandatory backend verify_token.php + me.php validation on startup.
 */
export function AuthProvider({ children, value, authServiceOverride }: AuthProviderProps) {
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<AuthStatus>(() => {
    if (value) {
      return value.isAuthenticated ? 'AUTHENTICATED' : 'UNAUTHENTICATED';
    }
    return readStoredAuthToken() ? 'INITIALIZING' : 'UNAUTHENTICATED';
  });
  const [role, setRole] = useState<BackendRole | null>(() => value?.role ?? null);
  const [user, setUser] = useState<AuthenticatedUserProfile | null>(() =>
    value?.isAuthenticated && value.role
      ? {
          id: value.userId,
          schoolId: value.schoolId,
          admId: null,
          name: null,
          username: null,
          role: value.role,
          raw: {},
        }
      : null,
  );
  const [roleChoices, setRoleChoices] = useState<RoleChoiceOption[]>([]);
  const [schoolContext, setSchoolContext] = useState<SchoolContextState>(() => ({
    activeSchoolId: value?.schoolId ?? null,
    isImpersonating: false,
  }));
  const [authError, setAuthError] = useState<string | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  // In-memory token & transient credential refs (never logged).
  const tokenRef = useRef<string | null>(null);
  const pendingCredentialsRef = useRef<LoginRequest | null>(null);
  const sessionEpochRef = useRef<number>(0);
  const inFlightControllerRef = useRef<AbortController | null>(null);
  const statusRef = useRef<AuthStatus>(status);
  statusRef.current = status;

  const handleUnauthorizedExpiry = useCallback(() => {
    if (statusRef.current !== 'AUTHENTICATED' && statusRef.current !== 'INITIALIZING') {
      return;
    }
    sessionEpochRef.current += 1;
    inFlightControllerRef.current?.abort();
    inFlightControllerRef.current = null;
    tokenRef.current = null;
    clearStoredAuthToken();
    pendingCredentialsRef.current = null;
    setRole(null);
    setUser(null);
    setRoleChoices([]);
    setSchoolContext(DEFAULT_SCHOOL_CONTEXT);
    setRestoreError(null);
    setAuthError('Your session has expired. Please sign in again.');
    setStatus('SESSION_EXPIRED');
    clearAllQuizSessions();
    clearPortalCache(queryClient);
  }, [queryClient]);

  const tokenProviderRef = useRef<TokenProvider>({
    getToken: () => tokenRef.current,
    onUnauthorized: () => handleUnauthorizedExpiry(),
  });
  tokenProviderRef.current.onUnauthorized = handleUnauthorizedExpiry;

  const [service] = useState(() => {
    if (authServiceOverride) {
      return authServiceOverride;
    }
    const client = createApiClient({
      tokenProvider: {
        getToken: () => tokenProviderRef.current.getToken(),
        onUnauthorized: () => tokenProviderRef.current.onUnauthorized?.(),
      },
    });
    return createAuthService(client);
  });

  useEffect(() => {
    setActiveTokenProvider({
      getToken: () => tokenProviderRef.current.getToken(),
      onUnauthorized: () => tokenProviderRef.current.onUnauthorized?.(),
    });
    return () => {
      setActiveTokenProvider(nullTokenProvider);
      inFlightControllerRef.current?.abort();
      pendingCredentialsRef.current = null;
      tokenRef.current = null;
    };
  }, []);

  const clearTransientCredentials = () => {
    pendingCredentialsRef.current = null;
  };

  const clearLocalAuthState = useCallback(
    (nextStatus: 'UNAUTHENTICATED' | 'SESSION_EXPIRED', errorMessage: string | null) => {
      sessionEpochRef.current += 1;
      inFlightControllerRef.current?.abort();
      inFlightControllerRef.current = null;
      tokenRef.current = null;
      pendingCredentialsRef.current = null;
      setRole(null);
      setUser(null);
      setRoleChoices([]);
      setSchoolContext(DEFAULT_SCHOOL_CONTEXT);
      setRestoreError(null);
      setAuthError(errorMessage);
      setStatus(nextStatus);
      clearAllQuizSessions();
      clearPortalCache(queryClient);
    },
    [queryClient],
  );

  const logout = useCallback(() => {
    clearStoredAuthToken();
    clearLocalAuthState('UNAUTHENTICATED', null);
  }, [clearLocalAuthState]);

  const establishAuthenticatedSession = useCallback(
    async (
      token: string,
      resolvedRole: BackendRole,
      initialUser: AuthenticatedUserProfile,
      epoch: number,
      signal: AbortSignal,
    ) => {
      if (!isJwtClientValid(token)) {
        throw new ApiError('Received malformed or expired session token.', 'UNAUTHORIZED', 401);
      }

      tokenRef.current = token;
      const verified = await service.verifyToken(
        {
          expected_role: resolvedRole,
          ...(initialUser.id !== null ? { expected_id: initialUser.id } : {}),
          ...(initialUser.schoolId !== null ? { expected_school_id: initialUser.schoolId } : {}),
        },
        signal,
      );

      if (!verified) {
        tokenRef.current = null;
        throw new ApiError('Session verification failed.', 'UNAUTHORIZED', 401);
      }

      let finalUser = initialUser;
      try {
        finalUser = await service.getCurrentUser(resolvedRole, signal);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          tokenRef.current = null;
          throw err;
        }
        // If /me.php returns 404 or transient non-401, retain verified login user fields.
      }

      if (sessionEpochRef.current !== epoch) {
        return null;
      }

      clearTransientCredentials();
      writeStoredAuthToken(token);
      setRole(finalUser.role);
      setUser(finalUser);
      setRoleChoices([]);
      setSchoolContext({
        activeSchoolId: finalUser.role === 'Superadmin' ? null : finalUser.schoolId,
        isImpersonating: false,
      });
      setRestoreError(null);
      setAuthError(null);
      setStatus('AUTHENTICATED');
      return finalUser.role;
    },
    [service],
  );

  const restoreSession = useCallback(async () => {
    if (value) {
      return;
    }
    const storedToken = readStoredAuthToken();
    if (!storedToken) {
      if (statusRef.current === 'INITIALIZING') {
        setStatus('UNAUTHENTICATED');
      }
      return;
    }

    if (!isJwtClientValid(storedToken)) {
      clearStoredAuthToken();
      clearLocalAuthState('SESSION_EXPIRED', 'Your session has expired. Please sign in again.');
      return;
    }

    const epoch = ++sessionEpochRef.current;
    inFlightControllerRef.current?.abort();
    const controller = new AbortController();
    inFlightControllerRef.current = controller;

    setRestoreError(null);
    setAuthError(null);
    setStatus('INITIALIZING');
    tokenRef.current = storedToken;

    try {
      const verified = await service.verifyToken(undefined, controller.signal);
      if (sessionEpochRef.current !== epoch) {
        return;
      }
      if (!verified) {
        clearStoredAuthToken();
        clearLocalAuthState('SESSION_EXPIRED', 'Your session has expired. Please sign in again.');
        return;
      }

      const roleHint = extractJwtRoleHint(storedToken);
      const profile = await service.getCurrentUser(roleHint, controller.signal);
      if (sessionEpochRef.current !== epoch) {
        return;
      }

      setRole(profile.role);
      setUser(profile);
      setRoleChoices([]);
      setSchoolContext({
        activeSchoolId: profile.role === 'Superadmin' ? null : profile.schoolId,
        isImpersonating: false,
      });
      setRestoreError(null);
      setAuthError(null);
      setStatus('AUTHENTICATED');
    } catch (err) {
      if (sessionEpochRef.current !== epoch) {
        return;
      }
      if (err instanceof ApiError && err.code === 'CANCELED') {
        return;
      }
      const isAuthFailure =
        err instanceof ApiError &&
        (err.status === 401 ||
          err.status === 403 ||
          err.code === 'UNAUTHORIZED' ||
          err.code === 'FORBIDDEN' ||
          err.code === 'BUSINESS_ERROR');

      if (isAuthFailure) {
        clearStoredAuthToken();
        clearLocalAuthState('SESSION_EXPIRED', 'Your session has expired. Please sign in again.');
        return;
      }

      tokenRef.current = null;
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to verify your session right now. Please check your connection and retry.';
      setRestoreError(msg);
      setStatus('INITIALIZING');
    }
  }, [clearLocalAuthState, service, value]);

  const retrySessionRestore = useCallback(async () => {
    await restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    if (value) {
      return;
    }
    if (readStoredAuthToken()) {
      void restoreSession();
    }
  }, [restoreSession, value]);

  useEffect(() => {
    if (value || typeof window === 'undefined') {
      return;
    }
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== AUTH_TOKEN_STORAGE_KEY) {
        return;
      }
      const nextToken = readStoredAuthToken();
      if (!nextToken) {
        clearLocalAuthState('UNAUTHENTICATED', null);
        return;
      }
      if (statusRef.current === 'UNAUTHENTICATED' || statusRef.current === 'SESSION_EXPIRED') {
        void restoreSession();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [clearLocalAuthState, restoreSession, value]);

  const performLogin = useCallback(
    async (credentials: LoginRequest): Promise<BackendRole | null> => {
      if (statusRef.current === 'AUTHENTICATING') {
        return null;
      }

      const epoch = ++sessionEpochRef.current;
      inFlightControllerRef.current?.abort();
      const controller = new AbortController();
      inFlightControllerRef.current = controller;

      setAuthError(null);
      setStatus('AUTHENTICATING');

      try {
        const outcome = await service.login(credentials, controller.signal);
        if (sessionEpochRef.current !== epoch) {
          return null;
        }

        if (outcome.kind === 'CHOOSE_ROLE') {
          pendingCredentialsRef.current = {
            username: credentials.username,
            password: credentials.password,
          };
          setRoleChoices(outcome.roles);
          setStatus('ROLE_SELECTION_REQUIRED');
          return null;
        }

        return await establishAuthenticatedSession(
          outcome.token,
          outcome.role,
          outcome.user,
          epoch,
          controller.signal,
        );
      } catch (err) {
        if (sessionEpochRef.current !== epoch) {
          return null;
        }
        tokenRef.current = null;
        clearTransientCredentials();
        setRole(null);
        setUser(null);
        setRoleChoices([]);
        setSchoolContext(DEFAULT_SCHOOL_CONTEXT);
        setStatus('UNAUTHENTICATED');

        if (err instanceof ApiError) {
          if (err.code === 'CANCELED') {
            return null;
          }
          if (
            err.status === 401 &&
            /no account found|account not found|does not exist|user not found/i.test(err.message)
          ) {
            setAuthError(
              'Invalid credentials. Please check your login identifier and password. Teachers and Admins must use their registered Mobile Number.',
            );
          } else {
            setAuthError(err.message);
          }
        } else {
          setAuthError('Unable to sign in. Please try again.');
        }
        return null;
      }
    },
    [establishAuthenticatedSession, service],
  );

  const login = useCallback(
    (credentials: LoginRequest) => performLogin(credentials),
    [performLogin],
  );

  const selectRole = useCallback(
    async (selectedRole: BackendRole): Promise<BackendRole | null> => {
      const pending = pendingCredentialsRef.current;
      if (!pending) {
        setAuthError('Your role selection session expired. Please sign in again.');
        setStatus('UNAUTHENTICATED');
        setRoleChoices([]);
        return null;
      }
      return performLogin({
        username: pending.username,
        password: pending.password,
        role: selectedRole,
      });
    },
    [performLogin],
  );

  const cancelRoleSelection = useCallback(() => {
    sessionEpochRef.current += 1;
    clearTransientCredentials();
    setRoleChoices([]);
    setAuthError(null);
    setStatus('UNAUTHENTICATED');
  }, []);

  const verifySession = useCallback(async (): Promise<boolean> => {
    const token = tokenRef.current;
    if (!token || !isJwtClientValid(token)) {
      handleUnauthorizedExpiry();
      return false;
    }
    const epoch = sessionEpochRef.current;
    try {
      const valid = await service.verifyToken();
      if (!valid || sessionEpochRef.current !== epoch) {
        handleUnauthorizedExpiry();
        return false;
      }
      return true;
    } catch {
      handleUnauthorizedExpiry();
      return false;
    }
  }, [handleUnauthorizedExpiry, service]);

  const getCurrentUser = useCallback(async (): Promise<AuthenticatedUserProfile | null> => {
    if (!tokenRef.current || !role) {
      return null;
    }
    const epoch = sessionEpochRef.current;
    const profile = await service.getCurrentUser(role);
    if (sessionEpochRef.current !== epoch) {
      return null;
    }
    setUser(profile);
    return profile;
  }, [role, service]);

  const setSuperadminSchoolContext = useCallback(
    (schoolId: number | null) => {
      if (role !== 'Superadmin' && !isSupportedPortalRole(role ?? 'student')) {
        return;
      }
      if (role !== 'Superadmin') {
        return;
      }
      void queryClient.cancelQueries();
      clearPortalCache(queryClient);
      setSchoolContext({
        activeSchoolId: schoolId,
        isImpersonating: schoolId !== null,
      });
    },
    [queryClient, role],
  );

  const isAuthenticated = status === 'AUTHENTICATED' && role !== null;

  return (
    <AuthContext.Provider
      value={{
        status,
        isAuthenticated,
        role,
        userId: user?.id ?? value?.userId ?? null,
        schoolId: schoolContext.activeSchoolId,
        user,
        roleChoices,
        schoolContext,
        authError,
        restoreError,
        login,
        selectRole,
        cancelRoleSelection,
        logout,
        retrySessionRestore,
        verifySession,
        getCurrentUser,
        setSuperadminSchoolContext,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuthSession(): AuthSessionSnapshot {
  const ctx = useAuth();
  return {
    isAuthenticated: ctx.isAuthenticated,
    role: ctx.role,
    userId: ctx.userId,
    schoolId: ctx.schoolId,
  };
}
