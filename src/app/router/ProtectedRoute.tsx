import { Navigate, Outlet } from 'react-router-dom';
import { isBackendRole, isSupportedPortalRole } from '@/api/adapters/roleAdapter';
import { useAuth } from '@/app/providers/AuthContext';
import { InitialLoadingState } from '@/components/shared/ApplicationStates';
import type { SupportedPortalRole } from '@/types/roles';

interface ProtectedRouteProps {
  allowedRoles: readonly SupportedPortalRole[];
}

/**
 * Reusable fail-closed route guard.
 * - INITIALIZING / AUTHENTICATING renders loading state without granting access.
 * - SESSION_EXPIRED redirects to /login?reason=session_expired.
 * - UNAUTHENTICATED redirects to /login.
 * - teacher / parent redirect to /unsupported-role.
 * - Unknown / mismatched roles redirect to /unauthorized.
 */
export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { status, isAuthenticated, role } = useAuth();

  if (status === 'INITIALIZING' || status === 'AUTHENTICATING') {
    return <InitialLoadingState label="Verifying session..." />;
  }

  if (status === 'SESSION_EXPIRED') {
    return <Navigate to="/login?reason=session_expired" replace />;
  }

  if (!isAuthenticated || !role) {
    return <Navigate to="/login" replace />;
  }

  if (!isBackendRole(role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  if (!isSupportedPortalRole(role)) {
    return <Navigate to="/unsupported-role" replace />;
  }

  if (!allowedRoles.includes(role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
