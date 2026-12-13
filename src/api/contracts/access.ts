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
}

/**
 * Fail-closed parser for GET/POST /ac.php.
 * Unknown, missing, or malformed responses NEVER grant access.
 */
export function parseAccessValidationResponse(raw: unknown): AccessValidationResult {
  const parsed = RecordSchema.safeParse(raw);
  if (!parsed.success) {
    return { allowed: false, reason: 'Malformed access validation response.' };
  }
  const d = parsed.data;
  const explicitlyAllowed =
    d.allowed === true ||
    d.access === true ||
    d.has_access === true ||
    d.access === 1 ||
    (typeof d.status === 'string' && d.status.toLowerCase() === 'allowed');

  const explicitlyDenied =
    d.allowed === false ||
    d.access === false ||
    d.has_access === false ||
    d.success === false ||
    d.Success === false ||
    (typeof d.status === 'string' && d.status.toLowerCase() === 'denied');

  if (explicitlyDenied || !explicitlyAllowed) {
    return {
      allowed: false,
      reason:
        typeof d.message === 'string' && d.message.trim() ? d.message.trim() : 'Access denied.',
    };
  }

  return {
    allowed: true,
    reason: typeof d.message === 'string' && d.message.trim() ? d.message.trim() : null,
  };
}
