import { FolderKanban } from 'lucide-react';
import type { AdminDeleteRequestPreview } from '@/api/contracts/admin';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';

interface AdminDeleteRequestsSummaryProps {
  requests: readonly AdminDeleteRequestPreview[];
  pendingCount: number | null;
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
}

export function AdminDeleteRequestsSummary({
  requests,
  pendingCount,
  isLoading,
  errorMessage,
  onRetry,
}: AdminDeleteRequestsSummaryProps) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <div>
          <CardTitle>Pending Folder Deletion Requests</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Read-only summary from{' '}
            <code className="rounded bg-surface-muted px-1">list_delete_requests</code>. Approval
            and rejection actions belong to Phase 10.
          </p>
        </div>
        <Badge variant={pendingCount && pendingCount > 0 ? 'warning' : 'outline'}>
          {isLoading ? 'Loading...' : pendingCount !== null ? `${pendingCount} pending` : '—'}
        </Badge>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : errorMessage ? (
          <ErrorState
            title="Unable to load deletion requests"
            message={errorMessage}
            onRetry={onRetry}
          />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
            title="No pending requests"
            description="There are no folder deletion requests for this school."
          />
        ) : (
          <ul className="divide-y divide-border">
            {requests.slice(0, 5).map((req) => (
              <li key={req.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-medium text-foreground">{req.folderName}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {[req.teacherName ? `By ${req.teacherName}` : null, req.reason]
                      .filter(Boolean)
                      .join(' — ') || 'No reason provided'}
                  </div>
                </div>
                {req.status ? <Badge variant="warning">{req.status}</Badge> : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
