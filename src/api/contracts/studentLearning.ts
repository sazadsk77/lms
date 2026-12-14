import { z } from 'zod';
import type { AuthenticatedUserProfile } from '@/api/contracts/auth';
import type { CatalogFolderItem, CatalogVideoItem } from '@/api/contracts/catalog';
import { parseCatalogTreeResponse } from '@/api/contracts/catalog';

const RecordSchema = z.record(z.string(), z.unknown());

export type StudentFolderSource = 'assigned_class' | 'enrolled' | 'shared';

export interface StudentIdentity {
  userId: number;
  studentId: number;
  admId: string | null;
  name: string;
  schoolId: number | null;
  schoolName: string | null;
  classId: number | null;
  className: string | null;
  sectionId: number | null;
  sectionName: string | null;
}

export interface StudentLearningFolder {
  id: number;
  name: string;
  parentId: number | null;
  owner: string | null;
  schoolId: number | null;
  source: StudentFolderSource;
  sources: StudentFolderSource[];
  isShared: boolean;
}

export interface StudentLearningHomeResult {
  expandedSingleClass: boolean;
  assignedClassFolders: StudentLearningFolder[];
  enrolledFolders: StudentLearningFolder[];
  allFolders: StudentLearningFolder[];
  topLevelVideos: CatalogVideoItem[];
}

function toPositiveIntOrNull(val: unknown): number | null {
  if (typeof val === 'number' && Number.isInteger(val) && val > 0) return val;
  if (typeof val === 'string' && val.trim().length > 0) {
    const n = Number(val);
    return Number.isInteger(n) && n > 0 ? n : null;
  }
  return null;
}

function toStringOrNull(val: unknown): string | null {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

/**
 * Preserves exact Admission ID string (including leading zeros).
 */
function toAdmIdOrNull(val: unknown): string | null {
  if (typeof val === 'string' && val.trim().length > 0) return val.trim();
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  return null;
}

export function normalizeStudentIdentity(
  user: AuthenticatedUserProfile | null,
): StudentIdentity | null {
  if (!user || user.role !== 'student') return null;
  const raw = user.raw ?? {};
  const userId = user.id ?? toPositiveIntOrNull(raw.user_id ?? raw.id);
  const studentId = toPositiveIntOrNull(raw.stu_id ?? raw.student_id) ?? userId;
  if (!userId || !studentId) return null;

  return {
    userId,
    studentId,
    admId: user.admId ?? toAdmIdOrNull(raw.adm_id ?? raw.admission_id ?? raw.adm_no),
    name: user.name ?? toStringOrNull(raw.student_name ?? raw.full_name) ?? 'Student',
    schoolId: user.schoolId ?? toPositiveIntOrNull(raw.school_id),
    schoolName: toStringOrNull(raw.school_name ?? raw.school),
    classId: toPositiveIntOrNull(raw.class_id),
    className: toStringOrNull(raw.class_name ?? raw.class),
    sectionId: toPositiveIntOrNull(raw.section_id),
    sectionName: toStringOrNull(raw.section_name ?? raw.section),
  };
}

/**
 * Fail-closed publication filter: students may ONLY see confirmed published videos.
 * Drafts and unknown statuses are strictly excluded.
 */
export function filterPublishedStudentVideos(
  videos: readonly CatalogVideoItem[],
): CatalogVideoItem[] {
  return videos.filter((v) => v.status === 'published');
}

function parseFolderEntry(
  rawEntry: unknown,
  source: StudentFolderSource,
): StudentLearningFolder | null {
  const parsed = RecordSchema.safeParse(rawEntry);
  if (!parsed.success) return null;
  const r = parsed.data;
  const id = toPositiveIntOrNull(r.folder_id ?? r.id);
  const name = toStringOrNull(r.folder_name ?? r.name ?? r.title);
  if (!id || !name) return null;
  const owner = toStringOrNull(r.owner);
  const isShared = owner === 'Superadmin' || r.is_shared === true || r.is_shared === 1;

  return {
    id,
    name,
    parentId: toPositiveIntOrNull(r.parent_id ?? r.parent_folder_id),
    owner,
    schoolId: toPositiveIntOrNull(r.school_id),
    source: isShared ? 'shared' : source,
    sources: [isShared ? 'shared' : source],
    isShared,
  };
}

export function parseStudentLearningResponse(raw: unknown): StudentLearningHomeResult {
  const rootParsed = RecordSchema.safeParse(raw);
  if (!rootParsed.success) {
    throw new Error('Malformed student learning response.');
  }
  const root = rootParsed.data;
  const flag =
    typeof root.success === 'boolean'
      ? root.success
      : typeof root.Success === 'boolean'
        ? root.Success
        : null;
  if (flag === false) {
    throw new Error(toStringOrNull(root.message) ?? 'Unable to load student learning content.');
  }

  const expandedSingleClass = Boolean(root.expanded_single_class);
  const assignedRaw = Array.isArray(root.class_folders)
    ? root.class_folders
    : Array.isArray(root.assigned_folders)
      ? root.assigned_folders
      : Array.isArray(root.folders)
        ? root.folders
        : [];
  const enrolledRaw = Array.isArray(root.enrolled_folders)
    ? root.enrolled_folders
    : Array.isArray(root.enrollments)
      ? root.enrollments
      : [];

  const assignedClassFolders: StudentLearningFolder[] = [];
  const enrolledFolders: StudentLearningFolder[] = [];
  const mergedById = new Map<number, StudentLearningFolder>();

  const registerFolder = (
    folder: StudentLearningFolder | null,
    target: StudentLearningFolder[],
  ) => {
    if (!folder) return;
    target.push(folder);
    const existing = mergedById.get(folder.id);
    if (!existing) {
      mergedById.set(folder.id, { ...folder, sources: [...folder.sources] });
    } else if (!existing.sources.includes(folder.source)) {
      existing.sources.push(folder.source);
    }
  };

  for (const item of assignedRaw) {
    registerFolder(parseFolderEntry(item, 'assigned_class'), assignedClassFolders);
  }
  for (const item of enrolledRaw) {
    registerFolder(parseFolderEntry(item, 'enrolled'), enrolledFolders);
  }

  // Parse any top-level videos conservatively using catalog parser and filter published-only
  const treeParsed = parseCatalogTreeResponse(
    {
      folders: [],
      videos: Array.isArray(root.videos) ? root.videos : [],
    },
    0,
  );
  const topLevelVideos = filterPublishedStudentVideos(treeParsed.videos);

  return {
    expandedSingleClass,
    assignedClassFolders,
    enrolledFolders,
    allFolders: Array.from(mergedById.values()),
    topLevelVideos,
  };
}

export function extractPublishedChildFoldersAndVideos(tree: {
  folders: readonly CatalogFolderItem[];
  videos: readonly CatalogVideoItem[];
}) {
  return {
    folders: tree.folders,
    videos: filterPublishedStudentVideos(tree.videos),
  };
}
