import { z } from 'zod';

const RecordSchema = z.record(z.string(), z.unknown());

export type AcademicMedium = 'english' | 'telugu';

export interface AcademicSectionSummary {
  id: number;
  name: string;
  classId: number | null;
  className: string | null;
  medium: string | null;
  teacherId: string | null;
  teacherName: string | null;
  studentStrength: number | null;
}

export interface AcademicClassSummary {
  id: number;
  className: string;
  medium: string | null;
  folderId?: number | null;
  sectionCount: number | null;
  studentStrength: number | null;
  sections: AcademicSectionSummary[];
}

export interface AcademicTeacherOption {
  sctId: string;
  name: string;
}

export interface AcademicClassesResult {
  classes: AcademicClassSummary[];
  totalClasses: number | null;
}

export interface AcademicSectionsResult {
  sections: AcademicSectionSummary[];
  classes: AcademicClassSummary[];
  teachers: AcademicTeacherOption[];
  totalSections: number | null;
}

export interface CreateClassPayload {
  school_id: number;
  class_name: string;
  create_sections?: 0 | 1;
  num_sections?: number;
  section_names?: string[];
  medium?: AcademicMedium;
}

export interface CreateSectionPayload {
  school_id: number;
  class_id: number;
  name: string;
  teacher_id?: string;
  medium?: AcademicMedium;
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

function parseSectionEntry(entry: unknown, idx: number): AcademicSectionSummary | null {
  const parsed = RecordSchema.safeParse(entry);
  if (!parsed.success) return null;
  const r = parsed.data;
  const id = toIntOrNull(r.section_id ?? r.id) ?? idx + 1;
  return {
    id,
    name: toStringOrNull(r.section_name ?? r.name) ?? `Section #${id}`,
    classId: toIntOrNull(r.class_id),
    className: toStringOrNull(r.class_name ?? r.class),
    medium: toStringOrNull(r.medium),
    teacherId: toStringOrNull(r.teacher_id ?? r.sct_id),
    teacherName: toStringOrNull(r.teacher_name ?? r.class_teacher),
    studentStrength: toIntOrNull(r.student_strength ?? r.student_count ?? r.strength),
  };
}

export function parseAcademicClassesResponse(raw: unknown): AcademicClassesResult {
  const arr = extractArray(raw, ['classes', 'data', 'items', 'list']);
  if (!arr) return { classes: [], totalClasses: null };

  const classes: AcademicClassSummary[] = [];
  arr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.class_id ?? r.id) ?? idx + 1;

    const nestedSections: AcademicSectionSummary[] = [];
    if (Array.isArray(r.sections)) {
      r.sections.forEach((secEntry, sIdx) => {
        const sec = parseSectionEntry(secEntry, sIdx);
        if (sec) nestedSections.push(sec);
      });
    }

    const sectionCount =
      toIntOrNull(r.section_count ?? r.sections_count) ??
      (Array.isArray(r.sections) ? nestedSections.length : null);

    classes.push({
      id,
      className: toStringOrNull(r.class_name ?? r.name) ?? `Class #${id}`,
      medium: toStringOrNull(r.medium),
      folderId: toIntOrNull(r.folder_id),
      sectionCount,
      studentStrength: toIntOrNull(r.student_strength ?? r.student_count ?? r.strength),
      sections: nestedSections,
    });
  });

  return {
    classes,
    totalClasses: computeTotal(raw, classes.length, ['total', 'total_classes']),
  };
}

export function parseAcademicSectionsResponse(raw: unknown): AcademicSectionsResult {
  const root = RecordSchema.safeParse(raw);
  const secArr = extractArray(raw, ['sections', 'data', 'items', 'list']);
  const sections: AcademicSectionSummary[] = [];
  if (secArr) {
    secArr.forEach((entry, idx) => {
      const parsed = parseSectionEntry(entry, idx);
      if (parsed) sections.push(parsed);
    });
  }

  const classes = root.success ? parseAcademicClassesResponse(root.data.classes).classes : [];

  const teachers: AcademicTeacherOption[] = [];
  const teacherArr = root.success ? extractArray(root.data.teachers, ['teachers']) : null;
  if (teacherArr) {
    teacherArr.forEach((entry, idx) => {
      const parsed = RecordSchema.safeParse(entry);
      if (!parsed.success) return;
      const r = parsed.data;
      const sctId = toStringOrNull(r.sct_id ?? r.teacher_id);
      if (!sctId) return;
      teachers.push({
        sctId,
        name: toStringOrNull(r.name ?? r.teacher_name) ?? `Teacher #${idx + 1}`,
      });
    });
  }

  return {
    sections,
    classes,
    teachers,
    totalSections: secArr ? computeTotal(raw, sections.length, ['total', 'total_sections']) : null,
  };
}
