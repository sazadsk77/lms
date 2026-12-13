import { Link } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';

export function UnauthorizedPage() {
  return (
    <AuthLayout>
      <h1 className="text-xl font-semibold">Access Denied</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Your current account does not have permission to access this portal route.
      </p>
      <div className="mt-4">
        <Link to="/login" className="text-sm font-medium underline">
          Return to Login
        </Link>
      </div>
    </AuthLayout>
  );
}
