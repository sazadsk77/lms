import { z } from 'zod';

const RecordSchema = z.record(z.string(), z.unknown());

export interface StudentRecord {
  id: number;
  name: string;
  admId: string | null;
  admNumber: string | null;
  classId: number | null;
  className: string | null;
  sectionId: number | null;
  sectionName: string | null;
  parentId: number | null;
  parentName: string | null;
  parentMobile: string | null;
  schoolId: number | null;
}

export interface ClassOption {
  id: number;
  name: string;
  medium: string | null;
}

export interface SectionOption {
  id: number;
  name: string;
  classId: number | null;
  className: string | null;
}

export interface ParentOption {
  id: number;
  name: string;
  mobile: string | null;
}

export interface StudentManageResult {
  students: StudentRecord[];
  classes: ClassOption[];
  sections: SectionOption[];
  totalStudents: number | null;
}

export interface StudentOnboardingMetadata {
  classes: ClassOption[];
  sections: SectionOption[];
  parents: ParentOption[];
  nextAdmId: string | null;
  nextAdmNumber: string | null;
}

export interface OnboardStudentPayload {
  school_id: number;
  name: string;
  class_id: number;
  section_id: number;
  adm_id?: string;
  adm_number?: string;
  password?: string;
  existing_parent_id?: number;
  parent_name?: string;
  parent_mobile?: string;
  parent_address?: string;
  parent_password?: string;
}

export interface ReassignStudentPayload {
  student_id: number;
  school_id?: number;
  class_id?: number;
  section_id?: number;
  name?: string;
  adm_id?: string;
  parent_id?: number;
  password?: string;
  keep_old_class_folder?: boolean;
}

export interface PromoteStudentsPayload {
  school_id?: number;
  student_id?: number;
  student_ids?: number[];
  from_class_id?: number;
  from_section_id?: number;
  to_class_id: number;
  to_section_id: number;
  remove_old_class_folder?: boolean;
}

export interface PromoteStudentsResult {
  promotedCount: number | null;
  skippedCount: number | null;
  message: string | null;
}

export interface ParentApiQuery {
  action: string;
  mobile_no?: string;
  parent_id?: number;
  school_id?: number;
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

function parseClasses(rawArr: unknown[] | null): ClassOption[] {
  if (!rawArr) return [];
  const items: ClassOption[] = [];
  rawArr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.class_id ?? r.id) ?? idx + 1;
    items.push({
      id,
      name: toStringOrNull(r.class_name ?? r.name) ?? `Class #${id}`,
      medium: toStringOrNull(r.medium),
    });
  });
  return items;
}

function parseSections(rawArr: unknown[] | null): SectionOption[] {
  if (!rawArr) return [];
  const items: SectionOption[] = [];
  rawArr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.section_id ?? r.id) ?? idx + 1;
    items.push({
      id,
      name: toStringOrNull(r.section_name ?? r.name) ?? `Section #${id}`,
      classId: toIntOrNull(r.class_id),
      className: toStringOrNull(r.class_name ?? r.class),
    });
  });
  return items;
}

function parseParents(rawArr: unknown[] | null): ParentOption[] {
  if (!rawArr) return [];
  const items: ParentOption[] = [];
  rawArr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.parent_id ?? r.id);
    if (id === null) return;
    items.push({
      id: id ?? idx + 1,
      name: toStringOrNull(r.parent_name ?? r.name) ?? `Parent #${id}`,
      mobile: toStringOrNull(r.parent_mobile ?? r.mobile_no ?? r.mobile),
    });
  });
  return items;
}

export function parseStudentManageResponse(raw: unknown): StudentManageResult {
  const root = RecordSchema.safeParse(raw);
  const studentArr = extractArray(raw, ['students', 'data', 'items', 'list']);
  const students: StudentRecord[] = [];

  if (studentArr) {
    studentArr.forEach((entry, idx) => {
      const parsed = RecordSchema.safeParse(entry);
      if (!parsed.success) return;
      const r = parsed.data;
      const id = toIntOrNull(r.student_id ?? r.stu_id ?? r.id) ?? idx + 1;
      students.push({
        id,
        name: toStringOrNull(r.name ?? r.student_name) ?? `Student #${id}`,
        admId: toStringOrNull(r.adm_id),
        admNumber: toStringOrNull(r.adm_number),
        classId: toIntOrNull(r.class_id),
        className: toStringOrNull(r.class_name ?? r.class),
        sectionId: toIntOrNull(r.section_id),
        sectionName: toStringOrNull(r.section_name ?? r.section),
        parentId: toIntOrNull(r.parent_id),
        parentName: toStringOrNull(r.parent_name),
        parentMobile: toStringOrNull(r.parent_mobile ?? r.mobile_no),
        schoolId: toIntOrNull(r.school_id),
      });
    });
  }

  let totalStudents: number | null = studentArr ? students.length : null;
  if (root.success) {
    const explicit = toIntOrNull(root.data.total ?? root.data.total_students);
    if (explicit !== null) {
      totalStudents = explicit;
    } else if (root.data.next_page || root.data.has_more || root.data.pagination) {
      totalStudents = null;
    }
  }

  const classes = root.success ? parseClasses(extractArray(root.data.classes, ['classes'])) : [];
  const sections = root.success
    ? parseSections(extractArray(root.data.sections, ['sections']))
    : [];

  return {
    students,
    classes,
    sections,
    totalStudents,
  };
}

export function parseStudentOnboardingMetadata(raw: unknown): StudentOnboardingMetadata {
  const root = RecordSchema.safeParse(raw);
  if (!root.success) {
    return {
      classes: [],
      sections: [],
      parents: [],
      nextAdmId: null,
      nextAdmNumber: null,
    };
  }
  const d = root.data;
  const classes = parseClasses(extractArray(d.classes ?? d.class_list, ['classes']));
  const sections = parseSections(extractArray(d.sections ?? d.section_list, ['sections']));
  const parents = parseParents(extractArray(d.parents ?? d.existing_parents, ['parents']));

  return {
    classes,
    sections,
    parents,
    nextAdmId: toStringOrNull(d.next_adm_id ?? d.suggested_adm_id ?? d.adm_id),
    nextAdmNumber: toStringOrNull(d.next_adm_number ?? d.adm_number),
  };
}

export function parsePromoteStudentsResponse(raw: unknown): PromoteStudentsResult {
  const root = RecordSchema.safeParse(raw);
  if (!root.success) {
    return { promotedCount: null, skippedCount: null, message: null };
  }
  const d = root.data;
  return {
    promotedCount: toIntOrNull(d.promoted_count ?? d.promoted),
    skippedCount: toIntOrNull(d.skipped_count ?? d.skipped),
    message: toStringOrNull(d.message),
  };
}
