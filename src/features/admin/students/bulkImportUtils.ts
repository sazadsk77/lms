import type {
  ClassOption,
  ParentOption,
  SectionOption,
  StudentRecord,
} from '@/api/contracts/students';

export type BulkImportMode = 'assign' | 'register';

export const MAX_BULK_ROWS = 500;
export const MAX_BULK_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

export interface BulkImportRawRow {
  rowNumber: number;
  cells: Record<string, string>;
}

export interface BulkImportValidatedRow {
  rowNumber: number;
  mode: BulkImportMode;
  admId: string;
  admNumber: string;
  studentName: string;
  currentClassName: string | null;
  currentSectionName: string | null;
  targetClassName: string;
  targetSectionName: string;
  resolvedStudentId: number | null;
  resolvedClassId: number | null;
  resolvedSectionId: number | null;
  password: string;
  existingParentId: number | null;
  parentName: string;
  parentMobile: string;
  parentAddress: string;
  parentPassword: string;
  status: 'valid' | 'invalid' | 'duplicate' | 'no_change';
  error: string | null;
  excluded: boolean;
}

export interface BulkImportSummary {
  total: number;
  valid: number;
  invalid: number;
  duplicate: number;
  noChange: number;
}

export const ASSIGN_TEMPLATE_HEADERS = ['Admission ID', 'Class', 'Section'] as const;

export const REGISTER_TEMPLATE_HEADERS = [
  'Student Name',
  'Class',
  'Section',
  'Admission ID',
  'Admission Number',
  'Password',
  'Existing Parent ID',
  'Parent Name',
  'Parent Mobile',
  'Parent Address',
  'Parent Password',
] as const;

export function normalizeHeaderKey(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ');
}

export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(raw);
  const safe = needsFormulaGuard ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildSafeCsv(
  headers: readonly string[],
  rows: readonly (readonly (string | number | null | undefined)[])[],
): string {
  const lines = [headers.map((h) => sanitizeCsvCell(h)).join(',')];
  for (const row of rows) {
    lines.push(row.map((cell) => sanitizeCsvCell(cell)).join(','));
  }
  return lines.join('\r\n');
}

export function parseCsvText(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (cleaned[i + 1] === '\n') i += 1;
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

export function validateUploadFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  if (/\.(xlsm|xlsb|exe|bat|cmd|ps1|sh|js|vbs)$/i.test(lower)) {
    return 'Macro-enabled or executable files are rejected for security.';
  }
  if (!lower.endsWith('.csv') && !lower.endsWith('.xlsx')) {
    return 'Unsupported file format. Please upload a .csv or .xlsx file.';
  }
  if (file.size === 0) {
    return 'The selected file is empty.';
  }
  if (file.size > MAX_BULK_FILE_BYTES) {
    return 'File exceeds the 2 MB size limit.';
  }
  return null;
}

export function resolveClassAndSection(
  classNameInput: string,
  sectionNameInput: string,
  classes: readonly ClassOption[],
  sections: readonly SectionOption[],
): { classId: number | null; sectionId: number | null; error: string | null } {
  const cTarget = classNameInput.trim().toLowerCase();
  const sTarget = sectionNameInput.trim().toLowerCase();
  if (!cTarget) {
    return { classId: null, sectionId: null, error: 'Class is required.' };
  }
  if (!sTarget) {
    return { classId: null, sectionId: null, error: 'Section is required.' };
  }

  const matchedClasses = classes.filter((c) => c.name.trim().toLowerCase() === cTarget);
  if (matchedClasses.length === 0) {
    return { classId: null, sectionId: null, error: `Unknown class "${classNameInput}".` };
  }
  if (matchedClasses.length > 1) {
    return { classId: null, sectionId: null, error: `Ambiguous class name "${classNameInput}".` };
  }
  const targetClass = matchedClasses[0]!;

  const classSections = sections.filter(
    (s) =>
      s.name.trim().toLowerCase() === sTarget &&
      (s.classId === null || s.classId === targetClass.id),
  );
  if (classSections.length === 0) {
    return {
      classId: targetClass.id,
      sectionId: null,
      error: `Section "${sectionNameInput}" does not exist for "${targetClass.name}".`,
    };
  }
  if (classSections.length > 1) {
    return {
      classId: targetClass.id,
      sectionId: null,
      error: `Ambiguous section "${sectionNameInput}" for "${targetClass.name}".`,
    };
  }

  return { classId: targetClass.id, sectionId: classSections[0]!.id, error: null };
}

function readCell(cells: Record<string, string>, aliases: readonly string[]): string {
  for (const key of Object.keys(cells)) {
    const norm = normalizeHeaderKey(key);
    if (aliases.includes(norm)) {
      return (cells[key] ?? '').trim();
    }
  }
  return '';
}

export function isValidMobileNumber(mobile: string): boolean {
  const trimmed = mobile.trim();
  if (!/^\+?[\d\s\-()]{7,20}$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function validateImportPassword(password: string, label: string): string | null {
  const trimmed = password.trim();
  if (!trimmed) {
    return `${label} is required (shared default passwords are not permitted).`;
  }
  if (trimmed.toLowerCase() === 'lms@123') {
    return `${label} cannot use the shared default password 'Lms@123'.`;
  }
  if (trimmed.length < 6) {
    return `${label} must be at least 6 characters.`;
  }
  return null;
}

export function deriveSampleAdmissionId(params: {
  mode: BulkImportMode;
  nextAdmId?: string | null;
  existingStudents?: readonly StudentRecord[];
}): string {
  const { mode, nextAdmId, existingStudents } = params;
  if (mode === 'assign') {
    const firstExisting = existingStudents?.find(
      (s) => s.admId && s.admId.trim().length > 0,
    )?.admId;
    if (firstExisting) return firstExisting.trim();
  }
  if (nextAdmId && nextAdmId.trim().length > 0) {
    return nextAdmId.trim();
  }
  const existingAdm = existingStudents?.find(
    (s) => s.admId && /^[A-Za-z]{1,5}\d+$/.test(s.admId.trim()),
  )?.admId;
  if (existingAdm) {
    const prefixMatch = existingAdm.trim().match(/^([A-Za-z]{1,5})\d+$/);
    if (prefixMatch?.[1]) {
      return `${prefixMatch[1]}0042`;
    }
  }
  return mode === 'assign' ? '<SHORTCODE>0042' : '';
}

export function validateBulkRows(params: {
  mode: BulkImportMode;
  rawRows: readonly BulkImportRawRow[];
  existingStudents: readonly StudentRecord[];
  classes: readonly ClassOption[];
  sections: readonly SectionOption[];
  authorizedParents?: readonly ParentOption[];
}): BulkImportValidatedRow[] {
  const { mode, rawRows, existingStudents, classes, sections, authorizedParents } = params;

  const existingByAdm = new Map<string, StudentRecord[]>();
  for (const st of existingStudents) {
    const adm = (st.admId ?? st.admNumber ?? '').trim().toLowerCase();
    if (adm) {
      const list = existingByAdm.get(adm);
      if (list) list.push(st);
      else existingByAdm.set(adm, [st]);
    }
  }

  const authorizedParentIds = authorizedParents
    ? new Set(authorizedParents.map((p) => p.id))
    : null;

  const seenAdmInFile = new Map<string, number>();

  return rawRows.map((raw) => {
    const admId = readCell(raw.cells, ['admission id', 'adm id', 'admid']);
    const admNumber = readCell(raw.cells, ['admission number', 'adm number', 'adm no']);
    const studentName = readCell(raw.cells, ['student name', 'name', 'full name']);
    const targetClassName = readCell(raw.cells, ['class', 'target class', 'class name']);
    const targetSectionName = readCell(raw.cells, ['section', 'target section', 'section name']);
    const password = readCell(raw.cells, ['password']);
    const existingParentIdRaw = readCell(raw.cells, ['existing parent id', 'parent id']);
    const parentName = readCell(raw.cells, ['parent name']);
    const parentMobile = readCell(raw.cells, ['parent mobile', 'mobile', 'parent mobile no']);
    const parentAddress = readCell(raw.cells, ['parent address', 'address']);
    const parentPassword = readCell(raw.cells, ['parent password']);

    const admKey = admId.toLowerCase();
    const isDuplicateInFile = admKey.length > 0 && seenAdmInFile.has(admKey);
    if (admKey.length > 0 && !seenAdmInFile.has(admKey)) {
      seenAdmInFile.set(admKey, raw.rowNumber);
    }

    const classRes = resolveClassAndSection(targetClassName, targetSectionName, classes, sections);

    if (mode === 'assign') {
      if (!admId) {
        return {
          rowNumber: raw.rowNumber,
          mode,
          admId,
          admNumber,
          studentName,
          currentClassName: null,
          currentSectionName: null,
          targetClassName,
          targetSectionName,
          resolvedStudentId: null,
          resolvedClassId: classRes.classId,
          resolvedSectionId: classRes.sectionId,
          password: '',
          existingParentId: null,
          parentName: '',
          parentMobile: '',
          parentAddress: '',
          parentPassword: '',
          status: 'invalid',
          error: 'Admission ID is required.',
          excluded: false,
        };
      }

      if (isDuplicateInFile) {
        return {
          rowNumber: raw.rowNumber,
          mode,
          admId,
          admNumber,
          studentName,
          currentClassName: null,
          currentSectionName: null,
          targetClassName,
          targetSectionName,
          resolvedStudentId: null,
          resolvedClassId: classRes.classId,
          resolvedSectionId: classRes.sectionId,
          password: '',
          existingParentId: null,
          parentName: '',
          parentMobile: '',
          parentAddress: '',
          parentPassword: '',
          status: 'duplicate',
          error: `Duplicate Admission ID "${admId}" in spreadsheet (first seen at row ${seenAdmInFile.get(admKey)}).`,
          excluded: false,
        };
      }

      const matches = existingByAdm.get(admKey) ?? [];
      if (matches.length === 0) {
        return {
          rowNumber: raw.rowNumber,
          mode,
          admId,
          admNumber,
          studentName,
          currentClassName: null,
          currentSectionName: null,
          targetClassName,
          targetSectionName,
          resolvedStudentId: null,
          resolvedClassId: classRes.classId,
          resolvedSectionId: classRes.sectionId,
          password: '',
          existingParentId: null,
          parentName: '',
          parentMobile: '',
          parentAddress: '',
          parentPassword: '',
          status: 'invalid',
          error: `Student "${admId}" was not found in your school.`,
          excluded: false,
        };
      }
      if (matches.length > 1) {
        return {
          rowNumber: raw.rowNumber,
          mode,
          admId,
          admNumber,
          studentName,
          currentClassName: null,
          currentSectionName: null,
          targetClassName,
          targetSectionName,
          resolvedStudentId: null,
          resolvedClassId: classRes.classId,
          resolvedSectionId: classRes.sectionId,
          password: '',
          existingParentId: null,
          parentName: '',
          parentMobile: '',
          parentAddress: '',
          parentPassword: '',
          status: 'invalid',
          error: `Ambiguous Admission ID "${admId}": multiple students matched.`,
          excluded: false,
        };
      }
      const match = matches[0]!;

      if (classRes.error || classRes.classId === null || classRes.sectionId === null) {
        return {
          rowNumber: raw.rowNumber,
          mode,
          admId,
          admNumber,
          studentName: match.name,
          currentClassName: match.className,
          currentSectionName: match.sectionName,
          targetClassName,
          targetSectionName,
          resolvedStudentId: match.id,
          resolvedClassId: classRes.classId,
          resolvedSectionId: classRes.sectionId,
          password: '',
          existingParentId: null,
          parentName: '',
          parentMobile: '',
          parentAddress: '',
          parentPassword: '',
          status: 'invalid',
          error: classRes.error ?? 'Invalid class or section.',
          excluded: false,
        };
      }

      const isNoOp = match.classId === classRes.classId && match.sectionId === classRes.sectionId;
      return {
        rowNumber: raw.rowNumber,
        mode,
        admId,
        admNumber,
        studentName: match.name,
        currentClassName: match.className,
        currentSectionName: match.sectionName,
        targetClassName,
        targetSectionName,
        resolvedStudentId: match.id,
        resolvedClassId: classRes.classId,
        resolvedSectionId: classRes.sectionId,
        password: '',
        existingParentId: null,
        parentName: '',
        parentMobile: '',
        parentAddress: '',
        parentPassword: '',
        status: isNoOp ? 'no_change' : 'valid',
        error: isNoOp ? 'Student is already assigned to this class and section.' : null,
        excluded: false,
      };
    }

    // MODE B: Register New Students
    let existingParentId: number | null = null;
    let parentError: string | null = null;
    const hasExistingParent = existingParentIdRaw.length > 0;
    const hasNewParentFields = Boolean(
      parentName || parentMobile || parentAddress || parentPassword,
    );

    if (hasExistingParent && hasNewParentFields) {
      parentError =
        'Conflicting parent inputs: provide either Existing Parent ID or new parent details, not both.';
    } else if (hasExistingParent) {
      if (!/^\d+$/.test(existingParentIdRaw) || Number(existingParentIdRaw) <= 0) {
        parentError = 'Existing Parent ID must be a positive integer.';
      } else {
        existingParentId = Number(existingParentIdRaw);
        if (authorizedParentIds && !authorizedParentIds.has(existingParentId)) {
          parentError = `Existing Parent ID ${existingParentId} does not belong to an authorized parent in your school.`;
        }
      }
    } else if (hasNewParentFields) {
      if (!parentName) {
        parentError = 'Parent Name is required when registering a new parent.';
      } else if (!parentMobile || !isValidMobileNumber(parentMobile)) {
        parentError =
          'Valid Parent Mobile (7–15 digits) is required when registering a new parent.';
      } else {
        parentError = validateImportPassword(parentPassword, 'Parent Password');
      }
    }

    const studentPasswordError = validateImportPassword(password, 'Student Password');

    let status: BulkImportValidatedRow['status'] = 'valid';
    let error: string | null = null;

    if (!studentName) {
      status = 'invalid';
      error = 'Student Name is required.';
    } else if (isDuplicateInFile) {
      status = 'duplicate';
      error = `Duplicate Admission ID "${admId}" in spreadsheet.`;
    } else if (admKey && existingByAdm.has(admKey)) {
      status = 'duplicate';
      error = `Admission ID "${admId}" already exists in your school.`;
    } else if (classRes.error || classRes.classId === null || classRes.sectionId === null) {
      status = 'invalid';
      error = classRes.error ?? 'Invalid class or section.';
    } else if (studentPasswordError) {
      status = 'invalid';
      error = studentPasswordError;
    } else if (parentError) {
      status = 'invalid';
      error = parentError;
    }

    return {
      rowNumber: raw.rowNumber,
      mode,
      admId,
      admNumber,
      studentName,
      currentClassName: null,
      currentSectionName: null,
      targetClassName,
      targetSectionName,
      resolvedStudentId: null,
      resolvedClassId: classRes.classId,
      resolvedSectionId: classRes.sectionId,
      password,
      existingParentId,
      parentName,
      parentMobile,
      parentAddress,
      parentPassword,
      status,
      error,
      excluded: false,
    };
  });
}

export function summarizeBulkRows(rows: readonly BulkImportValidatedRow[]): BulkImportSummary {
  let valid = 0;
  let invalid = 0;
  let duplicate = 0;
  let noChange = 0;
  for (const r of rows) {
    if (r.excluded) continue;
    if (r.status === 'valid') valid += 1;
    else if (r.status === 'invalid') invalid += 1;
    else if (r.status === 'duplicate') duplicate += 1;
    else if (r.status === 'no_change') noChange += 1;
  }
  return {
    total: rows.filter((r) => !r.excluded).length,
    valid,
    invalid,
    duplicate,
    noChange,
  };
}
