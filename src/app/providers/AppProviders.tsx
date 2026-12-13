import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { createAuthService } from '@/api/services/authService';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ErrorBoundary } from '@/app/providers/ErrorBoundary';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import type { AuthSessionSnapshot } from '@/types/roles';

interface AppProvidersProps {
  children: ReactNode;
  authOverride?: AuthSessionSnapshot;
  authServiceOverride?: ReturnType<typeof createAuthService>;
}

export function AppProviders({ children, authOverride, authServiceOverride }: AppProvidersProps) {
  const [queryClient] = useState(() => createAppQueryClient());

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider
              {...(authOverride ? { value: authOverride } : {})}
              {...(authServiceOverride ? { authServiceOverride } : {})}
            >
              {children}
            </AuthProvider>
          </QueryClientProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
