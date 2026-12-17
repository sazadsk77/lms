import { BookOpen, LayoutGrid, List, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { StudentLearningFolder } from '@/api/contracts/studentLearning';
import { FolderListItem, VideoCard, VideoListItem } from '@/components/learning/CatalogComponents';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Input';
import {
  useStudentIdentity,
  useStudentLearningHomeQuery,
} from '@/features/student/hooks/useStudentLearningQueries';
import { StudentSubjectCard } from '@/features/student/themes/StudentSubjectCard';
import { useStudentTheme } from '@/features/student/themes/studentThemeContext';
import { cn } from '@/utils/cn';

type ViewMode = 'grid' | 'list';

function formatSourceSubtitle(folder: StudentLearningFolder): string {
  const labels = folder.sources.map((s) =>
    s === 'assigned_class' ? 'Assigned Class' : s === 'enrolled' ? 'Enrolled' : 'Shared',
  );
  return labels.join(' • ');
}

export function StudentLearningPage() {
  const navigate = useNavigate();
  const identity = useStudentIdentity();
  const { theme } = useStudentTheme();
  const learningQuery = useStudentLearningHomeQuery(Boolean(identity));
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const query = search.trim().toLowerCase();

  const assignedFolders = useMemo(() => {
    const list = learningQuery.data?.assignedClassFolders ?? [];
    if (!query) return list;
    return list.filter((f) => f.name.toLowerCase().includes(query));
  }, [learningQuery.data, query]);

  const enrolledFolders = useMemo(() => {
    const list = learningQuery.data?.enrolledFolders ?? [];
    if (!query) return list;
    return list.filter((f) => f.name.toLowerCase().includes(query));
  }, [learningQuery.data, query]);

  const topLevelVideos = useMemo(() => {
    const list = learningQuery.data?.topLevelVideos ?? [];
    if (!query) return list;
    return list.filter((v) => v.title.toLowerCase().includes(query));
  }, [learningQuery.data, query]);

  if (!identity) {
    return (
      <ErrorState
        title="Student Identity Unavailable"
        message="Please sign in again with a valid Student account to browse your learning content."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className={cn('tracking-tight text-foreground', theme.headingScaleClass)}>
            My Learning
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Explore your subjects, enrolled courses, and video lessons.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-border bg-surface-muted p-0.5">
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
      </div>

      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search subjects, folders, or videos…"
          aria-label="Filter learning content"
          className="pl-9"
        />
      </div>

      {learningQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading learning">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : learningQuery.isError ? (
        <ErrorState
          title="Unable to Load Learning Content"
          message={normalizeApiError(learningQuery.error).message}
          onRetry={() => void learningQuery.refetch()}
        />
      ) : assignedFolders.length === 0 &&
        enrolledFolders.length === 0 &&
        topLevelVideos.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-8 w-8 text-muted-foreground" />}
          title="No Learning Content Available"
          description={
            query
              ? 'No authorized folders or videos match your search filter.'
              : 'You do not have any assigned class folders or enrolled courses yet.'
          }
        />
      ) : (
        <div className="space-y-8">
          {assignedFolders.length > 0 ? (
            <section className="space-y-3" aria-labelledby="assigned-class-heading">
              <div className="flex items-center gap-2">
                <h2 id="assigned-class-heading" className="text-lg font-semibold text-foreground">
                  My Subjects
                </h2>
              </div>

              {viewMode === 'grid' ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {assignedFolders.map((folder, index) => (
                    <StudentSubjectCard
                      key={`assigned-${folder.id}`}
                      folder={folder}
                      index={index}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {assignedFolders.map((folder) => (
                    <FolderListItem
                      key={`assigned-${folder.id}`}
                      name={folder.name}
                      subtitle={formatSourceSubtitle(folder)}
                      onOpen={() =>
                        navigate(`/student/learning/folders/${folder.id}`, {
                          state: { folderName: folder.name },
                        })
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {enrolledFolders.length > 0 ? (
            <section className="space-y-3" aria-labelledby="enrolled-folders-heading">
              <h2 id="enrolled-folders-heading" className="text-lg font-semibold text-foreground">
                Enrolled Courses
              </h2>
              {viewMode === 'grid' ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {enrolledFolders.map((folder, index) => (
                    <StudentSubjectCard
                      key={`enrolled-${folder.id}`}
                      folder={folder}
                      index={index}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {enrolledFolders.map((folder) => (
                    <FolderListItem
                      key={`enrolled-${folder.id}`}
                      name={folder.name}
                      subtitle={formatSourceSubtitle(folder)}
                      onOpen={() =>
                        navigate(`/student/learning/folders/${folder.id}`, {
                          state: { folderName: folder.name },
                        })
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {topLevelVideos.length > 0 ? (
            <section className="space-y-3" aria-labelledby="top-videos-heading">
              <h2 id="top-videos-heading" className="text-lg font-semibold text-foreground">
                Video Lessons
              </h2>
              {viewMode === 'grid' ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {topLevelVideos.map((video) => (
                    <VideoCard
                      key={video.id}
                      title={video.title}
                      status="published"
                      hideStatusBadge
                      {...(video.thumbnailUrl ? { thumbnailUrl: video.thumbnailUrl } : {})}
                      onPlay={() =>
                        navigate(
                          `/student/learning/videos/${video.id}?folder_id=${video.folderId ?? 0}`,
                        )
                      }
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {topLevelVideos.map((video) => (
                    <VideoListItem
                      key={video.id}
                      title={video.title}
                      status="published"
                      hideStatusBadge
                      onPlay={() =>
                        navigate(
                          `/student/learning/videos/${video.id}?folder_id=${video.folderId ?? 0}`,
                        )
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
