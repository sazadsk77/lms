import { z } from 'zod';
import { isBackendRole } from '@/api/adapters/roleAdapter';
import { BackendRoleSchema } from '@/api/contracts/common';
import type { BackendRole } from '@/types/roles';

/**
 * Form & API validation schema for unified login.
 * Note: password is NEVER trimmed or altered.
 */
export const LoginFormSchema = z.object({
  username: z.string().trim().min(1, 'Admission ID or mobile number is required'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginFormValues = z.infer<typeof LoginFormSchema>;

export const VerifyTokenResponseSchema = z
  .object({
    success: z.boolean().optional(),
    Success: z.boolean().optional(),
    valid: z.boolean().optional(),
    message: z.string().optional(),
  })
  .passthrough();

export const MeResponseSchema = z
  .object({
    success: z.boolean().optional(),
    user: z.record(z.string(), z.unknown()).optional(),
    data: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export interface AuthenticatedUserProfile {
  id: number | null;
  schoolId: number | null;
  admId: string | null;
  name: string | null;
  username: string | null;
  role: BackendRole;
  raw: Record<string, unknown>;
}

export interface RoleChoiceOption {
  role: BackendRole;
  label: string;
}

function toNumericId(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function toOptionalString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

const ROLE_LABELS: Record<BackendRole, string> = {
  Superadmin: 'Superadmin',
  admin: 'School Admin',
  teacher: 'Teacher',
  parent: 'Parent',
  student: 'Student',
};

/**
 * Extracts only backend-returned roles during `choose_role: true` disambiguation.
 * Never fabricates roles.
 */
export function extractRoleChoices(payload: Record<string, unknown>): RoleChoiceOption[] {
  const candidates = payload.roles ?? payload.available_roles ?? payload.options;
  if (!Array.isArray(candidates)) {
    return [];
  }
  const seen = new Set<BackendRole>();
  const result: RoleChoiceOption[] = [];

  for (const item of candidates) {
    const rawRole =
      typeof item === 'string'
        ? item
        : item && typeof item === 'object'
          ? (item as Record<string, unknown>).role
          : null;

    if (isBackendRole(rawRole) && !seen.has(rawRole)) {
      seen.add(rawRole);
      const customLabel =
        item && typeof item === 'object'
          ? toOptionalString((item as Record<string, unknown>).label)
          : null;
      result.push({
        role: rawRole,
        label: customLabel ?? ROLE_LABELS[rawRole],
      });
    }
  }

  return result;
}

/**
 * Extracts verified profile fields conservatively without inventing missing data.
 */
export function normalizeUserProfile(
  rawUser: Record<string, unknown>,
  fallbackRole: BackendRole,
): AuthenticatedUserProfile {
  const roleCandidate = rawUser.role;
  const parsedRole = BackendRoleSchema.safeParse(roleCandidate);

  return {
    id:
      toNumericId(rawUser.id) ??
      toNumericId(rawUser.user_id) ??
      toNumericId(rawUser.stu_id) ??
      toNumericId(rawUser.admin_id),
    schoolId: toNumericId(rawUser.school_id),
    admId: toOptionalString(rawUser.adm_id) ?? toOptionalString(rawUser.adm_number),
    name:
      toOptionalString(rawUser.name) ??
      toOptionalString(rawUser.full_name) ??
      toOptionalString(rawUser.managed_by) ??
      toOptionalString(rawUser.school_name),
    username: toOptionalString(rawUser.username) ?? toOptionalString(rawUser.mobile_no),
    role: parsedRole.success ? parsedRole.data : fallbackRole,
    raw: rawUser,
  };
}
