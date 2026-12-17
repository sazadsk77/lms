import { useQuery } from '@tanstack/react-query';
import type { AuthenticatedUserProfile } from '@/api/contracts/auth';
import type { CatalogFolderItem } from '@/api/contracts/catalog';
import { catalogService } from '@/api/services/catalogService';
import { timetableService } from '@/api/services/timetableService';
import { queryKeys } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';

export interface TeacherAssignedClass {
  classId: number;
  className: string;
  sectionId: number | null;
  sectionName: string | null;
}

export interface TeacherIdentity {
  userId: number;
  teacherId: number;
  schoolId: number;
  name: string;
  schoolName: string | null;
  staffCode: string | null;
  staffNo: string | null;
  qualification: string | null;
  mobile: string | null;
  assignedClasses: readonly TeacherAssignedClass[];
}

function readOptionalString(raw: Record<string, unknown>, keys: readonly string[]): string | null {
  for (const key of keys) {
    const val = raw[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

function readPositiveInt(raw: Record<string, unknown>, keys: readonly string[]): number | null {
  for (const key of keys) {
    const val = raw[key];
    if (typeof val === 'number' && Number.isInteger(val) && val > 0) {
      return val;
    }
    if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
      const parsed = Number(val.trim());
      if (parsed > 0) return parsed;
    }
  }
  return null;
}

function parseAssignedClasses(raw: Record<string, unknown>): TeacherAssignedClass[] {
  const candidates = raw.assigned_classes ?? raw.class_sections ?? raw.classes;
  if (!Array.isArray(candidates)) return [];

  const result: TeacherAssignedClass[] = [];
  const seen = new Set<string>();

  for (const item of candidates) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const classId = readPositiveInt(rec, ['class_id', 'classId', 'id']);
    const className = readOptionalString(rec, ['class_name', 'className', 'name']);
    if (!classId || !className) continue;

    const sectionId = readPositiveInt(rec, ['section_id', 'sectionId']);
    const sectionName = readOptionalString(rec, ['section_name', 'sectionName', 'section']);
    const key = `${classId}:${sectionId ?? 'none'}`;
    if (seen.has(key)) continue;
    seen.add(key);

    result.push({
      classId,
      className,
      sectionId,
      sectionName,
    });
  }

  return result;
}

export function normalizeTeacherIdentity(
  user: AuthenticatedUserProfile | null,
  role: string | null,
  schoolId: number | null,
): TeacherIdentity | null {
  if (role !== 'teacher' || !user || user.id === null || schoolId === null) {
    return null;
  }

  const raw = user.raw;
  const teacherId = readPositiveInt(raw, ['teacher_id', 'teacherId']) ?? user.id;
  const name =
    readOptionalString(raw, ['teacher_name', 'name', 'full_name']) ??
    user.name ??
    user.username ??
    'Teacher';

  return {
    userId: user.id,
    teacherId,
    schoolId,
    name,
    schoolName: readOptionalString(raw, ['school_name', 'schoolName']),
    staffCode: readOptionalString(raw, ['staff_code', 'staffCode', 'sct_id']),
    staffNo: readOptionalString(raw, ['staff_no', 'staffNo']),
    qualification: readOptionalString(raw, ['qualification']),
    mobile: readOptionalString(raw, ['mobile', 'phone', 'contact_no']),
    assignedClasses: parseAssignedClasses(raw),
  };
}

export function isTeacherWritableFolder(
  folder: CatalogFolderItem,
  identity: TeacherIdentity,
): boolean {
  if (identity.assignedClasses.length === 0) {
    return false;
  }
  if (folder.owner && folder.owner.trim().toLowerCase() === 'superadmin') {
    return false;
  }
  if (folder.schoolId !== null && folder.schoolId !== identity.schoolId) {
    return false;
  }
  if (folder.teacherId !== null && folder.teacherId !== identity.teacherId) {
    return false;
  }
  if (folder.classId === null) {
    return false;
  }

  const folderSectionId = folder.sectionId ?? null;
  return identity.assignedClasses.some((assignment) => {
    if (assignment.classId !== folder.classId) {
      return false;
    }
    if (folderSectionId !== null) {
      return assignment.sectionId === folderSectionId || assignment.sectionId === null;
    }
    return assignment.sectionId === null;
  });
}

export function filterTeacherAuthorizedFolders(
  folders: readonly CatalogFolderItem[],
  identity: TeacherIdentity,
): CatalogFolderItem[] {
  return folders.filter((folder) => isTeacherWritableFolder(folder, identity));
}

export function useTeacherIdentity(): TeacherIdentity | null {
  const { user, role, schoolId } = useAuth();
  return normalizeTeacherIdentity(user, role, schoolId);
}

export function useTeacherProfileQuery(enabled = true) {
  const { role, userId, schoolId, getCurrentUser } = useAuth();
  const valid = role === 'teacher' && userId !== null && schoolId !== null;

  return useQuery({
    queryKey: queryKeys.scoped({ role: role ?? 'teacher', userId, schoolId }, 'teacher-profile'),
    enabled: enabled && valid,
    queryFn: async () => getCurrentUser(),
    staleTime: 30_000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    retry: 1,
  });
}

export function useTeacherTimetableQuery(enabled = true) {
  const identity = useTeacherIdentity();

  return useQuery({
    queryKey: queryKeys.scoped(
      {
        role: 'teacher',
        userId: identity?.userId ?? null,
        schoolId: identity?.schoolId ?? null,
      },
      'teacher-timetable',
      { teacherId: identity?.teacherId ?? null },
    ),
    enabled: enabled && Boolean(identity),
    queryFn: ({ signal }) =>
      timetableService.getTimetable(
        {
          school_id: identity!.schoolId,
          teacher_id: identity!.teacherId,
        },
        { expectedSchoolId: identity!.schoolId },
        signal,
      ),
    staleTime: 30_000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    retry: 1,
  });
}

export function useTeacherCatalogTreeQuery(folderId: number, owner: string | null, enabled = true) {
  const identity = useTeacherIdentity();

  return useQuery({
    queryKey: queryKeys.scoped(
      {
        role: 'teacher',
        userId: identity?.userId ?? null,
        schoolId: identity?.schoolId ?? null,
      },
      'catalog-tree',
      { folderId, owner: owner ?? null },
    ),
    enabled: enabled && Boolean(identity),
    queryFn: ({ signal }) =>
      catalogService.getTree(
        {
          folderId,
          schoolId: identity!.schoolId,
          teacherId: identity!.teacherId,
          ...(owner ? { owner } : {}),
        },
        signal,
      ),
    staleTime: 30_000,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 1,
  });
}
