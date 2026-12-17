import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosHeaders, type AxiosAdapter } from 'axios';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from '@/api/client/axiosClient';
import { ApiError } from '@/api/client/errorNormalizer';
import { createAuthService } from '@/api/services/authService';
import { AppProviders } from '@/app/providers/AppProviders';
import { AppRoutes } from '@/app/router/routes';
import { isJwtClientValid, parseJwtPayload } from '@/features/auth/jwtUtils';
import type { BackendRole } from '@/types/roles';

function createFakeJwt(expOffsetSeconds: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      sub: 1,
      exp: Math.floor(Date.now() / 1000) + expOffsetSeconds,
    }),
  );
  return `${header}.${payload}.fake-sig`;
}

function createMockAuthService(overrides?: Partial<ReturnType<typeof createAuthService>>) {
  return {
    login: vi.fn(),
    loginWithRoleEndpoint: vi.fn(),
    verifyToken: vi.fn().mockResolvedValue(true),
    verifyTokenPost: vi.fn().mockResolvedValue(true),
    getCurrentUser: vi.fn(),
    ...overrides,
  };
}

describe('Phase 04 JWT utilities & AuthService', () => {
  it('validates JWT structure and expiration without verifying secrets', () => {
    const valid = createFakeJwt(3600);
    const expired = createFakeJwt(-60);

    expect(parseJwtPayload(valid)?.sub).toBe(1);
    expect(isJwtClientValid(valid)).toBe(true);
    expect(isJwtClientValid(expired)).toBe(false);
    expect(isJwtClientValid('malformed.token')).toBe(false);
    expect(parseJwtPayload('a.not-base64!.c')).toBeNull();
  });

  it('rejects invalid login response schemas from server', async () => {
    const adapter: AxiosAdapter = async (config) => ({
      data: { success: true },
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
    });
    const client = createApiClient({ baseUrl: 'https://lms.childinfo.in/lms_v3' });
    client.defaults.adapter = adapter;
    const service = createAuthService(client);

    await expect(service.login({ username: 'u', password: 'p' })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('parses choose_role responses without fabricating roles', async () => {
    const adapter: AxiosAdapter = async (config) => ({
      data: {
        success: true,
        choose_role: true,
        roles: ['admin', 'teacher', 'unknown_role'],
      },
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
    });
    const client = createApiClient({ baseUrl: 'https://lms.childinfo.in/lms_v3' });
    client.defaults.adapter = adapter;
    const service = createAuthService(client);

    const result = await service.login({ username: '9999999999', password: 'p' });
    expect(result.kind).toBe('CHOOSE_ROLE');
    if (result.kind === 'CHOOSE_ROLE') {
      expect(result.roles.map((r) => r.role)).toEqual(['admin', 'teacher']);
    }
  });
});

describe('Phase 04 Unified Login, Role Selection, Session & Logout', () => {
  it.each<[BackendRole, RegExp]>([
    ['Superadmin', /welcome, test account/i],
    ['admin', /welcome, test account/i],
    ['student', /welcome, test account/i],
  ])('authenticates %s and redirects to its portal', async (role, headingRegex) => {
    const user = userEvent.setup();
    const token = createFakeJwt(3600);
    const service = createMockAuthService({
      login: vi.fn().mockResolvedValue({
        kind: 'AUTHENTICATED',
        token,
        role,
        user: {
          id: 10,
          schoolId: role === 'Superadmin' ? null : 5,
          admId: null,
          name: 'Test Account',
          username: 'user1',
          role,
          raw: {},
        },
      }),
      getCurrentUser: vi.fn().mockResolvedValue({
        id: 10,
        schoolId: role === 'Superadmin' ? null : 5,
        admId: null,
        name: 'Test Account',
        username: 'user1',
        role,
        raw: {},
      }),
    });

    render(
      <AppProviders authServiceOverride={service}>
        <MemoryRouter initialEntries={['/login']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    await user.type(screen.getByLabelText(/admission id or mobile number/i), 'testuser');
    await user.type(screen.getByLabelText(/^password/i), 'Pass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: headingRegex })).toBeInTheDocument();
  });

  it('displays server/credential errors on 401 and network failure', async () => {
    const user = userEvent.setup();
    const service = createMockAuthService({
      login: vi
        .fn()
        .mockRejectedValueOnce(new ApiError('Invalid credentials.', 'UNAUTHORIZED', 401))
        .mockRejectedValueOnce(new ApiError('Unable to reach the server.', 'NETWORK_ERROR', null)),
    });

    render(
      <AppProviders authServiceOverride={service}>
        <MemoryRouter initialEntries={['/login']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    await user.type(screen.getByLabelText(/admission id or mobile number/i), 'baduser');
    await user.type(screen.getByLabelText(/^password/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials.');

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to reach the server.');
  });

  it('handles choose_role flow, selection, and cancellation', async () => {
    const user = userEvent.setup();
    const token = createFakeJwt(3600);
    const loginMock = vi
      .fn()
      .mockResolvedValueOnce({
        kind: 'CHOOSE_ROLE',
        roles: [
          { role: 'admin', label: 'School Admin' },
          { role: 'teacher', label: 'Teacher' },
        ],
      })
      .mockResolvedValueOnce({
        kind: 'CHOOSE_ROLE',
        roles: [
          { role: 'admin', label: 'School Admin' },
          { role: 'teacher', label: 'Teacher' },
        ],
      })
      .mockResolvedValueOnce({
        kind: 'AUTHENTICATED',
        token,
        role: 'admin',
        user: {
          id: 2,
          schoolId: 3,
          admId: null,
          name: 'Admin User',
          username: '9999999999',
          role: 'admin',
          raw: {},
        },
      });

    const service = createMockAuthService({
      login: loginMock,
      getCurrentUser: vi.fn().mockResolvedValue({
        id: 2,
        schoolId: 3,
        admId: null,
        name: 'Admin User',
        username: '9999999999',
        role: 'admin',
        raw: {},
      }),
    });

    render(
      <AppProviders authServiceOverride={service}>
        <MemoryRouter initialEntries={['/login']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    await user.type(screen.getByLabelText(/admission id or mobile number/i), '9999999999');
    await user.type(screen.getByLabelText(/^password/i), 'Pass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('dialog', { name: /select account role/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    await screen.findByRole('dialog', { name: /select account role/i });
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(
      await screen.findByRole('heading', { name: /welcome, admin user/i }),
    ).toBeInTheDocument();
    expect(loginMock).toHaveBeenLastCalledWith(
      { username: '9999999999', password: 'Pass123', role: 'admin' },
      expect.any(AbortSignal),
    );
  });

  it('rejects expired JWT and fails closed when verifyToken returns false', async () => {
    const user = userEvent.setup();
    const expiredToken = createFakeJwt(-10);
    const service = createMockAuthService({
      login: vi.fn().mockResolvedValue({
        kind: 'AUTHENTICATED',
        token: expiredToken,
        role: 'student',
        user: {
          id: 1,
          schoolId: 1,
          admId: 'ADM1',
          name: 'Student',
          username: 'ADM1',
          role: 'student',
          raw: {},
        },
      }),
    });

    render(
      <AppProviders authServiceOverride={service}>
        <MemoryRouter initialEntries={['/login']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    await user.type(screen.getByLabelText(/admission id or mobile number/i), 'ADM1');
    await user.type(screen.getByLabelText(/^password/i), 'Pass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/malformed or expired/i);
  });

  it('prevents duplicate login submissions while request is in flight and supports logout', async () => {
    const user = userEvent.setup();
    const token = createFakeJwt(3600);
    let resolveLogin!: (val: unknown) => void;
    const loginPromise = new Promise((res) => {
      resolveLogin = res;
    });

    const service = createMockAuthService({
      login: vi.fn().mockReturnValue(loginPromise),
      getCurrentUser: vi.fn().mockResolvedValue({
        id: 1,
        schoolId: 1,
        admId: 'ADM1',
        name: 'Student One',
        username: 'ADM1',
        role: 'student',
        raw: {},
      }),
    });

    render(
      <AppProviders authServiceOverride={service}>
        <MemoryRouter initialEntries={['/login']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    await user.type(screen.getByLabelText(/admission id or mobile number/i), 'ADM1');
    await user.type(screen.getByLabelText(/^password/i), 'Pass123');
    const submitBtn = screen.getByRole('button', { name: /sign in/i });
    await user.click(submitBtn);
    await user.click(submitBtn);
    expect(service.login).toHaveBeenCalledTimes(1);

    resolveLogin({
      kind: 'AUTHENTICATED',
      token,
      role: 'student',
      user: {
        id: 1,
        schoolId: 1,
        admId: 'ADM1',
        name: 'Student One',
        username: 'ADM1',
        role: 'student',
        raw: {},
      },
    });

    expect(
      await screen.findByRole('heading', { name: /welcome, student one/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Open user menu' }));
    await user.click(screen.getByRole('menuitem', { name: /sign out/i }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /sign in to lms v3/i })).toBeInTheDocument(),
    );
  });

  it('BUG-003: authenticates teacher via registered mobile and sanitizes enumerating 401 messages for Staff ID attempts', async () => {
    const user = userEvent.setup();
    const token = createFakeJwt(3600);
    const service = createMockAuthService({
      login: vi
        .fn()
        .mockRejectedValueOnce(
          new ApiError(
            "No account found for 'RCM123'. Please check your Admission ID or Mobile Number.",
            'UNAUTHORIZED',
            401,
          ),
        )
        .mockResolvedValueOnce({
          kind: 'AUTHENTICATED',
          token,
          role: 'teacher',
          user: {
            id: 42,
            schoolId: 2,
            admId: null,
            name: 'Teacher One',
            username: '9876543210',
            role: 'teacher',
            raw: { user_id: 42, school_id: 2, name: 'Teacher One', staff_code: 'RCM123' },
          },
        }),
      getCurrentUser: vi.fn().mockResolvedValue({
        id: 42,
        schoolId: 2,
        admId: null,
        name: 'Teacher One',
        username: '9876543210',
        role: 'teacher',
        raw: { user_id: 42, school_id: 2, name: 'Teacher One', staff_code: 'RCM123' },
      }),
    });

    render(
      <AppProviders authServiceOverride={service}>
        <MemoryRouter initialEntries={['/login']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    await user.type(screen.getByLabelText(/admission id or mobile number/i), 'RCM123');
    await user.type(screen.getByLabelText(/^password/i), 'Pass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/invalid credentials/i);
    expect(alert).toHaveTextContent(/registered mobile number/i);
    expect(alert).not.toHaveTextContent(/no account found/i);
    expect(alert).not.toHaveTextContent(/RCM123/);

    await user.clear(screen.getByLabelText(/admission id or mobile number/i));
    await user.type(screen.getByLabelText(/admission id or mobile number/i), '9876543210');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByRole('heading', { name: /welcome, teacher one/i }),
    ).toBeInTheDocument();
  });
});
