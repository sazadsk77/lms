import { AuthLayout } from '@/layouts/AuthLayout';

export function LoginPage() {
  return (
    <AuthLayout>
      <h1 className="text-xl font-semibold">Sign in to LMS v3</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Unified multi-school authentication portal. Sign-in integration will be enabled in Phase 04.
      </p>
    </AuthLayout>
  );
}
