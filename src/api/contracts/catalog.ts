import { z } from 'zod';

const RecordSchema = z.record(z.string(), z.unknown());

export interface CatalogFolderItem {
  id: number;
  name: string;
  parentFolderId: number | null;
  owner: string | null;
  schoolId: number | null;
  classId: number | null;
  className: string | null;
  sectionId?: number | null;
  teacherId: number | null;
  thumbnailUrl: string | null;
  itemCount: number | null;
  createdBy: string | null;
}

export interface CatalogVideoItem {
  id: number;
  title: string;
  folderId: number | null;
  videoUrl: string | null;
  thumbnailUrl: string | null;
  owner: string | null;
  schoolId: number | null;
  status: 'draft' | 'published' | 'unknown';
}

export interface CatalogBreadcrumbItem {
  id: number;
  name: string;
}

export interface CatalogTreeResult {
  folderId: number;
  folders: CatalogFolderItem[];
  videos: CatalogVideoItem[];
  breadcrumbs: CatalogBreadcrumbItem[];
  malformedError: string | null;
}

export interface CatalogFlatFolder {
  id: number;
  name: string;
  parentFolderId: number | null;
  fullPath: string;
  owner: string | null;
  schoolId: number | null;
}

export interface CreateFolderMetaResult {
  classes: { id: number; name: string }[];
  teachers: { id: number; name: string }[];
}

export interface CatalogDeleteRequest {
  id: number;
  folderId: number | null;
  folderName: string;
  teacherName: string | null;
  schoolId: number | null;
  reason: string | null;
  status: string;
  createdAt: string | null;
}

export interface CreateFolderPayload {
  folder_name: string;
  parent_folder_id?: number | null;
  thumbnail_url?: string | null;
  class_id?: number;
  school_id?: number;
  teacher_id?: number;
  created_by?: string;
}

export interface UpdateFolderPayload {
  folder_id: number;
  folder_name: string;
  school_id?: number;
  teacher_id?: number;
}

export interface MoveFolderPayload {
  folder_id: number;
  parent_folder_id?: number | null;
  school_id?: number;
  teacher_id?: number;
}

export interface RequestDeleteFolderPayload {
  folder_id: number;
  teacher_id?: number;
  teacher_name?: string;
  school_id?: number;
  reason?: string;
}

export interface ApproveDeleteFolderPayload {
  request_id: number;
  school_id?: number;
}

export interface RejectDeleteFolderPayload {
  request_id: number;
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

export function parseCatalogTreeResponse(raw: unknown, folderId: number): CatalogTreeResult {
  const root = RecordSchema.safeParse(raw);
  if (!root.success && !Array.isArray(raw)) {
    return {
      folderId,
      folders: [],
      videos: [],
      breadcrumbs: [],
      malformedError: 'Unexpected folder tree format received from backend.',
    };
  }

  const folderArr = extractArray(raw, ['folders', 'subfolders', 'data', 'items']) ?? [];
  const folders: CatalogFolderItem[] = [];
  const seenIds = new Set<number>();
  let malformedError: string | null = null;

  for (const entry of folderArr) {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) continue;
    const r = parsed.data;
    const id = toIntOrNull(r.folder_id ?? r.id);
    if (id === null) {
      malformedError = 'Malformed folder entry missing a valid folder identifier.';
      continue;
    }
    if (seenIds.has(id)) {
      malformedError = `Duplicate folder identifier (${id}) detected in backend response.`;
      continue;
    }
    const parentFolderId = toIntOrNull(r.parent_folder_id ?? r.parent_id);
    if (parentFolderId === id) {
      malformedError = `Cyclic folder relationship detected for folder #${id}.`;
      continue;
    }
    seenIds.add(id);

    const subCount = toIntOrNull(r.subfolder_count ?? r.folders_count);
    const vidCount = toIntOrNull(r.video_count ?? r.videos_count);
    const explicitItems = toIntOrNull(r.item_count ?? r.items_count);
    const itemCount =
      explicitItems ??
      (subCount !== null || vidCount !== null ? (subCount ?? 0) + (vidCount ?? 0) : null);

    folders.push({
      id,
      name: toStringOrNull(r.folder_name ?? r.name) ?? `Folder #${id}`,
      parentFolderId,
      owner: toStringOrNull(r.owner ?? r.created_by),
      schoolId: toIntOrNull(r.school_id ?? r.School_id),
      classId: toIntOrNull(r.class_id),
      className: toStringOrNull(r.class_name ?? r.class),
      sectionId: toIntOrNull(r.section_id ?? r.sec_id),
      teacherId: toIntOrNull(r.teacher_id),
      thumbnailUrl: toStringOrNull(r.thumbnail_url),
      itemCount,
      createdBy: toStringOrNull(r.created_by),
    });
  }

  const videoArr = root.success ? (extractArray(root.data.videos, ['videos']) ?? []) : [];
  const videos: CatalogVideoItem[] = [];
  const seenVideoIds = new Set<number>();
  videoArr.forEach((entry) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.video_id ?? r.id);
    if (id === null) {
      malformedError = malformedError ?? 'Malformed video entry missing a valid video identifier.';
      return;
    }
    if (seenVideoIds.has(id)) {
      malformedError = malformedError ?? `Duplicate video identifier (${id}) detected.`;
      return;
    }
    seenVideoIds.add(id);
    const rawStatus = toStringOrNull(r.status)?.toLowerCase();
    let status: CatalogVideoItem['status'] = 'unknown';
    if (rawStatus === 'published' || r.is_published === 1 || r.is_published === true) {
      status = 'published';
    } else if (rawStatus === 'draft' || r.is_published === 0 || r.is_published === false) {
      status = 'draft';
    }
    videos.push({
      id,
      title: toStringOrNull(r.title ?? r.video_title ?? r.name) ?? `Video #${id}`,
      folderId: toIntOrNull(r.folder_id) ?? (folderId > 0 ? folderId : null),
      videoUrl: toStringOrNull(r.video_url ?? r.url),
      thumbnailUrl: toStringOrNull(r.thumbnail_url),
      owner: toStringOrNull(r.owner ?? r.created_by),
      schoolId: toIntOrNull(r.school_id ?? r.School_id),
      status,
    });
  });

  const breadcrumbArr = root.success
    ? (extractArray(root.data.breadcrumbs ?? root.data.path, ['breadcrumbs', 'path']) ?? [])
    : [];
  const breadcrumbs: CatalogBreadcrumbItem[] = [];
  breadcrumbArr.forEach((entry) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.folder_id ?? r.id);
    if (id === null) return;
    breadcrumbs.push({
      id,
      name: toStringOrNull(r.folder_name ?? r.name) ?? `Folder #${id}`,
    });
  });

  return { folderId, folders, videos, breadcrumbs, malformedError };
}

export function parseAllFoldersResponse(raw: unknown): {
  folders: CatalogFlatFolder[];
  hasCycle: boolean;
} {
  const arr = extractArray(raw, ['folders', 'data', 'items', 'list']) ?? [];
  const folders: CatalogFlatFolder[] = [];
  const seen = new Set<number>();
  let hasCycle = false;

  for (const entry of arr) {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) continue;
    const r = parsed.data;
    const id = toIntOrNull(r.folder_id ?? r.id);
    if (id === null || seen.has(id)) continue;
    const parentFolderId = toIntOrNull(r.parent_folder_id ?? r.parent_id);
    if (parentFolderId === id) {
      hasCycle = true;
      continue;
    }
    seen.add(id);
    const name = toStringOrNull(r.folder_name ?? r.name) ?? `Folder #${id}`;
    folders.push({
      id,
      name,
      parentFolderId,
      fullPath: toStringOrNull(r.full_path ?? r.path) ?? name,
      owner: toStringOrNull(r.owner ?? r.created_by),
      schoolId: toIntOrNull(r.school_id ?? r.School_id),
    });
  }

  if (!hasCycle) {
    const parentById = new Map<number, number | null>();
    folders.forEach((f) => parentById.set(f.id, f.parentFolderId));
    for (const f of folders) {
      const pathSeen = new Set<number>([f.id]);
      let curr = f.parentFolderId;
      while (curr !== null) {
        if (pathSeen.has(curr)) {
          hasCycle = true;
          break;
        }
        pathSeen.add(curr);
        curr = parentById.get(curr) ?? null;
      }
      if (hasCycle) break;
    }
  }

  return { folders, hasCycle };
}

export function getDescendantFolderIds(
  allFolders: readonly CatalogFlatFolder[],
  sourceFolderId: number,
): Set<number> {
  const descendants = new Set<number>();
  const queue: number[] = [sourceFolderId];
  const visited = new Set<number>([sourceFolderId]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const f of allFolders) {
      if (f.parentFolderId === current && !visited.has(f.id)) {
        visited.add(f.id);
        descendants.add(f.id);
        queue.push(f.id);
      }
    }
  }
  return descendants;
}

export function parseCreateFolderMetaResponse(raw: unknown): CreateFolderMetaResult {
  const root = RecordSchema.safeParse(raw);
  if (!root.success) return { classes: [], teachers: [] };

  const classes: { id: number; name: string }[] = [];
  const classArr = extractArray(root.data.classes, ['classes']) ?? [];
  classArr.forEach((entry) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.class_id ?? r.id);
    if (id === null) return;
    classes.push({
      id,
      name: toStringOrNull(r.class_name ?? r.class ?? r.name) ?? `Class #${id}`,
    });
  });

  const teachers: { id: number; name: string }[] = [];
  const teacherArr = extractArray(root.data.teachers, ['teachers']) ?? [];
  teacherArr.forEach((entry) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.teacher_id ?? r.id);
    if (id === null) return;
    teachers.push({
      id,
      name: toStringOrNull(r.name ?? r.teacher_name) ?? `Teacher #${id}`,
    });
  });

  return { classes, teachers };
}

export function parseCatalogDeleteRequestsResponse(raw: unknown): CatalogDeleteRequest[] {
  const arr = extractArray(raw, ['requests', 'delete_requests', 'data', 'items']) ?? [];
  const results: CatalogDeleteRequest[] = [];
  arr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.request_id ?? r.id) ?? idx + 1;
    results.push({
      id,
      folderId: toIntOrNull(r.folder_id),
      folderName: toStringOrNull(r.folder_name ?? r.name) ?? `Folder #${id}`,
      teacherName: toStringOrNull(r.teacher_name),
      schoolId: toIntOrNull(r.school_id),
      reason: toStringOrNull(r.reason),
      status: toStringOrNull(r.status) ?? 'pending',
      createdAt: toStringOrNull(r.created_at ?? r.requested_at),
    });
  });
  return results;
}

export interface CatalogClassRecord {
  id: number;
  className: string;
  folderId: number | null;
  schoolId: number | null;
}

export function parseCatalogClassesResponse(raw: unknown): CatalogClassRecord[] {
  const arr = extractArray(raw, ['classes', 'data', 'items']) ?? [];
  const results: CatalogClassRecord[] = [];
  arr.forEach((entry, idx) => {
    const parsed = RecordSchema.safeParse(entry);
    if (!parsed.success) return;
    const r = parsed.data;
    const id = toIntOrNull(r.class_id ?? r.id) ?? idx + 1;
    results.push({
      id,
      className: toStringOrNull(r.class ?? r.class_name ?? r.name) ?? `Class #${id}`,
      folderId: toIntOrNull(r.folder_id),
      schoolId: toIntOrNull(r.School_id ?? r.school_id),
    });
  });
  return results;
}
