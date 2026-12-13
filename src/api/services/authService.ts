import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import { ApiError } from '@/api/client/errorNormalizer';
import {
  extractRoleChoices,
  MeResponseSchema,
  normalizeUserProfile,
  VerifyTokenResponseSchema,
  type AuthenticatedUserProfile,
  type RoleChoiceOption,
} from '@/api/contracts/auth';
import { LoginSuccessResponseSchema, type LoginRequest } from '@/api/contracts/common';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';
import type { BackendRole } from '@/types/roles';

export type LoginOutcome =
  | {
      kind: 'AUTHENTICATED';
      token: string;
      role: BackendRole;
      user: AuthenticatedUserProfile;
    }
  | {
      kind: 'CHOOSE_ROLE';
      roles: RoleChoiceOption[];
    };

const ROLE_LOGIN_ENDPOINTS: Record<BackendRole, string> = {
  Superadmin: API_ENDPOINTS.auth.superadminLogin,
  admin: API_ENDPOINTS.auth.adminLogin,
  student: API_ENDPOINTS.auth.studentLogin,
  teacher: API_ENDPOINTS.auth.teacherLogin,
  parent: API_ENDPOINTS.auth.parentLogin,
};

export interface VerifyTokenExpectedClaims {
  expected_id?: number;
  expected_role?: BackendRole;
  expected_username?: string;
  expected_school_id?: number;
}

export function createAuthService(client: AxiosInstance = apiClient) {
  async function login(request: LoginRequest, signal?: AbortSignal): Promise<LoginOutcome> {
    const response = await client.post<unknown>(API_ENDPOINTS.auth.login, request, {
      ...(signal ? { signal } : {}),
    });

    const parsed = LoginSuccessResponseSchema.safeParse(response.data);
    if (!parsed.success || !parsed.data.success) {
      throw new ApiError(
        'Unexpected authentication response from server.',
        'INVALID_RESPONSE',
        response.status,
      );
    }

    const data = parsed.data;

    if (data.choose_role === true) {
      const roles = extractRoleChoices(data as Record<string, unknown>);
      if (roles.length === 0) {
        throw new ApiError(
          'Role selection is required, but no valid roles were returned by the server.',
          'INVALID_RESPONSE',
          response.status,
        );
      }
      return { kind: 'CHOOSE_ROLE', roles };
    }

    if (!data.token || !data.role) {
      throw new ApiError(
        'Authentication succeeded without a valid token or role.',
        'INVALID_RESPONSE',
        response.status,
      );
    }

    const user = normalizeUserProfile(data.user ?? {}, data.role);
    return {
      kind: 'AUTHENTICATED',
      token: data.token,
      role: data.role,
      user,
    };
  }

  async function loginWithRoleEndpoint(
    role: BackendRole,
    request: LoginRequest,
    signal?: AbortSignal,
  ): Promise<LoginOutcome> {
    const endpoint = ROLE_LOGIN_ENDPOINTS[role];
    const response = await client.post<unknown>(endpoint, request, {
      ...(signal ? { signal } : {}),
    });

    const parsed = LoginSuccessResponseSchema.safeParse(response.data);
    if (!parsed.success || !parsed.data.success || !parsed.data.token || !parsed.data.role) {
      throw new ApiError(
        'Unexpected role-locked authentication response from server.',
        'INVALID_RESPONSE',
        response.status,
      );
    }

    return {
      kind: 'AUTHENTICATED',
      token: parsed.data.token,
      role: parsed.data.role,
      user: normalizeUserProfile(parsed.data.user ?? {}, parsed.data.role),
    };
  }

  async function verifyToken(
    expected?: VerifyTokenExpectedClaims,
    signal?: AbortSignal,
  ): Promise<boolean> {
    const response = await client.get<unknown>(API_ENDPOINTS.auth.verifyToken, {
      params: expected,
      ...(signal ? { signal } : {}),
    });
    const parsed = VerifyTokenResponseSchema.safeParse(response.data);
    if (!parsed.success) {
      return false;
    }
    if (
      parsed.data.success === false ||
      parsed.data.Success === false ||
      parsed.data.valid === false
    ) {
      return false;
    }
    return true;
  }

  async function verifyTokenPost(
    body: VerifyTokenExpectedClaims & { token?: string },
    signal?: AbortSignal,
  ): Promise<boolean> {
    const response = await client.post<unknown>(API_ENDPOINTS.auth.verifyToken, body, {
      ...(signal ? { signal } : {}),
    });
    const parsed = VerifyTokenResponseSchema.safeParse(response.data);
    return parsed.success && parsed.data.success !== false && parsed.data.Success !== false;
  }

  async function getCurrentUser(
    fallbackRole: BackendRole,
    signal?: AbortSignal,
  ): Promise<AuthenticatedUserProfile> {
    const response = await client.get<unknown>(API_ENDPOINTS.auth.me, {
      ...(signal ? { signal } : {}),
    });
    const parsed = MeResponseSchema.safeParse(response.data);
    if (!parsed.success) {
      throw new ApiError(
        'Unexpected user profile response from server.',
        'INVALID_RESPONSE',
        response.status,
      );
    }
    const rawRecord =
      parsed.data.user ?? parsed.data.data ?? (parsed.data as Record<string, unknown>);
    return normalizeUserProfile(rawRecord, fallbackRole);
  }

  return {
    login,
    loginWithRoleEndpoint,
    verifyToken,
    verifyTokenPost,
    getCurrentUser,
  };
}

export const authService = createAuthService();
