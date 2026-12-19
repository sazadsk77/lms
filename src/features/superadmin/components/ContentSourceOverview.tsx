import { FolderTree, Layers, Video } from 'lucide-react';
import type { ContentGroupSummary, SchoolSummary } from '@/api/contracts/superadmin';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';

interface ContentSourceOverviewProps {
  groups: readonly ContentGroupSummary[];
  schools?: readonly SchoolSummary[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
}

export function ContentSourceOverview({
  groups,
  schools = [],
  isLoading,
  errorMessage,
  onRetry,
}: ContentSourceOverviewProps) {
  const resolveGroupTitle = (group: ContentGroupSummary): string => {
    if (group.schoolId !== null) {
      const matched = schools.find((s) => s.id === group.schoolId);
      if (matched) return matched.schoolName;
    }
    if (group.ownerType === 'Superadmin' && /^content group \d+$/i.test(group.name)) {
      return 'Master Library';
    }
    if (/^content group \d+$/i.test(group.name)) {
      return group.owner ?? 'Content Source';
    }
    return group.name;
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Content Sources</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Master Library and school-owned content repositories.
          </p>
        </div>
        <Badge variant="outline">
          {isLoading
            ? 'Loading...'
            : `${groups.length} ${groups.length === 1 ? 'source' : 'sources'}`}
        </Badge>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : errorMessage ? (
          <ErrorState
            title="Unable to load content sources"
            message={errorMessage}
            onRetry={onRetry}
          />
        ) : groups.length === 0 ? (
          <EmptyState
            icon={<Layers className="h-6 w-6" aria-hidden="true" />}
            title="No content sources available"
            description="No content repositories were returned for the selected scope."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => {
              const title = resolveGroupTitle(group);
              return (
                <div
                  key={group.key}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface-muted/40 p-4 transition-colors hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-foreground">{title}</div>
                      {group.owner && group.owner !== title ? (
                        <div className="truncate text-xs text-muted-foreground">{group.owner}</div>
                      ) : null}
                    </div>
                    <Badge
                      variant={
                        group.ownerType === 'Superadmin'
                          ? 'primary'
                          : group.ownerType === 'School'
                            ? 'secondary'
                            : 'outline'
                      }
                    >
                      {group.ownerType === 'Superadmin' ? 'Shared' : group.ownerType}
                    </Badge>
                  </div>

                  {group.folderCount !== null || group.videoCount !== null ? (
                    <div className="flex flex-wrap gap-4 border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
                      {group.folderCount !== null ? (
                        <span className="inline-flex items-center gap-1.5">
                          <FolderTree className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          <span>{group.folderCount} folders</span>
                        </span>
                      ) : null}
                      {group.videoCount !== null ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Video className="h-3.5 w-3.5 text-[var(--sa-teal)]" aria-hidden="true" />
                          <span>{group.videoCount} videos</span>
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
