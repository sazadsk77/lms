import { z } from 'zod';

const RecordSchema = z.record(z.string(), z.unknown());

export const TIMETABLE_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export type TimetableDay = (typeof TIMETABLE_DAYS)[number];

export const TimetableDaySchema = z.enum(TIMETABLE_DAYS);

export function getTodayTimetableDay(): TimetableDay {
  const jsDay = new Date().getDay(); // 0 = Sunday, 1 = Monday ... 6 = Saturday
  if (jsDay >= 1 && jsDay <= 6) {
    return TIMETABLE_DAYS[jsDay - 1] ?? 'Monday';
  }
  return 'Monday';
}

export interface TimetablePeriodMeta {
  periodNo: number;
  label: string;
  startTime: string | null;
  endTime: string | null;
  isBreak: boolean;
}

export interface TimetableConfig {
  schoolId: number | null;
  numPeriods: number | null;
  sameForAllDays: boolean | null;
  days: TimetableDay[];
  periods: TimetablePeriodMeta[];
  isConfigured: boolean;
}

export interface TimetableSubjectOption {
  id: number;
  name: string;
}

export interface TimetableTeacherOption {
  id: number;
  name: string;
  subjectId: number | null;
  subjectName: string | null;
  sctId: string | null;
}

export interface TimetableClassOption {
  id: number;
  className: string;
}

export interface TimetableSectionOption {
  id: number;
  name: string;
  classId: number | null;
}

export interface TimetableSlotEntry {
  id: number;
  schoolId: number | null;
  classId: number | null;
  sectionId: number | null;
  dayOfWeek: TimetableDay;
  periodNo: number;
  subjectId: number | null;
  subjectName: string;
  teacherId: number | null;
  teacherName: string | null;
  sameForAllDays: boolean;
  startTime: string | null;
  endTime: string | null;
}

export type TimetableCellStatus = 'empty' | 'assigned' | 'conflict' | 'invalid';

export interface TimetableCellState {
  day: TimetableDay;
  periodNo: number;
  status: TimetableCellStatus;
  entry: TimetableSlotEntry | null;
  conflictingEntries: TimetableSlotEntry[];
  issueMessage: string | null;
}

export interface TimetableDataResult {
  schoolId: number | null;
  classId: number | null;
  sectionId: number | null;
  config: TimetableConfig;
  subjects: TimetableSubjectOption[];
  teachers: TimetableTeacherOption[];
  classes: TimetableClassOption[];
  sections: TimetableSectionOption[];
  entries: TimetableSlotEntry[];
  cellsByKey: Record<string, TimetableCellState>;
  validationIssues: string[];
}

export interface AvailableTeachersResult {
  availableTeachers: TimetableTeacherOption[];
  bookedCount: number | null;
  message: string | null;
}

export interface TimetableMutationResult {
  success: boolean;
  message: string;
  id: number | null;
}

export interface GetTimetableParams {
  school_id?: number;
  class_id?: number;
  section_id?: number;
  teacher_id?: number;
  num_periods?: number;
}

export interface AvailableTeachersParams {
  school_id: number;
  period_no: number;
  subject_id: number;
  same_for_all_days?: 0 | 1;
  day_of_week?: TimetableDay;
}

export interface AssignTimetableSlotPayload {
  school_id: number;
  num_periods?: number;
  same_for_all_days?: boolean;
  day_of_week?: TimetableDay;
  period_no: number;
  subject_id: number;
  class_id: number;
  section_id: number;
  teacher_id: number;
}

export interface DeleteTimetableSlotParams {
  id: number;
  school_id?: number;
  all_days?: 0 | 1;
}

export interface SaveTimetableConfigPayload {
  school_id: number;
  num_periods: number;
  same_for_all_days?: boolean;
}

export interface TimetableParseContext {
  expectedSchoolId?: number | null;
  expectedClassId?: number | null;
  expectedSectionId?: number | null;
}

export function getTimetableCellKey(day: TimetableDay, periodNo: number): string {
  return `${day}::${periodNo}`;
}

function toPositiveIntOrNull(val: unknown): number | null {
  if (typeof val === 'number' && Number.isInteger(val) && val > 0) return val;
  if (typeof val === 'string' && val.trim().length > 0) {
    const n = Number(val);
    return Number.isInteger(n) && n > 0 ? n : null;
  }
  return null;
}

function toNonNegativeIntOrNull(val: unknown): number | null {
  if (typeof val === 'number' && Number.isInteger(val) && val >= 0) return val;
  if (typeof val === 'string' && val.trim().length > 0) {
    const n = Number(val);
    return Number.isInteger(n) && n >= 0 ? n : null;
  }
  return null;
}

function toStringOrNull(val: unknown): string | null {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

function toBooleanOrNull(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  if (val === 1 || val === '1' || val === 'true') return true;
  if (val === 0 || val === '0' || val === 'false') return false;
  return null;
}

function assertBusinessSuccess(root: Record<string, unknown>, fallbackError: string): void {
  const flag =
    typeof root.success === 'boolean'
      ? root.success
      : typeof root.Success === 'boolean'
        ? root.Success
        : null;
  if (flag === false) {
    throw new Error(toStringOrNull(root.message) ?? fallbackError);
  }
}

function parseDaysList(rawDays: unknown, issues: string[]): TimetableDay[] | null {
  if (!Array.isArray(rawDays)) return null;
  const parsedDays: TimetableDay[] = [];
  for (const item of rawDays) {
    const dayStr = toStringOrNull(item);
    const matched = dayStr ? TimetableDaySchema.safeParse(dayStr) : null;
    if (!matched || !matched.success) {
      issues.push(`Invalid working day reference ignored: ${String(item)}`);
      continue;
    }
    if (!parsedDays.includes(matched.data)) {
      parsedDays.push(matched.data);
    }
  }
  return parsedDays.length > 0 ? parsedDays : null;
}

function parseSubjects(raw: unknown): TimetableSubjectOption[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const result: TimetableSubjectOption[] = [];
  for (const item of raw) {
    const parsed = RecordSchema.safeParse(item);
    if (!parsed.success) continue;
    const r = parsed.data;
    const id = toPositiveIntOrNull(r.subject_id ?? r.id);
    const name = toStringOrNull(r.subject_name ?? r.name ?? r.subject);
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    result.push({ id, name });
  }
  return result;
}

function parseTeachers(raw: unknown): TimetableTeacherOption[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const result: TimetableTeacherOption[] = [];
  for (const item of raw) {
    const parsed = RecordSchema.safeParse(item);
    if (!parsed.success) continue;
    const r = parsed.data;
    const id = toPositiveIntOrNull(r.teacher_id ?? r.id);
    const name = toStringOrNull(r.teacher_name ?? r.name);
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    result.push({
      id,
      name,
      subjectId: toPositiveIntOrNull(r.subject_id),
      subjectName: toStringOrNull(r.subject_name ?? r.subject),
      sctId: toStringOrNull(r.sct_id),
    });
  }
  return result;
}

function parseClasses(raw: unknown): TimetableClassOption[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const result: TimetableClassOption[] = [];
  for (const item of raw) {
    const parsed = RecordSchema.safeParse(item);
    if (!parsed.success) continue;
    const r = parsed.data;
    const id = toPositiveIntOrNull(r.class_id ?? r.id);
    const className = toStringOrNull(r.class_name ?? r.name ?? r.class);
    if (!id || !className || seen.has(id)) continue;
    seen.add(id);
    result.push({ id, className });
  }
  return result;
}

function parseSections(raw: unknown): TimetableSectionOption[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const result: TimetableSectionOption[] = [];
  for (const item of raw) {
    const parsed = RecordSchema.safeParse(item);
    if (!parsed.success) continue;
    const r = parsed.data;
    const id = toPositiveIntOrNull(r.section_id ?? r.id);
    const name = toStringOrNull(r.section_name ?? r.name ?? r.section);
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    result.push({
      id,
      name,
      classId: toPositiveIntOrNull(r.class_id),
    });
  }
  return result;
}

function collectRawEntries(root: Record<string, unknown>): unknown[] {
  const collected: unknown[] = [];
  const listCandidate = root.entries ?? root.timetable ?? root.slots ?? root.data;
  if (Array.isArray(listCandidate)) {
    collected.push(...listCandidate);
  }
  const matrixCandidate = root.matrix;
  if (matrixCandidate && typeof matrixCandidate === 'object' && !Array.isArray(matrixCandidate)) {
    for (const [dayKey, dayVal] of Object.entries(matrixCandidate as Record<string, unknown>)) {
      if (!dayVal || typeof dayVal !== 'object') continue;
      for (const [periodKey, cellVal] of Object.entries(dayVal as Record<string, unknown>)) {
        if (!cellVal || typeof cellVal !== 'object') continue;
        if (Array.isArray(cellVal)) {
          for (const sub of cellVal) {
            if (sub && typeof sub === 'object') {
              collected.push({
                day_of_week: dayKey,
                period_no: Number(periodKey),
                ...(sub as Record<string, unknown>),
              });
            }
          }
        } else {
          collected.push({
            day_of_week: dayKey,
            period_no: Number(periodKey),
            ...(cellVal as Record<string, unknown>),
          });
        }
      }
    }
  }
  return collected;
}

export function parseTimetableResponse(
  raw: unknown,
  context: TimetableParseContext = {},
): TimetableDataResult {
  const rootParsed = RecordSchema.safeParse(raw);
  if (!rootParsed.success) {
    throw new Error('Malformed timetable response: expected a JSON object.');
  }
  const outerRoot = rootParsed.data;
  assertBusinessSuccess(outerRoot, 'Failed to load timetable data.');

  const dataEnvelope = RecordSchema.safeParse(outerRoot.data);
  const root =
    dataEnvelope.success && !Array.isArray(outerRoot.data)
      ? { ...outerRoot, ...dataEnvelope.data }
      : outerRoot;
  assertBusinessSuccess(root, 'Failed to load timetable data.');

  const issues: string[] = [];
  const rootSchoolId = toPositiveIntOrNull(root.school_id);
  if (
    context.expectedSchoolId &&
    rootSchoolId !== null &&
    rootSchoolId !== context.expectedSchoolId
  ) {
    throw new Error(
      `Contradictory school context in timetable response (expected ${context.expectedSchoolId}, received ${rootSchoolId}).`,
    );
  }

  const rawConfig = RecordSchema.safeParse(
    root.config ?? root.timetable_config ?? root.school_config ?? root.settings ?? {},
  );
  const configObj = rawConfig.success ? rawConfig.data : {};

  const rawNumPeriods =
    configObj.num_periods ??
    configObj.periods_per_day ??
    configObj.total_periods ??
    configObj.period_count ??
    root.num_periods ??
    root.periods_per_day;
  let numPeriods = toPositiveIntOrNull(rawNumPeriods);
  if (rawNumPeriods !== undefined && rawNumPeriods !== null) {
    if (numPeriods === null || numPeriods < 1 || numPeriods > 12) {
      issues.push(
        `Invalid num_periods value in timetable configuration: ${String(rawNumPeriods)}.`,
      );
      numPeriods = null;
    }
  }

  const sameForAllDays = toBooleanOrNull(
    configObj.same_for_all_days ??
      configObj.same_for_all ??
      configObj.all_days ??
      root.same_for_all_days ??
      root.same_for_all,
  );
  const configuredDays = parseDaysList(
    configObj.days ?? configObj.working_days ?? root.days,
    issues,
  ) ?? [...TIMETABLE_DAYS];

  const periodMetaByNo = new Map<number, TimetablePeriodMeta>();
  const rawPeriods = configObj.periods ?? root.periods;
  if (Array.isArray(rawPeriods)) {
    for (const item of rawPeriods) {
      const p = RecordSchema.safeParse(item);
      if (!p.success) continue;
      const pNo = toPositiveIntOrNull(p.data.period_no ?? p.data.period ?? p.data.id);
      if (!pNo || pNo > 12) continue;
      periodMetaByNo.set(pNo, {
        periodNo: pNo,
        label: toStringOrNull(p.data.label ?? p.data.name) ?? `Period ${pNo}`,
        startTime: toStringOrNull(p.data.start_time),
        endTime: toStringOrNull(p.data.end_time),
        isBreak: toBooleanOrNull(p.data.is_break) ?? false,
      });
    }
  }

  const rawEntries = collectRawEntries(root);
  let maxEntryPeriod: number | null = null;
  for (const item of rawEntries) {
    const p = RecordSchema.safeParse(item);
    if (!p.success) continue;
    const pNo = toPositiveIntOrNull(p.data.period_no ?? p.data.period);
    if (pNo && pNo <= 12 && (maxEntryPeriod === null || pNo > maxEntryPeriod)) {
      maxEntryPeriod = pNo;
    }
  }

  const resolvedNumPeriods =
    numPeriods ?? (periodMetaByNo.size > 0 ? periodMetaByNo.size : maxEntryPeriod);
  const periods: TimetablePeriodMeta[] = [];
  if (resolvedNumPeriods !== null) {
    for (let p = 1; p <= resolvedNumPeriods; p += 1) {
      periods.push(
        periodMetaByNo.get(p) ?? {
          periodNo: p,
          label: `Period ${p}`,
          startTime: null,
          endTime: null,
          isBreak: false,
        },
      );
    }
  }

  const subjects = parseSubjects(root.subjects);
  const teachers = parseTeachers(root.teachers);
  const classes = parseClasses(root.classes);
  const sections = parseSections(root.sections);

  const subjectNameById = new Map(subjects.map((s) => [s.id, s.name]));
  const teacherNameById = new Map(teachers.map((t) => [t.id, t.name]));

  const entries: TimetableSlotEntry[] = [];
  const seenEntryIds = new Set<number>();
  const cellsByKey: Record<string, TimetableCellState> = {};

  if (resolvedNumPeriods !== null) {
    for (const day of configuredDays) {
      for (let p = 1; p <= resolvedNumPeriods; p += 1) {
        const key = getTimetableCellKey(day, p);
        cellsByKey[key] = {
          day,
          periodNo: p,
          status: 'empty',
          entry: null,
          conflictingEntries: [],
          issueMessage: null,
        };
      }
    }
  }

  for (const rawItem of rawEntries) {
    const parsed = RecordSchema.safeParse(rawItem);
    if (!parsed.success) {
      issues.push('Ignored malformed timetable entry record.');
      continue;
    }
    const r = parsed.data;
    const id = toPositiveIntOrNull(r.id ?? r.slot_id ?? r.timetable_id);
    const dayRaw = toStringOrNull(r.day_of_week ?? r.day);
    const dayParsed = dayRaw ? TimetableDaySchema.safeParse(dayRaw) : null;
    const periodNo = toPositiveIntOrNull(r.period_no ?? r.period);

    if (!id) {
      issues.push('Ignored timetable entry missing a valid positive slot ID.');
      continue;
    }
    if (!dayParsed || !dayParsed.success || !configuredDays.includes(dayParsed.data)) {
      issues.push(`Slot #${id} has invalid day reference (${String(r.day_of_week ?? r.day)}).`);
      continue;
    }
    if (
      !periodNo ||
      (resolvedNumPeriods !== null && periodNo > resolvedNumPeriods) ||
      periodNo > 12
    ) {
      issues.push(`Slot #${id} references invalid period ${String(r.period_no ?? r.period)}.`);
      continue;
    }
    if (seenEntryIds.has(id)) {
      issues.push(`Duplicate timetable slot ID #${id} ignored.`);
      continue;
    }

    const slotSchoolId = toPositiveIntOrNull(r.school_id);
    if (
      context.expectedSchoolId &&
      slotSchoolId !== null &&
      slotSchoolId !== context.expectedSchoolId
    ) {
      issues.push(`Slot #${id} belongs to contradictory school #${slotSchoolId}.`);
      continue;
    }

    const slotClassId = toPositiveIntOrNull(r.class_id);
    if (
      context.expectedClassId &&
      slotClassId !== null &&
      slotClassId !== context.expectedClassId
    ) {
      issues.push(`Slot #${id} belongs to contradictory class #${slotClassId}.`);
      continue;
    }

    const slotSectionId = toPositiveIntOrNull(r.section_id);
    if (
      context.expectedSectionId &&
      slotSectionId !== null &&
      slotSectionId !== context.expectedSectionId
    ) {
      issues.push(`Slot #${id} belongs to contradictory section #${slotSectionId}.`);
      continue;
    }

    const subjectId = toPositiveIntOrNull(r.subject_id);
    const subjectName =
      toStringOrNull(r.subject_name ?? r.subject) ??
      (subjectId ? (subjectNameById.get(subjectId) ?? null) : null);
    if (!subjectName) {
      const key = getTimetableCellKey(dayParsed.data, periodNo);
      cellsByKey[key] = {
        day: dayParsed.data,
        periodNo,
        status: 'invalid',
        entry: null,
        conflictingEntries: [],
        issueMessage: `Slot #${id} is missing subject metadata.`,
      };
      issues.push(`Slot #${id} is missing subject metadata.`);
      continue;
    }

    const teacherId = toPositiveIntOrNull(r.teacher_id);
    const teacherName =
      toStringOrNull(r.teacher_name ?? r.teacher) ??
      (teacherId ? (teacherNameById.get(teacherId) ?? null) : null);

    seenEntryIds.add(id);
    const entry: TimetableSlotEntry = {
      id,
      schoolId: slotSchoolId,
      classId: slotClassId,
      sectionId: slotSectionId,
      dayOfWeek: dayParsed.data,
      periodNo,
      subjectId,
      subjectName,
      teacherId,
      teacherName,
      sameForAllDays: toBooleanOrNull(r.same_for_all_days) ?? sameForAllDays ?? false,
      startTime: toStringOrNull(r.start_time),
      endTime: toStringOrNull(r.end_time),
    };
    entries.push(entry);

    const cellKey = getTimetableCellKey(entry.dayOfWeek, entry.periodNo);
    const existingCell = cellsByKey[cellKey];
    if (!existingCell || existingCell.status === 'empty') {
      cellsByKey[cellKey] = {
        day: entry.dayOfWeek,
        periodNo: entry.periodNo,
        status: 'assigned',
        entry,
        conflictingEntries: [entry],
        issueMessage: null,
      };
    } else {
      const combined = [...existingCell.conflictingEntries, entry];
      cellsByKey[cellKey] = {
        day: entry.dayOfWeek,
        periodNo: entry.periodNo,
        status: 'conflict',
        entry: null,
        conflictingEntries: combined,
        issueMessage: `Conflicting assignments detected (${combined.length} records for ${entry.dayOfWeek} Period ${entry.periodNo}).`,
      };
      issues.push(
        `Duplicate/conflicting assignments at ${entry.dayOfWeek} Period ${entry.periodNo}.`,
      );
    }
  }

  return {
    schoolId: rootSchoolId ?? context.expectedSchoolId ?? null,
    classId: toPositiveIntOrNull(root.class_id) ?? context.expectedClassId ?? null,
    sectionId: toPositiveIntOrNull(root.section_id) ?? context.expectedSectionId ?? null,
    config: {
      schoolId: rootSchoolId ?? context.expectedSchoolId ?? null,
      numPeriods: resolvedNumPeriods,
      sameForAllDays,
      days: configuredDays,
      periods,
      isConfigured: resolvedNumPeriods !== null,
    },
    subjects,
    teachers,
    classes,
    sections,
    entries,
    cellsByKey,
    validationIssues: issues,
  };
}

export function parseAvailableTeachersResponse(raw: unknown): AvailableTeachersResult {
  const rootParsed = RecordSchema.safeParse(raw);
  if (!rootParsed.success) {
    throw new Error('Malformed available teachers response.');
  }
  const root = rootParsed.data;
  assertBusinessSuccess(root, 'Failed to load teacher availability.');

  const availableTeachers = parseTeachers(root.available_teachers ?? root.teachers);
  const bookedCount = toNonNegativeIntOrNull(root.booked_count);
  const message = toStringOrNull(root.message);

  return {
    availableTeachers,
    bookedCount,
    message,
  };
}

export function parseTimetableMutationResponse(
  raw: unknown,
  fallbackError: string,
  defaultSuccessMessage: string,
): TimetableMutationResult {
  const rootParsed = RecordSchema.safeParse(raw);
  if (!rootParsed.success) {
    throw new Error('Malformed timetable server response.');
  }
  const root = rootParsed.data;
  assertBusinessSuccess(root, fallbackError);

  return {
    success: true,
    message: toStringOrNull(root.message) ?? defaultSuccessMessage,
    id: toPositiveIntOrNull(root.id ?? root.slot_id),
  };
}
