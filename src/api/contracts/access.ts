import { z } from 'zod';

const RecordSchema = z.record(z.string(), z.unknown());

export interface StudentAccessPayload {
  student_id: number;
  folder_id: number;
}

export interface FolderAccessAssignPayload {
  student_id: number;
  folder_id: number;
}

export interface ValidateAccessParams {
  student_id: number;
  folder_id: number;
}

export interface AccessValidationResult {
  allowed: boolean;
  reason: string | null;
  isError?: boolean;
}

function isExplicitTrue(val: unknown): boolean {
  if (val === true || val === 1) return true;
  if (typeof val === 'string') {
    const s = val.trim().toLowerCase();
    return s === '1' || s === 'true' || s === 'allowed' || s === 'granted';
  }
  return false;
}

function isExplicitFalse(val: unknown): boolean {
  if (val === false || val === 0) return true;
  if (typeof val === 'string') {
    const s = val.trim().toLowerCase();
    return s === '0' || s === 'false' || s === 'denied' || s === 'forbidden';
  }
  return false;
}

/**
 * Fail-closed parser for GET/POST /ac.php.
 * Unknown, missing, contradictory, or message-only responses NEVER grant access.
 */
export function parseAccessValidationResponse(raw: unknown): AccessValidationResult {
  const parsed = RecordSchema.safeParse(raw);
  if (!parsed.success) {
    return { allowed: false, reason: 'Malformed access validation response.' };
  }
  const root = parsed.data;
  const nestedData = RecordSchema.safeParse(root.data);
  const d = nestedData.success ? { ...root, ...nestedData.data } : root;

  const statusLower = typeof d.status === 'string' ? d.status.trim().toLowerCase() : '';
  const hasDenialFlag =
    isExplicitFalse(d.allowed) ||
    isExplicitFalse(d.access) ||
    isExplicitFalse(d.has_access) ||
    isExplicitFalse(d.permission) ||
    isExplicitFalse(d.granted) ||
    d.success === false ||
    d.Success === false ||
    statusLower === 'denied' ||
    statusLower === 'forbidden';

  const hasExplicitPermissionField =
    isExplicitTrue(d.allowed) ||
    isExplicitTrue(d.access) ||
    isExplicitTrue(d.has_access) ||
    isExplicitTrue(d.permission) ||
    isExplicitTrue(d.granted) ||
    statusLower === 'allowed' ||
    statusLower === 'granted' ||
    statusLower === 'ok';

  const hasStructuredSuccessFlag = d.success === true || d.Success === true;

  const msg = typeof d.message === 'string' && d.message.trim() ? d.message.trim() : null;

  if (hasDenialFlag || (!hasExplicitPermissionField && !hasStructuredSuccessFlag)) {
    return {
      allowed: false,
      reason: msg ?? 'Access denied.',
    };
  }

  return {
    allowed: true,
    reason: msg,
  };
}
