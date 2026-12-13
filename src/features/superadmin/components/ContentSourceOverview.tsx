import { Layers } from 'lucide-react';
import type { ContentGroupSummary } from '@/api/contracts/superadmin';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';

interface ContentSourceOverviewProps {
  groups: readonly ContentGroupSummary[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
}

export function ContentSourceOverview({
  groups,
  isLoading,
  errorMessage,
  onRetry,
}: ContentSourceOverviewProps) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Content Source Groups</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Authorized content sources returned by{' '}
            <code className="rounded bg-surface-muted px-1">get_content_groups</code>.
          </p>
        </div>
        <Badge variant="outline">{isLoading ? 'Loading...' : `${groups.length} groups`}</Badge>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : errorMessage ? (
          <ErrorState
            title="Unable to load content groups"
            message={errorMessage}
            onRetry={onRetry}
          />
        ) : groups.length === 0 ? (
          <EmptyState
            icon={<Layers className="h-6 w-6" aria-hidden="true" />}
            title="No content groups returned"
            description="No content source groups are available for the selected scope."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => (
              <div
                key={group.key}
                className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-surface-muted/40 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-foreground">
                      {group.name}
                    </div>
                    {group.owner ? (
                      <div className="truncate text-xs text-muted-foreground">
                        Owner: {group.owner}
                      </div>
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
                    {group.ownerType}
                  </Badge>
                </div>

                {group.folderCount !== null || group.videoCount !== null ? (
                  <div className="flex flex-wrap gap-3 pt-1 text-xs text-muted-foreground">
                    {group.folderCount !== null ? <span>Folders: {group.folderCount}</span> : null}
                    {group.videoCount !== null ? <span>Videos: {group.videoCount}</span> : null}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
