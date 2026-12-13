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
    const r = parsed.data;
    const id = toIntOrNull(r.school_id ?? r.id);
    if (id === null) continue;

    const schoolName = toStringOrNull(r.school_name ?? r.name) ?? `School #${id}`;

    schools.push({
      id,
      schoolName,
      shortcode: toStringOrNull(r.shortcode),
      managedBy: toStringOrNull(r.managed_by),
      mobileNo: toStringOrNull(r.mobile_no),
      address: toStringOrNull(r.address),
      includeSuperadminContent: toBoolOrNull(r.include_superadmin_content),
      studentCount: toIntOrNull(r.student_count ?? r.students_count),
      teacherCount: toIntOrNull(r.teacher_count ?? r.teachers_count),
    });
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
    const name =
      toStringOrNull(r.name ?? r.group_name ?? r.title ?? owner) ?? `Content Group ${index + 1}`;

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
