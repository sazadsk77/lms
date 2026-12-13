import { Link } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';

export function UnsupportedRolePage() {
  return (
    <AuthLayout>
      <h1 className="text-xl font-semibold">Portal Not Available</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        This role is recognized by the backend authentication system, but its dedicated web portal
        is not part of the current release scope.
      </p>
      <div className="mt-4">
        <Link to="/login" className="text-sm font-medium underline">
          Return to Login
        </Link>
      </div>
    </AuthLayout>
  );
}
