import type { QueryClient } from '@tanstack/react-query';
import type { BackendRole } from '@/types/roles';

export interface QueryScope {
  role: BackendRole | 'anonymous';
  userId: number | null;
  schoolId: number | null;
}

/**
 * School-scoped and user-scoped TanStack Query key factory.
 * Every cached server query MUST include role, userId, and active schoolId
 * to prevent cross-school or cross-role cache leakage.
 */
export const queryKeys = {
  all: ['lms-v3'] as const,
  auth: {
    me: (userId: number | null) => ['lms-v3', 'auth', 'me', userId] as const,
  },
  scoped: (scope: QueryScope, resource: string, params?: Record<string, unknown>) =>
    [
      'lms-v3',
      scope.role,
      scope.userId ?? 'anon',
      scope.schoolId ?? 'global',
      resource,
      params ?? null,
    ] as const,
  schoolScoped: (schoolId: number | null, resource: string, params?: Record<string, unknown>) =>
    ['lms-v3', 'school', schoolId ?? 'unscoped', resource, params ?? null] as const,
};

/**
 * Clears all cached queries on logout or Superadmin school context switch
 * so stale school or user data is never served across boundaries.
 */
export function clearPortalCache(queryClient: QueryClient): void {
  queryClient.clear();
}
