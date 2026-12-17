import { ArrowLeft, FolderOpen, LayoutGrid, List, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { extractPublishedChildFoldersAndVideos } from '@/api/contracts/studentLearning';
import {
  FolderBreadcrumb,
  FolderListItem,
  VideoCard,
  VideoListItem,
} from '@/components/learning/CatalogComponents';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import {
  useStudentFolderAccessQuery,
  useStudentFolderTreeQuery,
  useStudentIdentity,
  useStudentLearningHomeQuery,
} from '@/features/student/hooks/useStudentLearningQueries';
import { StudentChapterCard } from '@/features/student/themes/StudentChapterCard';
import { useStudentTheme } from '@/features/student/themes/studentThemeContext';
import { cn } from '@/utils/cn';

type ViewMode = 'grid' | 'list';

export function StudentFolderPage() {
  const { folderId: rawFolderId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const identity = useStudentIdentity();
  const { theme } = useStudentTheme();
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const parsedId = Number(rawFolderId);
  const folderId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

  const accessQuery = useStudentFolderAccessQuery(folderId, Boolean(identity && folderId));
  const accessAllowed = accessQuery.data?.allowed === true;
  const homeQuery = useStudentLearningHomeQuery(Boolean(identity));

  const treeQuery = useStudentFolderTreeQuery(
    folderId,
    accessAllowed,
    Boolean(identity && folderId),
  );

  if (!identity || !folderId) {
    return (
      <ErrorState
        title="Invalid Folder Request"
        message="A valid student session and folder identifier are required."
      />
    );
  }

  // Never render protected content while access validation is unresolved
  if (accessQuery.isLoading || accessQuery.isFetching) {
    return (
      <div className="space-y-4" aria-label="Validating folder access">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!accessAllowed) {
    if (accessQuery.data?.isError) {
      return (
        <ErrorState
          title="Unable to Verify Folder Access"
          message={accessQuery.data.reason ?? 'A network or server error prevented verification.'}
          onRetry={() => void accessQuery.refetch()}
        />
      );
    }
    return (
      <div className="space-y-4">
        <EmptyState
          icon={<ShieldAlert className="h-8 w-8 text-destructive" />}
          title="Folder Access Denied"
          description={
            accessQuery.data?.reason ??
            'You are not authorized to access this folder or access could not be verified.'
          }
          action={
            <Link
              to="/student/learning"
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Back to My Learning
            </Link>
          }
        />
      </div>
    );
  }

  const tree = treeQuery.data;
  const filtered = tree ? extractPublishedChildFoldersAndVideos(tree) : { folders: [], videos: [] };

  const routeFolderName =
    typeof (location.state as { folderName?: unknown } | null)?.folderName === 'string'
      ? ((location.state as { folderName?: string }).folderName ?? '').trim()
      : '';
  const homeCachedFolderName =
    homeQuery.data?.allFolders.find((f) => f.id === folderId)?.name ?? '';

  const currentFolderName =
    tree?.breadcrumbs && tree.breadcrumbs.length > 0
      ? tree.breadcrumbs[tree.breadcrumbs.length - 1]!.name
      : homeCachedFolderName || routeFolderName || 'Lesson Folder';

  const breadcrumbSegments = [
    { id: 0, name: 'My Learning' },
    ...(tree?.breadcrumbs && tree.breadcrumbs.length > 0
      ? tree.breadcrumbs.map((seg) => ({ id: seg.id, name: seg.name }))
      : [{ id: folderId, name: currentFolderName }]),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Link
              to="/student/learning"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              My Learning
            </Link>
          </div>
          <FolderBreadcrumb
            segments={breadcrumbSegments}
            onNavigate={(targetId) => {
              if (targetId === 0) {
                navigate('/student/learning');
              } else {
                navigate(`/student/learning/folders/${targetId}`);
              }
            }}
          />
          <h1 className={cn('tracking-tight text-foreground', theme.headingScaleClass)}>
            {currentFolderName}
          </h1>
        </div>

        <div className="inline-flex rounded-md border border-border bg-surface-muted p-0.5 self-start">
          <Button
            type="button"
            size="sm"
            variant={viewMode === 'grid' ? 'primary' : 'ghost'}
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant={viewMode === 'list' ? 'primary' : 'ghost'}
            onClick={() => setViewMode('list')}
            aria-label="List view"
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {treeQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading folder">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : treeQuery.isError ? (
        <ErrorState
          title="Unable to Load Folder Contents"
          message={normalizeApiError(treeQuery.error).message}
          onRetry={() => void treeQuery.refetch()}
        />
      ) : filtered.folders.length === 0 && filtered.videos.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-8 w-8 text-muted-foreground" />}
          title="No Published Content"
          description="This folder does not contain any subfolders or published video lessons yet."
        />
      ) : (
        <div className="space-y-6">
          {filtered.folders.length > 0 ? (
            <section className="space-y-3" aria-labelledby="subfolders-heading">
              <h2 id="subfolders-heading" className="text-base font-semibold text-foreground">
                Chapters &amp; Folders
              </h2>
              {viewMode === 'grid' ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.folders.map((sub, index) => (
                    <StudentChapterCard key={sub.id} folder={sub} index={index} />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {filtered.folders.map((sub) => (
                    <FolderListItem
                      key={sub.id}
                      name={sub.name}
                      showChevron
                      onOpen={() =>
                        navigate(`/student/learning/folders/${sub.id}`, {
                          state: { folderName: sub.name },
                        })
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {filtered.videos.length > 0 ? (
            <section className="space-y-3" aria-labelledby="lessons-heading">
              <h2 id="lessons-heading" className="text-base font-semibold text-foreground">
                Video Lessons
              </h2>
              {viewMode === 'grid' ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.videos.map((video) => (
                    <VideoCard
                      key={video.id}
                      title={video.title}
                      status="published"
                      hideStatusBadge
                      {...(video.thumbnailUrl ? { thumbnailUrl: video.thumbnailUrl } : {})}
                      onPlay={() =>
                        navigate(`/student/learning/videos/${video.id}?folder_id=${folderId}`)
                      }
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {filtered.videos.map((video) => (
                    <VideoListItem
                      key={video.id}
                      title={video.title}
                      status="published"
                      hideStatusBadge
                      onPlay={() =>
                        navigate(`/student/learning/videos/${video.id}?folder_id=${folderId}`)
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
