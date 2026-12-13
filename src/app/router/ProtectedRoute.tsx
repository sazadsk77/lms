import { Navigate, Outlet } from 'react-router-dom';
import { isSupportedPortalRole } from '@/api/adapters/roleAdapter';
import { useAuthSession } from '@/app/providers/AuthContext';
import type { SupportedPortalRole } from '@/types/roles';

interface ProtectedRouteProps {
  allowedRoles: readonly SupportedPortalRole[];
}

/**
 * Reusable fail-closed route guard.
 * - Unauthenticated sessions redirect to /login.
 * - Recognized backend roles without a portal (teacher, parent) redirect to /unsupported-role.
 * - Role mismatches redirect to /unauthorized.
 */
export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const session = useAuthSession();

  if (!session.isAuthenticated || !session.role) {
    return <Navigate to="/login" replace />;
  }

  if (!isSupportedPortalRole(session.role)) {
    return <Navigate to="/unsupported-role" replace />;
  }

  if (!allowedRoles.includes(session.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}
