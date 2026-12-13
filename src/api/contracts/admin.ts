import { z } from 'zod';

const RecordSchema = z.record(z.string(), z.unknown());

export interface AdminStudentPreview {
  id: number;
  name: string;
  admId: string | null;
  className: string | null;
  sectionName: string | null;
}

export interface AdminStudentsResult {
  students: AdminStudentPreview[];
  totalStudents: number | null;
}

export interface AdminTeacherPreview {
  id: number;
  name: string;
  sctId: string | null;
  subjectName: string | null;
  qualification: string | null;
}

export interface AdminTeachersResult {
  teachers: AdminTeacherPreview[];
  totalTeachers: number | null;
}

export interface AdminClassPreview {
  id: number;
  className: string;
  medium: string | null;
  sectionCount: number | null;
}

export interface AdminClassesResult {
  classes: AdminClassPreview[];
  totalClasses: number | null;
}

export interface AdminSectionPreview {
  id: number;
  name: string;
  className: string | null;
  teacherName: string | null;
  studentStrength: number | null;
}

export interface AdminSectionsResult {
  sections: AdminSectionPreview[];
  totalSections: number | null;
}

export interface AdminDeleteRequestPreview {
  id: number;
  folderName: string;
  teacherName: string | null;
  reason: string | null;
  status: string | null;
}

export interface AdminDeleteRequestsResult {
  requests: AdminDeleteRequestPreview[];
  pendingCount: number | null;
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
  return null;
}

function computeTotal(
  raw: unknown,
  listLength: number,
  totalKeys: readonly string[],
): number | null {
  const root = RecordSchema.safeParse(raw);
  if (root.success) {
    for (const k of totalKeys) {
      const explicit = toIntOrNull(root.data[k]);
      if (explicit !== null) return explicit;
    }
    if (root.data.next_page || root.data.has_more || root.data.pagination) {
      return null;
    }
  }
  return listLength;
}

export function parseAdminStudentsResponse(raw: unknown): AdminStudentsResult {
  const arr = extractArray(raw, ['students', 'data', 'items', 'list']);
  if (!arr) return { students: [], totalStudents: null };

  const students: AdminStudentPreview[] = [];
  arr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.student_id ?? r.stu_id ?? r.id) ?? idx + 1;
    students.push({
      id,
      name: toStringOrNull(r.name ?? r.student_name) ?? `Student #${id}`,
      admId: toStringOrNull(r.adm_id ?? r.adm_number),
      className: toStringOrNull(r.class_name ?? r.class),
      sectionName: toStringOrNull(r.section_name ?? r.section),
    });
  });

  return {
    students,
    totalStudents: computeTotal(raw, students.length, ['total', 'total_students']),
  };
}

export function parseAdminTeachersResponse(raw: unknown): AdminTeachersResult {
  const arr = extractArray(raw, ['teachers', 'data', 'items', 'list']);
  if (!arr) return { teachers: [], totalTeachers: null };

  const teachers: AdminTeacherPreview[] = [];
  arr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.teacher_id ?? r.id) ?? idx + 1;
    teachers.push({
      id,
      name: toStringOrNull(r.name ?? r.teacher_name) ?? `Teacher #${id}`,
      sctId: toStringOrNull(r.sct_id ?? r.sct_number),
      subjectName: toStringOrNull(r.subject_name ?? r.subject),
      qualification: toStringOrNull(r.qualification),
    });
  });

  return {
    teachers,
    totalTeachers: computeTotal(raw, teachers.length, ['total', 'total_teachers']),
  };
}

export function parseAdminClassesResponse(raw: unknown): AdminClassesResult {
  const arr = extractArray(raw, ['classes', 'data', 'items', 'list']);
  if (!arr) return { classes: [], totalClasses: null };

  const classes: AdminClassPreview[] = [];
  arr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.class_id ?? r.id) ?? idx + 1;
    const nestedSections = Array.isArray(r.sections) ? r.sections.length : null;
    classes.push({
      id,
      className: toStringOrNull(r.class_name ?? r.name) ?? `Class #${id}`,
      medium: toStringOrNull(r.medium),
      sectionCount: toIntOrNull(r.section_count ?? r.sections_count) ?? nestedSections,
    });
  });

  return {
    classes,
    totalClasses: computeTotal(raw, classes.length, ['total', 'total_classes']),
  };
}

export function parseAdminSectionsResponse(raw: unknown): AdminSectionsResult {
  const arr = extractArray(raw, ['sections', 'data', 'items', 'list']);
  if (!arr) return { sections: [], totalSections: null };

  const sections: AdminSectionPreview[] = [];
  arr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.section_id ?? r.id) ?? idx + 1;
    sections.push({
      id,
      name: toStringOrNull(r.section_name ?? r.name) ?? `Section #${id}`,
      className: toStringOrNull(r.class_name ?? r.class),
      teacherName: toStringOrNull(r.teacher_name ?? r.class_teacher),
      studentStrength: toIntOrNull(r.student_strength ?? r.student_count ?? r.strength),
    });
  });

  return {
    sections,
    totalSections: computeTotal(raw, sections.length, ['total', 'total_sections']),
  };
}

export function parseAdminDeleteRequestsResponse(raw: unknown): AdminDeleteRequestsResult {
  const arr = extractArray(raw, ['requests', 'delete_requests', 'data', 'items']);
  if (!arr) return { requests: [], pendingCount: null };

  const requests: AdminDeleteRequestPreview[] = [];
  arr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.request_id ?? r.id) ?? idx + 1;
    requests.push({
      id,
      folderName: toStringOrNull(r.folder_name ?? r.name) ?? `Folder #${id}`,
      teacherName: toStringOrNull(r.teacher_name),
      reason: toStringOrNull(r.reason),
      status: toStringOrNull(r.status),
    });
  });

  const pendingOnly = requests.filter((req) =>
    req.status ? req.status.toLowerCase() === 'pending' : true,
  );
  const pendingCount = computeTotal(raw, pendingOnly.length, ['pending_count', 'total']);

  return { requests, pendingCount };
}
