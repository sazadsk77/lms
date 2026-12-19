import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getRouteForRole, isBackendRole } from '@/api/adapters/roleAdapter';
import { LoginFormSchema, type LoginFormValues } from '@/api/contracts/auth';
import { useAuth } from '@/app/providers/AuthContext';
import { InitialLoadingState } from '@/components/shared/ApplicationStates';
import { Button } from '@/components/ui/Button';
import { Alert, ErrorState } from '@/components/ui/Feedback';
import { FormField } from '@/components/ui/Form';
import { Input, PasswordInput } from '@/components/ui/Input';
import { RoleSelectionDialog } from '@/features/auth/RoleSelectionDialog';
import { AuthLayout } from '@/layouts/AuthLayout';
import type { BackendRole } from '@/types/roles';

function resolvePostLoginDestination(resolvedRole: BackendRole, rawFrom: unknown): string {
  const defaultRoute = getRouteForRole(resolvedRole);
  if (typeof rawFrom !== 'string' || !rawFrom.startsWith('/') || rawFrom.startsWith('//')) {
    return defaultRoute;
  }
  const rolePrefix = `/${defaultRoute.split('/')[1] ?? ''}`;
  if (rolePrefix.length > 1 && rawFrom.startsWith(rolePrefix)) {
    return rawFrom;
  }
  return defaultRoute;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const {
    status,
    role,
    roleChoices,
    authError,
    restoreError,
    login,
    selectRole,
    cancelRoleSelection,
    retrySessionRestore,
    logout,
  } = useAuth();
  const requestedFrom = (location.state as { from?: unknown } | null)?.from;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(LoginFormSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  useEffect(() => {
    if (status === 'AUTHENTICATED' && role && isBackendRole(role)) {
      navigate(resolvePostLoginDestination(role, requestedFrom), { replace: true });
    }
  }, [navigate, requestedFrom, role, status]);

  if (status === 'INITIALIZING') {
    if (restoreError) {
      return (
        <AuthLayout>
          <div className="space-y-4">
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
        </AuthLayout>
      );
    }
    return <InitialLoadingState label="Verifying session..." />;
  }

  const isSubmitting = status === 'AUTHENTICATING';
  const isSessionExpiredNotice =
    status === 'SESSION_EXPIRED' || searchParams.get('reason') === 'session_expired';

  const onSubmit = async (values: LoginFormValues) => {
    if (isSubmitting) {
      return;
    }
    const resolvedRole = await login({
      username: values.username,
      password: values.password,
    });
    if (resolvedRole && isBackendRole(resolvedRole)) {
      navigate(resolvePostLoginDestination(resolvedRole, requestedFrom), { replace: true });
    }
  };

  const handleSelectRole = async (selectedRole: BackendRole) => {
    const resolvedRole = await selectRole(selectedRole);
    if (resolvedRole && isBackendRole(resolvedRole)) {
      navigate(resolvePostLoginDestination(resolvedRole, requestedFrom), { replace: true });
    }
  };

  return (
    <AuthLayout>
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Sign in to LMS v3</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your registered Mobile Number or Student Admission ID to access your portal.
        </p>
      </div>

      {authError ? (
        <div className="mb-4">
          <Alert variant="destructive">{authError}</Alert>
        </div>
      ) : isSessionExpiredNotice ? (
        <div className="mb-4">
          <Alert variant="warning">Your session has expired. Please sign in again.</Alert>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormField
          label="Student Admission ID or Mobile Number"
          htmlFor="login-username"
          required
          error={errors.username?.message}
        >
          <Input
            id="login-username"
            autoComplete="username"
            placeholder="e.g. 9876543210 or ADM2026001"
            hasError={Boolean(errors.username)}
            disabled={isSubmitting}
            {...register('username')}
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Teachers, School Admins, and Superadmin: use your registered Mobile Number.
          </p>
        </FormField>

        <FormField
          label="Password"
          htmlFor="login-password"
          required
          error={errors.password?.message}
        >
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Enter your password"
            hasError={Boolean(errors.password)}
            disabled={isSubmitting}
            {...register('password')}
          />
        </FormField>

        <Button type="submit" className="w-full" isLoading={isSubmitting} disabled={isSubmitting}>
          Sign In
        </Button>
      </form>

      <RoleSelectionDialog
        open={status === 'ROLE_SELECTION_REQUIRED'}
        onClose={cancelRoleSelection}
        roles={roleChoices}
        onSelectRole={handleSelectRole}
        isLoading={isSubmitting}
      />
    </AuthLayout>
  );
}
