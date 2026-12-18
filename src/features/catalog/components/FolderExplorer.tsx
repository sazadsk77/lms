import {
  ArrowLeft,
  ClipboardList,
  Eye,
  FolderInput,
  FolderPlus,
  LayoutGrid,
  List,
  Pencil,
  Trash2,
  UserCheck,
  Video,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type {
  CatalogFolderItem,
  CatalogTreeResult,
  CatalogVideoItem,
} from '@/api/contracts/catalog';
import {
  FolderBreadcrumb,
  FolderCard,
  FolderListItem,
  VideoCard,
  VideoListItem,
  type FolderBreadcrumbSegment,
} from '@/components/learning/CatalogComponents';
import { Button, IconButton } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Input';
import type { CatalogCapabilities } from '@/features/catalog/capabilities';
import { CreateFolderDialog } from '@/features/catalog/components/CreateFolderDialog';
import { DeleteFolderDialog } from '@/features/catalog/components/DeleteFolderDialog';
import { FolderRenameDialog } from '@/features/catalog/components/FolderRenameDialog';
import { MoveFolderDialog } from '@/features/catalog/components/MoveFolderDialog';
import { useCatalogMetadataQueries } from '@/features/catalog/hooks/useCatalogQueries';
import { AddVideoDialog } from '@/features/videos/components/AddVideoDialog';
import { DeleteVideoDialog } from '@/features/videos/components/DeleteVideoDialog';
import { EditVideoDialog } from '@/features/videos/components/EditVideoDialog';
import { MoveVideoDialog } from '@/features/videos/components/MoveVideoDialog';
import { VideoDetailsDialog } from '@/features/videos/components/VideoDetailsDialog';
import { VideoMcqManagerDialog } from '@/features/mcqs/components/VideoMcqManagerDialog';
import { RequestDeleteFolderDialog } from '@/features/teacher/components/RequestDeleteFolderDialog';

export interface FolderExplorerProps {
  tree: CatalogTreeResult | undefined;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  activeFolderId: number;
  breadcrumbHistory: readonly FolderBreadcrumbSegment[];
  onOpenFolder: (folder: CatalogFolderItem) => void;
  onNavigateBreadcrumb: (folderId: number) => void;
  schoolId: number | null;
  owner: string | null;
  capabilities: CatalogCapabilities;
  onManageFolderAccess?: (folder: CatalogFolderItem) => void;
  hideFolderSubtitle?: boolean;
}

const GENERATED_FALLBACK_TITLE_RE = /^(?:Class|Folder)\s*#\d+$|^#\d+$/i;
const NUMERIC_OR_FALLBACK_CLASS_RE = /^(?:(?:Class|Folder)\s*#\d+|#?\d+)$/i;

function isRealClassName(value: string | null | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && !NUMERIC_OR_FALLBACK_CLASS_RE.test(trimmed);
}

/**
 * Resolves a folder's display title when the backend-provided title is a generated fallback
 * (e.g., `Class #12`), using available class metadata without inventing names.
 */
function resolveFolderDisplayName(
  folder: CatalogFolderItem,
  classNamesById?: ReadonlyMap<number, string>,
): string {
  const trimmedName = folder.name.trim();
  if (!GENERATED_FALLBACK_TITLE_RE.test(trimmedName)) {
    return folder.name;
  }
  if (isRealClassName(folder.className)) {
    return folder.className.trim();
  }
  if (folder.classId !== null) {
    const metaClassName = classNamesById?.get(folder.classId);
    if (isRealClassName(metaClassName)) {
      return metaClassName.trim();
    }
  }
  return folder.name;
}

export function FolderExplorer({
  tree,
  isLoading,
  error,
  onRetry,
  activeFolderId,
  breadcrumbHistory,
  onOpenFolder,
  onNavigateBreadcrumb,
  schoolId,
  owner,
  capabilities,
  onManageFolderAccess,
  hideFolderSubtitle = false,
}: FolderExplorerProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailsFolder, setDetailsFolder] = useState<CatalogFolderItem | null>(null);
  const [renameFolder, setRenameFolder] = useState<CatalogFolderItem | null>(null);
  const [moveFolder, setMoveFolder] = useState<CatalogFolderItem | null>(null);
  const [deleteFolder, setDeleteFolder] = useState<CatalogFolderItem | null>(null);
  const [requestDeleteFolder, setRequestDeleteFolder] = useState<CatalogFolderItem | null>(null);
  const [addVideoOpen, setAddVideoOpen] = useState(false);
  const [detailsVideo, setDetailsVideo] = useState<CatalogVideoItem | null>(null);
  const [editVideo, setEditVideo] = useState<CatalogVideoItem | null>(null);
  const [moveVideo, setMoveVideo] = useState<CatalogVideoItem | null>(null);
  const [deleteVideo, setDeleteVideo] = useState<CatalogVideoItem | null>(null);
  const [mcqVideo, setMcqVideo] = useState<CatalogVideoItem | null>(null);

  const folders = useMemo(() => tree?.folders ?? [], [tree?.folders]);
  const videos = useMemo(() => tree?.videos ?? [], [tree?.videos]);

  const needsClassMetadata = useMemo(
    () =>
      folders.some(
        (f) =>
          GENERATED_FALLBACK_TITLE_RE.test(f.name.trim()) &&
          !isRealClassName(f.className) &&
          f.classId !== null,
      ),
    [folders],
  );

  const { createMetaQuery } = useCatalogMetadataQueries(schoolId, owner, needsClassMetadata);

  const classNamesById = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of createMetaQuery.data?.classes ?? []) {
      if (isRealClassName(c.name)) {
        map.set(c.id, c.name.trim());
      }
    }
    return map;
  }, [createMetaQuery.data?.classes]);

  const filteredFolders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return folders;
    return folders.filter((f) => {
      const displayName = resolveFolderDisplayName(f, classNamesById);
      return displayName.toLowerCase().includes(q) || f.name.toLowerCase().includes(q);
    });
  }, [folders, searchQuery, classNamesById]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return videos;
    return videos.filter((v) => v.title.toLowerCase().includes(q));
  }, [videos, searchQuery]);

  const segments: readonly FolderBreadcrumbSegment[] = useMemo(() => {
    if (tree?.breadcrumbs && tree.breadcrumbs.length > 0) {
      return [{ id: 0, name: 'Root' }, ...tree.breadcrumbs];
    }
    return breadcrumbHistory;
  }, [tree?.breadcrumbs, breadcrumbHistory]);

  const currentFolderName = segments[segments.length - 1]?.name ?? 'Root';

  const renderFolderActions = (folder: CatalogFolderItem, displayName: string) => (
    <div className="flex flex-wrap items-center gap-1">
      <IconButton
        aria-label={`Details for ${displayName}`}
        onClick={() => setDetailsFolder(folder)}
        icon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      {onManageFolderAccess && capabilities.canCreate ? (
        <IconButton
          aria-label={`Manage access for ${displayName}`}
          onClick={() => onManageFolderAccess(folder)}
          icon={<UserCheck className="h-3.5 w-3.5" aria-hidden="true" />}
        />
      ) : null}
      {capabilities.canRename ? (
        <IconButton
          aria-label={`Rename ${displayName}`}
          onClick={() => setRenameFolder(folder)}
          icon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
        />
      ) : null}
      {capabilities.canMove ? (
        <IconButton
          aria-label={`Move ${displayName}`}
          onClick={() => setMoveFolder(folder)}
          icon={<FolderInput className="h-3.5 w-3.5" aria-hidden="true" />}
        />
      ) : null}
      {capabilities.canDelete ? (
        <IconButton
          aria-label={`Delete ${displayName}`}
          onClick={() => setDeleteFolder(folder)}
          icon={<Trash2 className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />}
        />
      ) : null}
      {!capabilities.canDelete && capabilities.canRequestDelete ? (
        <IconButton
          aria-label={`Request deletion for ${displayName}`}
          onClick={() => setRequestDeleteFolder(folder)}
          icon={<Trash2 className="h-3.5 w-3.5 text-warning" aria-hidden="true" />}
        />
      ) : null}
    </div>
  );

  const activeMcqVideo = useMemo(() => {
    if (!mcqVideo) return null;
    return videos.find((v) => v.id === mcqVideo.id) ?? mcqVideo;
  }, [mcqVideo, videos]);

  const renderVideoActions = (video: CatalogVideoItem) => (
    <div className="flex flex-wrap items-center gap-1">
      <IconButton
        aria-label={`Details for video ${video.title}`}
        onClick={() => setDetailsVideo(video)}
        icon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      {capabilities.canViewMcqs ? (
        <IconButton
          aria-label={`Manage MCQs for ${video.title}`}
          onClick={() => setMcqVideo(video)}
          icon={<ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />}
        />
      ) : null}
      {capabilities.canEditVideo ? (
        <IconButton
          aria-label={`Edit video ${video.title}`}
          onClick={() => setEditVideo(video)}
          icon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
        />
      ) : null}
      {capabilities.canMoveVideo ? (
        <IconButton
          aria-label={`Move video ${video.title}`}
          onClick={() => setMoveVideo(video)}
          icon={<FolderInput className="h-3.5 w-3.5" aria-hidden="true" />}
        />
      ) : null}
      {capabilities.canDeleteVideo ? (
        <IconButton
          aria-label={`Delete video ${video.title}`}
          onClick={() => setDeleteVideo(video)}
          icon={<Trash2 className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />}
        />
      ) : null}
    </div>
  );

  return (
    <div className="space-y-4">
      {capabilities.isReadOnlyReason ? (
        <Alert variant="info" title="Read-only view">
          {capabilities.isReadOnlyReason}
        </Alert>
      ) : null}

      {tree?.malformedError ? (
        <Alert variant="warning" title="Tree integrity warning">
          {tree.malformedError}
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {activeFolderId !== 0 && segments.length > 1 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const parentSeg = segments[segments.length - 2];
                onNavigateBreadcrumb(parentSeg ? parentSeg.id : 0);
              }}
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Up
            </Button>
          ) : null}
          <FolderBreadcrumb segments={segments} onNavigate={onNavigateBreadcrumb} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-border bg-surface p-0.5">
            <IconButton
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              icon={<LayoutGrid className="h-4 w-4" aria-hidden="true" />}
            />
            <IconButton
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              icon={<List className="h-4 w-4" aria-hidden="true" />}
            />
          </div>

          {capabilities.canCreate ? (
            <Button
              type="button"
              size="sm"
              onClick={() => setCreateOpen(true)}
              leftIcon={<FolderPlus className="h-4 w-4" aria-hidden="true" />}
            >
              New Folder
            </Button>
          ) : null}

          {capabilities.canAddVideo ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAddVideoOpen(true)}
              leftIcon={<Video className="h-4 w-4" aria-hidden="true" />}
            >
              Add Video
            </Button>
          ) : null}
        </div>
      </div>

      <div className="max-w-xs">
        <Input
          type="search"
          aria-label="Search folders and videos"
          placeholder="Search folders and videos..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : error ? (
        <div className="space-y-3">
          <ErrorState message={normalizeApiError(error).message} onRetry={onRetry} />
          {activeFolderId !== 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigateBreadcrumb(0)}
            >
              Return to Root
            </Button>
          ) : null}
        </div>
      ) : filteredFolders.length === 0 && filteredVideos.length === 0 ? (
        <EmptyState
          title="This folder is empty"
          description={
            searchQuery.trim()
              ? 'No folders match your search.'
              : 'No subfolders or videos are present at this level.'
          }
        />
      ) : (
        <div className="space-y-6">
          {filteredFolders.length > 0 ? (
            viewMode === 'grid' ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFolders.map((folder) => {
                  const displayName = resolveFolderDisplayName(folder, classNamesById);
                  return (
                    <FolderCard
                      key={folder.id}
                      name={displayName}
                      {...(!hideFolderSubtitle && folder.className
                        ? { subtitle: folder.className }
                        : {})}
                      {...(folder.itemCount !== null ? { itemCount: folder.itemCount } : {})}
                      onOpen={() =>
                        onOpenFolder(
                          displayName === folder.name ? folder : { ...folder, name: displayName },
                        )
                      }
                      actions={renderFolderActions(folder, displayName)}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {filteredFolders.map((folder) => {
                  const displayName = resolveFolderDisplayName(folder, classNamesById);
                  return (
                    <FolderListItem
                      key={folder.id}
                      name={displayName}
                      {...(!hideFolderSubtitle && folder.className
                        ? { subtitle: folder.className }
                        : {})}
                      {...(folder.itemCount !== null ? { itemCount: folder.itemCount } : {})}
                      onOpen={() =>
                        onOpenFolder(
                          displayName === folder.name ? folder : { ...folder, name: displayName },
                        )
                      }
                      actions={renderFolderActions(folder, displayName)}
                    />
                  );
                })}
              </div>
            )
          ) : null}

          {filteredVideos.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Videos in Folder
              </h3>
              {viewMode === 'grid' ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredVideos.map((video) => (
                    <VideoCard
                      key={video.id}
                      title={video.title}
                      status={video.status}
                      thumbnailUrl={video.thumbnailUrl}
                      onPlay={() => setDetailsVideo(video)}
                      actions={renderVideoActions(video)}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredVideos.map((video) => (
                    <VideoListItem
                      key={video.id}
                      title={video.title}
                      status={video.status}
                      onPlay={() => setDetailsVideo(video)}
                      actions={renderVideoActions(video)}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      <CreateFolderDialog
        open={createOpen}
        schoolId={schoolId}
        owner={owner}
        parentFolderId={activeFolderId}
        parentFolderName={currentFolderName}
        onClose={() => setCreateOpen(false)}
      />

      <Dialog
        open={Boolean(detailsFolder)}
        onClose={() => setDetailsFolder(null)}
        title={
          detailsFolder ? resolveFolderDisplayName(detailsFolder, classNamesById) : 'Folder Details'
        }
        description="Read-only folder metadata."
        footer={
          <Button type="button" variant="outline" onClick={() => setDetailsFolder(null)}>
            Close
          </Button>
        }
      >
        {detailsFolder ? (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Folder ID</dt>
              <dd className="mt-0.5 font-medium text-foreground">{detailsFolder.id}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Owner</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {detailsFolder.owner ?? 'Not specified'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Class</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {detailsFolder.className ?? 'Unassigned'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Items</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {detailsFolder.itemCount !== null ? detailsFolder.itemCount : 'Unavailable'}
              </dd>
            </div>
          </dl>
        ) : null}
      </Dialog>

      <FolderRenameDialog
        folder={renameFolder}
        schoolId={schoolId}
        onClose={() => setRenameFolder(null)}
      />

      <MoveFolderDialog
        folder={moveFolder}
        schoolId={schoolId}
        owner={owner}
        onClose={() => setMoveFolder(null)}
      />

      <DeleteFolderDialog
        folder={deleteFolder}
        schoolId={schoolId}
        onClose={() => setDeleteFolder(null)}
      />

      <AddVideoDialog
        open={addVideoOpen}
        folderId={activeFolderId}
        folderName={currentFolderName}
        schoolId={schoolId}
        owner={owner}
        onClose={() => setAddVideoOpen(false)}
      />

      <VideoDetailsDialog
        video={detailsVideo}
        folderName={currentFolderName}
        onClose={() => setDetailsVideo(null)}
      />

      <EditVideoDialog
        video={editVideo}
        folderId={activeFolderId}
        schoolId={schoolId}
        onClose={() => setEditVideo(null)}
      />

      <MoveVideoDialog
        video={moveVideo}
        currentFolderId={activeFolderId}
        currentFolderName={currentFolderName}
        schoolId={schoolId}
        owner={owner}
        onClose={() => setMoveVideo(null)}
      />

      <DeleteVideoDialog
        video={deleteVideo}
        folderId={activeFolderId}
        folderName={currentFolderName}
        schoolId={schoolId}
        onClose={() => setDeleteVideo(null)}
      />

      <VideoMcqManagerDialog
        video={activeMcqVideo}
        schoolId={schoolId}
        capabilities={capabilities}
        onClose={() => setMcqVideo(null)}
      />

      <RequestDeleteFolderDialog
        open={Boolean(requestDeleteFolder)}
        folder={requestDeleteFolder}
        schoolId={schoolId}
        onClose={() => setRequestDeleteFolder(null)}
      />
    </div>
  );
}
