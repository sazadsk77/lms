import type { AcademicClassSummary, AcademicSectionSummary } from '@/api/contracts/academics';
import type {
  CatalogClassRecord,
  CatalogFlatFolder,
  CatalogFolderItem,
} from '@/api/contracts/catalog';

export interface ClassTeacherSummary {
  teacherId: string;
  teacherName: string;
  sectionNames: string[];
}

export interface ClassFolderAssignmentView {
  classFolderId: number | null;
  linkedRootFolder: CatalogFolderItem | null;
  assignedSubfolders: CatalogFolderItem[];
  assignableSchoolFolders: CatalogFlatFolder[];
  sharedSuperadminFolders: CatalogFlatFolder[];
}

export function isSharedSuperadminFolder(owner: string | null | undefined): boolean {
  return (owner ?? '').trim().toLowerCase() === 'superadmin';
}

export function resolveClassFolderId(
  cls: AcademicClassSummary | null,
  catalogClasses: readonly CatalogClassRecord[],
  rootFolders: readonly CatalogFolderItem[],
): number | null {
  if (!cls) return null;
  if (typeof cls.folderId === 'number' && cls.folderId > 0) return cls.folderId;
  const catalogMatch = catalogClasses.find((c) => c.id === cls.id);
  if (catalogMatch && catalogMatch.folderId !== null && catalogMatch.folderId > 0) {
    return catalogMatch.folderId;
  }
  const treeMatch = rootFolders.find((f) => f.classId === cls.id);
  return treeMatch ? treeMatch.id : null;
}

export function getClassTeachers(
  classId: number | null,
  sections: readonly AcademicSectionSummary[],
): ClassTeacherSummary[] {
  if (classId === null) return [];
  const map = new Map<string, ClassTeacherSummary>();
  for (const sec of sections) {
    if (sec.classId !== classId) continue;
    const tid = (sec.teacherId ?? '').trim();
    const tname = (sec.teacherName ?? '').trim();
    if (!tid && !tname) continue;
    const key = tid || tname.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      if (!existing.sectionNames.includes(sec.name)) {
        existing.sectionNames.push(sec.name);
      }
    } else {
      map.set(key, {
        teacherId: tid || key,
        teacherName: tname || tid,
        sectionNames: [sec.name],
      });
    }
  }
  return Array.from(map.values());
}

export function buildClassFolderAssignmentView(params: {
  classId: number | null;
  classFolderId: number | null;
  schoolId: number | null;
  allClassFolderIds: ReadonlySet<number>;
  rootFolders: readonly CatalogFolderItem[];
  classTreeFolders: readonly CatalogFolderItem[];
  flatFolders: readonly CatalogFlatFolder[];
}): ClassFolderAssignmentView {
  const {
    classId,
    classFolderId,
    schoolId,
    allClassFolderIds,
    rootFolders,
    classTreeFolders,
    flatFolders,
  } = params;

  const linkedRootFolder =
    classFolderId !== null
      ? (rootFolders.find((f) => f.id === classFolderId) ?? null)
      : classId !== null
        ? (rootFolders.find((f) => f.classId === classId) ?? null)
        : null;

  const assignedMap = new Map<number, CatalogFolderItem>();
  for (const f of classTreeFolders) {
    if (classFolderId !== null && f.id === classFolderId) continue;
    assignedMap.set(f.id, f);
  }
  for (const f of rootFolders) {
    if (classId !== null && f.classId === classId && f.id !== classFolderId) {
      assignedMap.set(f.id, f);
    }
  }
  const assignedSubfolders = Array.from(assignedMap.values());
  const assignedIds = new Set(assignedSubfolders.map((f) => f.id));

  const assignableSchoolFolders: CatalogFlatFolder[] = [];
  const sharedSuperadminFolders: CatalogFlatFolder[] = [];

  for (const f of flatFolders) {
    if (isSharedSuperadminFolder(f.owner)) {
      sharedSuperadminFolders.push(f);
      continue;
    }
    if (schoolId !== null && f.schoolId !== null && f.schoolId !== schoolId) {
      continue;
    }
    if (classFolderId !== null && (f.id === classFolderId || f.parentFolderId === classFolderId)) {
      continue;
    }
    if (assignedIds.has(f.id) || allClassFolderIds.has(f.id)) {
      continue;
    }
    assignableSchoolFolders.push(f);
  }

  return {
    classFolderId,
    linkedRootFolder,
    assignedSubfolders,
    assignableSchoolFolders,
    sharedSuperadminFolders,
  };
}
