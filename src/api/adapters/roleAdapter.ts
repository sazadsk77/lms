import {
  BACKEND_ROLES,
  SUPPORTED_PORTAL_ROLES,
  type BackendRole,
  type SupportedPortalRole,
} from '@/types/roles';

export const ROLE_HOME_ROUTES: Record<SupportedPortalRole, string> = {
  Superadmin: '/superadmin/dashboard',
  admin: '/admin/dashboard',
  teacher: '/teacher/dashboard',
  student: '/student/dashboard',
};

export function isBackendRole(value: unknown): value is BackendRole {
  return typeof value === 'string' && (BACKEND_ROLES as readonly string[]).includes(value);
}

export function isSupportedPortalRole(role: BackendRole): role is SupportedPortalRole {
  return (SUPPORTED_PORTAL_ROLES as readonly string[]).includes(role);
}

/**
 * Resolves the landing route for a backend role without altering exact role capitalization.
 */
export function getRouteForRole(role: BackendRole): string {
  if (isSupportedPortalRole(role)) {
    return ROLE_HOME_ROUTES[role];
  }
  return '/unsupported-role';
}
