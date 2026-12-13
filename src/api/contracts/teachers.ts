import { z } from 'zod';

const RecordSchema = z.record(z.string(), z.unknown());

export interface TeacherRecord {
  id: number;
  name: string;
  sctId: string | null;
  sctNumber: string | null;
  subjectId: number | null;
  subjectName: string | null;
  qualification: string | null;
  mobileNo: string | null;
  schoolId: number | null;
}

export interface SubjectOption {
  id: number;
  name: string;
}

export interface TeacherOnboardingData {
  teachers: TeacherRecord[];
  subjects: SubjectOption[];
  nextSctId: string | null;
  nextSctNumber: string | null;
  totalTeachers: number | null;
}

export interface OnboardTeacherPayload {
  school_id: number;
  name: string;
  mobile_no: string;
  subject_id: number;
  qualification: string;
  sct_id?: string;
  sct_number?: string;
  password?: string;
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

export function parseTeacherOnboardingResponse(raw: unknown): TeacherOnboardingData {
  const root = RecordSchema.safeParse(raw);
  const teacherArr = extractArray(raw, ['teachers', 'data', 'items', 'list']);
  const teachers: TeacherRecord[] = [];

  if (teacherArr) {
    teacherArr.forEach((entry, idx) => {
      const parsed = RecordSchema.safeParse(entry);
      if (!parsed.success) return;
      const r = parsed.data;
      const id = toIntOrNull(r.teacher_id ?? r.id) ?? idx + 1;
      teachers.push({
        id,
        name: toStringOrNull(r.name ?? r.teacher_name) ?? `Teacher #${id}`,
        sctId: toStringOrNull(r.sct_id),
        sctNumber: toStringOrNull(r.sct_number),
        subjectId: toIntOrNull(r.subject_id),
        subjectName: toStringOrNull(r.subject_name ?? r.subject),
        qualification: toStringOrNull(r.qualification),
        mobileNo: toStringOrNull(r.mobile_no ?? r.mobile),
        schoolId: toIntOrNull(r.school_id),
      });
    });
  }

  const subjects: SubjectOption[] = [];
  const subjectArr = root.success
    ? extractArray(root.data.subjects ?? root.data.subject_list, ['subjects'])
    : null;
  if (subjectArr) {
    subjectArr.forEach((entry, idx) => {
      const parsed = RecordSchema.safeParse(entry);
      if (!parsed.success) return;
      const r = parsed.data;
      const id = toIntOrNull(r.subject_id ?? r.id) ?? idx + 1;
      subjects.push({
        id,
        name: toStringOrNull(r.subject_name ?? r.name) ?? `Subject #${id}`,
      });
    });
  }

  let totalTeachers: number | null = teacherArr ? teachers.length : null;
  if (root.success) {
    const explicit = toIntOrNull(root.data.total ?? root.data.total_teachers);
    if (explicit !== null) {
      totalTeachers = explicit;
    } else if (root.data.next_page || root.data.has_more || root.data.pagination) {
      totalTeachers = null;
    }
  }

  return {
    teachers,
    subjects,
    nextSctId: root.success
      ? toStringOrNull(root.data.next_sct_id ?? root.data.suggested_sct_id ?? root.data.sct_id)
      : null,
    nextSctNumber: root.success
      ? toStringOrNull(root.data.next_sct_number ?? root.data.sct_number)
      : null,
    totalTeachers,
  };
}
