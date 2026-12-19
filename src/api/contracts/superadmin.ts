import { z } from 'zod';

export interface SchoolSummary {
  id: number;
  schoolName: string;
  shortcode: string | null;
  managedBy: string | null;
  mobileNo: string | null;
  address: string | null;
  includeSuperadminContent: boolean | null;
  studentCount: number | null;
  teacherCount: number | null;
}

export interface SchoolsListResult {
  schools: SchoolSummary[];
  totalSchools: number | null;
}

export type ContentGroupOwnerType = 'Superadmin' | 'School' | 'Unknown';

export interface ContentGroupSummary {
  key: string;
  name: string;
  owner: string | null;
  ownerType: ContentGroupOwnerType;
  schoolId: number | null;
  folderCount: number | null;
  videoCount: number | null;
}

export interface ContentGroupsResult {
  groups: ContentGroupSummary[];
}

export const OnboardSchoolRequestSchema = z.object({
  school_name: z.string().trim().min(1, 'School name is required'),
  shortcode: z.string().trim().min(1, 'Shortcode is required'),
  managed_by: z.string().trim().min(1, 'Administrator / manager name is required'),
  mobile_no: z.string().trim().min(1, 'Mobile number is required'),
  address: z.string().trim().min(1, 'Address is required'),
  password: z.string().optional(),
  include_superadmin_content: z.union([z.literal(0), z.literal(1)]).optional(),
});

export type OnboardSchoolRequest = z.infer<typeof OnboardSchoolRequestSchema>;

export const UpdateSchoolRequestSchema = z.object({
  school_id: z.number().int().positive(),
  school_name: z.string().trim().min(1, 'School name cannot be empty').optional(),
  shortcode: z.string().trim().min(1, 'Shortcode cannot be empty').optional(),
  managed_by: z.string().trim().min(1, 'Manager name cannot be empty').optional(),
  mobile_no: z.string().trim().min(1, 'Mobile number cannot be empty').optional(),
  address: z.string().trim().min(1, 'Address cannot be empty').optional(),
});

export type UpdateSchoolRequest = z.infer<typeof UpdateSchoolRequestSchema>;

export const ResetSchoolAdminPasswordSchema = z.object({
  school_id: z.number().int().positive(),
  new_password: z.string().min(1, 'New password is required'),
});

export type ResetSchoolAdminPasswordRequest = z.infer<typeof ResetSchoolAdminPasswordSchema>;

export const ToggleSharedContentSchema = z.object({
  school_id: z.number().int().positive(),
  include_superadmin_content: z.union([z.literal(0), z.literal(1)]),
});

export type ToggleSharedContentRequest = z.infer<typeof ToggleSharedContentSchema>;

export const MutationAckSchema = z
  .object({
    success: z.boolean().optional(),
    Success: z.boolean().optional(),
    message: z.string().optional(),
    school_id: z.union([z.number(), z.string()]).optional(),
  })
  .passthrough();

export type MutationAck = z.infer<typeof MutationAckSchema>;

const RecordSchema = z.record(z.string(), z.unknown());

function toIntOrNull(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val;
  }
  if (typeof val === 'string' && val.trim().length > 0) {
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function toStringOrNull(val: unknown): string | null {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

function toBoolOrNull(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  if (val === 1 || val === '1' || val === 'true') return true;
  if (val === 0 || val === '0' || val === 'false') return false;
  return null;
}

function mapSchoolRecord(r: Record<string, unknown>): SchoolSummary | null {
  const id = toIntOrNull(r.school_id ?? r.id);
  if (id === null) return null;

  return {
    id,
    schoolName: toStringOrNull(r.school_name ?? r.name) ?? `School #${id}`,
    shortcode: toStringOrNull(r.shortcode),
    managedBy: toStringOrNull(r.managed_by),
    mobileNo: toStringOrNull(r.mobile_no),
    address: toStringOrNull(r.address),
    includeSuperadminContent: toBoolOrNull(r.include_superadmin_content),
    studentCount: toIntOrNull(r.student_count ?? r.students_count),
    teacherCount: toIntOrNull(r.teacher_count ?? r.teachers_count),
  };
}

function extractArray(raw: unknown, candidateKeys: readonly string[]): unknown[] | null {
  if (Array.isArray(raw)) {
    return raw;
  }
  const obj = RecordSchema.safeParse(raw);
  if (!obj.success) {
    return null;
  }
  for (const key of candidateKeys) {
    const val = obj.data[key];
    if (Array.isArray(val)) {
      return val;
    }
  }
  if (obj.data.school && typeof obj.data.school === 'object' && !Array.isArray(obj.data.school)) {
    return [obj.data.school];
  }
  return null;
}

export function parseSchoolsResponse(raw: unknown): SchoolsListResult {
  const arr = extractArray(raw, ['schools', 'data', 'items', 'list']);
  if (!arr) {
    return { schools: [], totalSchools: null };
  }

  const schools: SchoolSummary[] = [];
  for (const entry of arr) {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) continue;
    const mapped = mapSchoolRecord(parsed.data);
    if (mapped) schools.push(mapped);
  }

  const rootObj = RecordSchema.safeParse(raw);
  const explicitTotal = rootObj.success
    ? toIntOrNull(rootObj.data.total ?? rootObj.data.total_schools)
    : null;
  const isPaginated = rootObj.success
    ? Boolean(rootObj.data.next_page ?? rootObj.data.has_more ?? rootObj.data.pagination)
    : false;

  const totalSchools =
    explicitTotal !== null ? explicitTotal : !isPaginated ? schools.length : null;

  return { schools, totalSchools };
}

export function parseSchoolDetailResponse(
  raw: unknown,
  requestedSchoolId?: number,
): SchoolSummary | null {
  const list = parseSchoolsResponse(raw);
  if (list.schools.length > 0) {
    if (requestedSchoolId !== undefined) {
      return list.schools.find((s) => s.id === requestedSchoolId) ?? list.schools[0] ?? null;
    }
    return list.schools[0] ?? null;
  }
  const obj = RecordSchema.safeParse(raw);
  if (!obj.success) return null;
  const nested =
    obj.data.data && typeof obj.data.data === 'object' && !Array.isArray(obj.data.data)
      ? (obj.data.data as Record<string, unknown>)
      : obj.data;
  return mapSchoolRecord(nested);
}

export function parseContentGroupsResponse(raw: unknown): ContentGroupsResult {
  const arr = extractArray(raw, ['groups', 'content_groups', 'data', 'items']);
  if (!arr) {
    return { groups: [] };
  }

  const groups: ContentGroupSummary[] = [];
  arr.forEach((entry, index) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;

    const owner = toStringOrNull(r.owner ?? r.owner_name ?? r.school_name);
    const schoolId = toIntOrNull(r.school_id);

    let ownerType: ContentGroupOwnerType = 'Unknown';
    if (
      owner?.toLowerCase() === 'superadmin' ||
      r.is_superadmin === true ||
      r.type === 'superadmin'
    ) {
      ownerType = 'Superadmin';
    } else if (schoolId !== null || (owner && owner.toLowerCase() !== 'superadmin')) {
      ownerType = 'School';
    }

    const name =
      toStringOrNull(r.name ?? r.group_name ?? r.title ?? owner) ??
      (ownerType === 'Superadmin' ? 'Master Library' : 'Content Source');

    groups.push({
      key: String(r.id ?? r.school_id ?? owner ?? index),
      name,
      owner,
      ownerType,
      schoolId,
      folderCount: toIntOrNull(r.folder_count ?? r.folders_count),
      videoCount: toIntOrNull(r.video_count ?? r.videos_count),
    });
  });

  return { groups };
}
