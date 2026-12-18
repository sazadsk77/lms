import { z } from 'zod';

const RecordSchema = z.record(z.string(), z.unknown());

export interface EnrollmentStudentItem {
  id: number;
  name: string;
  admId: string | null;
  admNumber: string | null;
  classId: number | null;
  className: string | null;
  sectionId: number | null;
  sectionName: string | null;
  schoolId: number | null;
}

export interface EnrollmentStudentsResult {
  students: EnrollmentStudentItem[];
  totalStudents: number | null;
  isIncomplete: boolean;
}

export interface EnrollmentRecord {
  id: number;
  studentId: number | null;
  studentName: string | null;
  admId: string | null;
  folderId: number | null;
  folderName: string | null;
  schoolId: number | null;
  owner: string | null;
  accessType: string | null;
  status: string | null;
  assignedAt: string | null;
}

export interface EnrollmentsListResult {
  enrollments: EnrollmentRecord[];
  totalEnrollments: number | null;
}

export interface FolderAccessItem {
  studentId: number;
  studentName: string;
  admId: string | null;
  className: string | null;
  sectionName: string | null;
  folderId: number | null;
  folderName: string | null;
  hasAccess: boolean | null;
  accessSource: 'explicit' | 'implicit' | 'unavailable';
}

export interface FolderAccessResult {
  items: FolderAccessItem[];
  totalItems: number | null;
}

function toIntOrNull(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim().length > 0) {
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function toStringOrNull(val: unknown): string | null {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

function extractArray(raw: unknown, keys: readonly string[]): unknown[] | null {
  if (Array.isArray(raw)) return raw;
  const obj = RecordSchema.safeParse(raw);
  if (!obj.success) return null;
  for (const key of keys) {
    if (Array.isArray(obj.data[key])) {
      return obj.data[key] as unknown[];
    }
  }
  const nested = RecordSchema.safeParse(obj.data.data);
  if (nested.success) {
    for (const key of keys) {
      if (Array.isArray(nested.data[key])) {
        return nested.data[key] as unknown[];
      }
    }
  }
  return null;
}

function computeTotal(
  raw: unknown,
  listLength: number,
  totalKeys: readonly string[],
): { total: number | null; isIncomplete: boolean } {
  const root = RecordSchema.safeParse(raw);
  const candidates = [root.success ? root.data : null];
  if (root.success) {
    const nested = RecordSchema.safeParse(root.data.data);
    if (nested.success) candidates.push(nested.data);
  }
  for (const candidate of candidates) {
    if (!candidate) continue;
    for (const k of totalKeys) {
      const explicit = toIntOrNull(candidate[k]);
      if (explicit !== null) {
        return {
          total: explicit,
          isIncomplete: Boolean(candidate.next_page || candidate.has_more || candidate.pagination),
        };
      }
    }
    if (candidate.next_page || candidate.has_more || candidate.pagination) {
      return { total: null, isIncomplete: true };
    }
  }
  return { total: listLength, isIncomplete: false };
}

export function parseListStudentsResponse(raw: unknown): EnrollmentStudentsResult {
  const arr = extractArray(raw, ['students', 'data', 'items', 'list']);
  if (!arr) return { students: [], totalStudents: null, isIncomplete: false };

  const students: EnrollmentStudentItem[] = [];
  const seen = new Set<number>();

  for (const entry of arr) {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) continue;
    const r = parsed.data;
    const id = toIntOrNull(r.student_id ?? r.stu_id ?? r.id);
    if (id === null || seen.has(id)) continue;
    seen.add(id);

    students.push({
      id,
      name: toStringOrNull(r.name ?? r.student_name) ?? `Student #${id}`,
      admId: toStringOrNull(r.adm_id),
      admNumber: toStringOrNull(r.adm_number),
      classId: toIntOrNull(r.class_id),
      className: toStringOrNull(r.class_name ?? r.class),
      sectionId: toIntOrNull(r.section_id),
      sectionName: toStringOrNull(r.section_name ?? r.section),
      schoolId: toIntOrNull(r.school_id ?? r.School_id),
    });
  }

  const { total, isIncomplete } = computeTotal(raw, students.length, ['total', 'total_students']);
  return { students, totalStudents: total, isIncomplete };
}

export function parseListEnrollmentsResponse(raw: unknown): EnrollmentsListResult {
  const arr = extractArray(raw, ['enrollments', 'access', 'data', 'items', 'list']);
  if (!arr) return { enrollments: [], totalEnrollments: null };

  const enrollments: EnrollmentRecord[] = [];
  arr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.enrollment_id ?? r.access_id ?? r.id) ?? idx + 1;

    enrollments.push({
      id,
      studentId: toIntOrNull(r.student_id ?? r.stu_id),
      studentName: toStringOrNull(r.student_name ?? r.name),
      admId: toStringOrNull(r.adm_id ?? r.adm_number),
      folderId: toIntOrNull(r.folder_id),
      folderName: toStringOrNull(r.folder_name),
      schoolId: toIntOrNull(r.school_id ?? r.School_id),
      owner: toStringOrNull(r.owner ?? r.created_by),
      accessType: toStringOrNull(r.access_type ?? r.type),
      status: toStringOrNull(r.status),
      assignedAt: toStringOrNull(r.assigned_at ?? r.created_at),
    });
  });

  const { total } = computeTotal(raw, enrollments.length, ['total', 'total_enrollments']);
  return { enrollments, totalEnrollments: total };
}

export function parseFolderAccessResponse(raw: unknown): FolderAccessResult {
  const arr = extractArray(raw, ['students', 'access', 'folder_access', 'data', 'items']);
  if (!arr) return { items: [], totalItems: null };

  const items: FolderAccessItem[] = [];
  arr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const studentId = toIntOrNull(r.student_id ?? r.stu_id ?? r.id) ?? idx + 1;

    let hasAccess: boolean | null = null;
    if (typeof r.has_access === 'boolean') hasAccess = r.has_access;
    else if (
      r.has_access === 1 ||
      r.has_access === '1' ||
      r.has_access === 'true' ||
      r.assigned === 1 ||
      r.assigned === '1' ||
      r.assigned === true ||
      r.assigned === 'true'
    ) {
      hasAccess = true;
    } else if (
      r.has_access === 0 ||
      r.has_access === '0' ||
      r.has_access === 'false' ||
      r.assigned === 0 ||
      r.assigned === '0' ||
      r.assigned === false ||
      r.assigned === 'false'
    ) {
      hasAccess = false;
    }

    const rawType = toStringOrNull(r.access_type ?? r.access_source)?.toLowerCase();
    const accessSource: FolderAccessItem['accessSource'] =
      rawType === 'explicit'
        ? 'explicit'
        : rawType === 'implicit' || rawType === 'class'
          ? 'implicit'
          : 'unavailable';

    items.push({
      studentId,
      studentName: toStringOrNull(r.student_name ?? r.name) ?? `Student #${studentId}`,
      admId: toStringOrNull(r.adm_id ?? r.adm_number),
      className: toStringOrNull(r.class_name ?? r.class),
      sectionName: toStringOrNull(r.section_name ?? r.section),
      folderId: toIntOrNull(r.folder_id),
      folderName: toStringOrNull(r.folder_name),
      hasAccess,
      accessSource,
    });
  });

  const { total } = computeTotal(raw, items.length, ['total']);
  return { items, totalItems: total };
}
