import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/client/errorNormalizer';
import type { createAuthService } from '@/api/services/authService';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AuthProvider, useAuth } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ProtectedRoute } from '@/app/router/ProtectedRoute';
import { ToastProvider } from '@/components/ui/Feedback';
import { AUTH_TOKEN_STORAGE_KEY } from '@/features/auth/authStorage';
import { LoginPage } from '@/features/auth/LoginPage';

function makeFakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.sig`;
}

function ProtectedTarget({ label }: { label: string }) {
  const { role, schoolId, logout } = useAuth();
  return (
    <div>
      <span>{label}</span>
      <span data-testid="auth-meta">{`${role}:${schoolId ?? 'none'}`}</span>
      <button type="button" onClick={logout}>
        Sign out
      </button>
    </div>
  );
}

function renderApp(authSvc: ReturnType<typeof createAuthService>, initialRoute: string) {
  const qc = createAppQueryClient();
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <AuthProvider authServiceOverride={authSvc}>
            <MemoryRouter initialEntries={[initialRoute]}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/unauthorized" element={<div>Unauthorized Page</div>} />
                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route
                    path="/admin/teachers"
                    element={<ProtectedTarget label="Admin Teachers Protected" />}
                  />
                </Route>
                <Route element={<ProtectedRoute allowedRoles={['Superadmin']} />}>
                  <Route
                    path="/superadmin/dashboard"
                    element={<ProtectedTarget label="Superadmin Dashboard" />}
                  />
                </Route>
                <Route element={<ProtectedRoute allowedRoles={['teacher']} />}>
                  <Route
                    path="/teacher/dashboard"
                    element={<ProtectedTarget label="Teacher Dashboard" />}
                  />
                </Route>
                <Route element={<ProtectedRoute allowedRoles={['student']} />}>
                  <Route
                    path="/student/learning"
                    element={<ProtectedTarget label="Student Learning Protected" />}
                  />
                </Route>
              </Routes>
            </MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('AUTH-SESSION-002: Persistent localStorage JWT Session Restoration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('stores only the raw JWT in lms_v3_auth_token and restores protected route without flashing login', async () => {
    const token = makeFakeJwt({
      sub: 10,
      role: 'admin',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);

    const authSvc = {
      login: vi.fn(),
      loginWithRoleEndpoint: vi.fn(),
      verifyToken: vi.fn().mockResolvedValue(true),
      verifyTokenPost: vi.fn(),
      getCurrentUser: vi.fn().mockResolvedValue({
        id: 10,
        schoolId: 2,
        admId: null,
        name: 'School Admin',
        username: '9876543210',
        role: 'admin',
        raw: {},
      }),
    } as unknown as ReturnType<typeof createAuthService>;

    renderApp(authSvc, '/admin/teachers');

    // Shows verifying session first, never flashing login form
    expect(screen.getAllByText(/verifying session/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByRole('button', { name: /sign in/i })).not.toBeInTheDocument();

    expect(await screen.findByText('Admin Teachers Protected')).toBeInTheDocument();
    expect(screen.getByTestId('auth-meta')).toHaveTextContent('admin:2');
    expect(window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBe(token);
  });

  it('clears expired or revoked stored tokens and redirects to session-expired login', async () => {
    const expiredToken = makeFakeJwt({
      sub: 10,
      role: 'student',
      exp: Math.floor(Date.now() / 1000) - 60,
    });
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, expiredToken);

    const authSvc = {
      login: vi.fn(),
      loginWithRoleEndpoint: vi.fn(),
      verifyToken: vi.fn(),
      verifyTokenPost: vi.fn(),
      getCurrentUser: vi.fn(),
    } as unknown as ReturnType<typeof createAuthService>;

    renderApp(authSvc, '/student/learning');

    expect(await screen.findByText(/your session has expired/i)).toBeInTheDocument();
    expect(authSvc.verifyToken).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('handles temporary network failure during restoration with retry and recovers cleanly', async () => {
    const user = userEvent.setup();
    const token = makeFakeJwt({
      sub: 5,
      role: 'teacher',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);

    const authSvc = {
      login: vi.fn(),
      loginWithRoleEndpoint: vi.fn(),
      verifyToken: vi
        .fn()
        .mockRejectedValueOnce(
          new ApiError(
            'Unable to reach the server. Please check your network connection.',
            'NETWORK_ERROR',
          ),
        )
        .mockResolvedValueOnce(true),
      verifyTokenPost: vi.fn(),
      getCurrentUser: vi.fn().mockResolvedValue({
        id: 5,
        schoolId: 2,
        admId: null,
        name: 'Teacher One',
        username: '9876500001',
        role: 'teacher',
        raw: {},
      }),
    } as unknown as ReturnType<typeof createAuthService>;

    renderApp(authSvc, '/teacher/dashboard');

    expect(await screen.findByText(/unable to verify session/i)).toBeInTheDocument();
    // Protected content must not render while unverified; token remains stored for retry
    expect(screen.queryByText('Teacher Dashboard')).not.toBeInTheDocument();
    expect(window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBe(token);

    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByText('Teacher Dashboard')).toBeInTheDocument();
  });

  it('synchronizes logout across tabs via storage events and prevents stale in-flight restoration', async () => {
    const token = makeFakeJwt({
      sub: 1,
      role: 'Superadmin',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);

    const authSvc = {
      login: vi.fn(),
      loginWithRoleEndpoint: vi.fn(),
      verifyToken: vi.fn().mockResolvedValue(true),
      verifyTokenPost: vi.fn(),
      getCurrentUser: vi.fn().mockResolvedValue({
        id: 1,
        schoolId: null,
        admId: null,
        name: 'Superadmin',
        username: '9999999999',
        role: 'Superadmin',
        raw: {},
      }),
    } as unknown as ReturnType<typeof createAuthService>;

    renderApp(authSvc, '/superadmin/dashboard');
    expect(await screen.findByText('Superadmin Dashboard')).toBeInTheDocument();

    // Simulate another tab removing the token on logout
    act(() => {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: AUTH_TOKEN_STORAGE_KEY,
          oldValue: token,
          newValue: null,
        }),
      );
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    });
  });
});
