import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { isBackendRole, isSupportedPortalRole } from '@/api/adapters/roleAdapter';
import { useAuth } from '@/app/providers/AuthContext';
import { InitialLoadingState } from '@/components/shared/ApplicationStates';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/Feedback';
import type { SupportedPortalRole } from '@/types/roles';

interface ProtectedRouteProps {
  allowedRoles: readonly SupportedPortalRole[];
}

/**
 * Reusable fail-closed route guard.
 * - INITIALIZING / AUTHENTICATING renders loading or retryable network-error state without granting access.
 * - SESSION_EXPIRED redirects to /login?reason=session_expired preserving `from`.
 * - UNAUTHENTICATED redirects to /login preserving `from`.
 * - Unsupported roles redirect to /unsupported-role.
 * - Unknown / mismatched roles redirect to /unauthorized.
 */
export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const location = useLocation();
  const { status, isAuthenticated, role, restoreError, retrySessionRestore, logout } = useAuth();
  const fromPath = `${location.pathname}${location.search}${location.hash}`;

  if (status === 'INITIALIZING' || status === 'AUTHENTICATING') {
    if (restoreError) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center p-6">
          <div className="w-full max-w-md space-y-3">
            <ErrorState
              title="Unable to verify session"
              message={restoreError}
              onRetry={() => void retrySessionRestore?.()}
            />
            <div className="flex justify-center">
              <Button type="button" variant="ghost" size="sm" onClick={logout}>
                Sign in with another account
              </Button>
            </div>
          </div>
        </div>
      );
    }
    return <InitialLoadingState label="Verifying session..." />;
  }

  if (status === 'SESSION_EXPIRED') {
    return <Navigate to="/login?reason=session_expired" state={{ from: fromPath }} replace />;
  }

  if (!isAuthenticated || !role) {
    return <Navigate to="/login" state={{ from: fromPath }} replace />;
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
