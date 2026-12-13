import { ApiError } from '@/api/client/errorNormalizer';
import { Badge } from '@/components/ui/DataDisplay';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { useSuperadminSchoolDetailQuery } from '@/features/superadmin/useSuperadminQueries';

interface SchoolDetailDialogProps {
  schoolId: number | null;
  onClose: () => void;
}

export function SchoolDetailDialog({ schoolId, onClose }: SchoolDetailDialogProps) {
  const query = useSuperadminSchoolDetailQuery(schoolId);
  const school = query.data ?? null;

  const errorMessage =
    query.error instanceof ApiError
      ? query.error.message
      : query.error instanceof Error
        ? query.error.message
        : null;

  return (
    <Dialog
      open={schoolId !== null}
      onClose={onClose}
      title={school ? school.schoolName : 'School Details'}
      description="Live school details retrieved from GET /school_onboard.php?school_id=..."
    >
      {query.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-5 w-64" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : errorMessage ? (
        <ErrorState
          title="Unable to load school details"
          message={errorMessage}
          onRetry={() => void query.refetch()}
        />
      ) : !school ? (
        <EmptyState
          title="School not found"
          description="No record was returned for the selected school identifier."
        />
      ) : (
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">School ID</dt>
            <dd className="font-medium text-foreground">{school.id}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Shortcode</dt>
            <dd className="font-medium text-foreground">{school.shortcode ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Administrator / Managed By</dt>
            <dd className="font-medium text-foreground">{school.managedBy ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Registered Mobile</dt>
            <dd className="font-medium text-foreground">{school.mobileNo ?? '—'}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted-foreground">Address</dt>
            <dd className="font-medium text-foreground">{school.address ?? '—'}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-muted-foreground">Superadmin Master Library Access</dt>
            <dd className="mt-1">
              {school.includeSuperadminContent === true ? (
                <Badge variant="success">Enabled</Badge>
              ) : school.includeSuperadminContent === false ? (
                <Badge variant="outline">Disabled</Badge>
              ) : (
                <span className="text-muted-foreground">Not reported</span>
              )}
            </dd>
          </div>
        </dl>
      )}
    </Dialog>
  );
}
