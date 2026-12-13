import { Building2, FolderKanban, GraduationCap, Layers, Users } from 'lucide-react';
import { ApiError } from '@/api/client/errorNormalizer';
import { useAuth } from '@/app/providers/AuthContext';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { Alert, Skeleton } from '@/components/ui/Feedback';
import { PageTitle } from '@/components/ui/Typography';
import { AdminAcademicOverview } from '@/features/admin/components/AdminAcademicOverview';
import { AdminDeleteRequestsSummary } from '@/features/admin/components/AdminDeleteRequestsSummary';
import { AdminStudentPreview } from '@/features/admin/components/AdminStudentPreview';
import { AdminTeacherPreview } from '@/features/admin/components/AdminTeacherPreview';
import { useAdminDashboardQueries } from '@/features/admin/useAdminQueries';
import { ContentSourceOverview } from '@/features/superadmin/components/ContentSourceOverview';

function toErrorMessage(error: unknown): string | null {
  if (!error) return null;
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Unable to load data.';
}

function renderMetricValue(
  isLoading: boolean,
  isError: boolean,
  value: number | null,
): React.ReactNode {
  if (isLoading) return <Skeleton className="mt-2 h-7 w-16" />;
  if (isError || value === null) {
    return <div className="mt-1 text-sm font-medium text-muted-foreground">Unavailable</div>;
  }
  return <div className="mt-1 text-2xl font-semibold text-foreground">{value}</div>;
}

export function AdminDashboardPage() {
  const { user, role, schoolId } = useAuth();
  const {
    studentsQuery,
    teachersQuery,
    classesQuery,
    sectionsQuery,
    contentGroupsQuery,
    deleteRequestsQuery,
  } = useAdminDashboardQueries();

  const rawSchoolName =
    user?.raw && typeof user.raw.school_name === 'string' && user.raw.school_name.trim().length > 0
      ? user.raw.school_name.trim()
      : null;

  const welcomeName = user?.name ?? user?.username ?? 'School Administrator';

  if (schoolId === null) {
    return (
      <div className="space-y-4">
        <PageTitle>Welcome, {welcomeName}</PageTitle>
        <Alert variant="warning" title="School context unavailable">
          Your authenticated profile did not include a valid school identifier. School-scoped
          operations cannot run without verified school ownership.
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <PageTitle>Welcome, {welcomeName}</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            School-scoped academic and content overview.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{rawSchoolName ?? `School #${schoolId}`}</span>
          </Badge>
          <Badge variant="outline">Role: {role ?? 'admin'}</Badge>
        </div>
      </div>

      {/* Academic KPI Summary Cards (strictly from real responses; never fabricated zeros) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Students</div>
              {renderMetricValue(
                studentsQuery.isLoading,
                studentsQuery.isError,
                studentsQuery.data?.totalStudents ?? null,
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Teachers</div>
              {renderMetricValue(
                teachersQuery.isLoading,
                teachersQuery.isError,
                teachersQuery.data?.totalTeachers ?? null,
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Classes</div>
              {renderMetricValue(
                classesQuery.isLoading,
                classesQuery.isError,
                classesQuery.data?.totalClasses ?? null,
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Sections</div>
              {renderMetricValue(
                sectionsQuery.isLoading,
                sectionsQuery.isError,
                sectionsQuery.data?.totalSections ?? null,
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FolderKanban className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>
      </div>

      <AdminAcademicOverview
        classes={classesQuery.data?.classes ?? []}
        classesLoading={classesQuery.isLoading}
        classesError={toErrorMessage(classesQuery.error)}
        onRetryClasses={() => void classesQuery.refetch()}
        sections={sectionsQuery.data?.sections ?? []}
        sectionsLoading={sectionsQuery.isLoading}
        sectionsError={toErrorMessage(sectionsQuery.error)}
        onRetrySections={() => void sectionsQuery.refetch()}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminTeacherPreview
          teachers={teachersQuery.data?.teachers ?? []}
          isLoading={teachersQuery.isLoading}
          errorMessage={toErrorMessage(teachersQuery.error)}
          onRetry={() => void teachersQuery.refetch()}
        />
        <AdminDeleteRequestsSummary
          requests={deleteRequestsQuery.data?.requests ?? []}
          pendingCount={deleteRequestsQuery.data?.pendingCount ?? null}
          isLoading={deleteRequestsQuery.isLoading}
          errorMessage={toErrorMessage(deleteRequestsQuery.error)}
          onRetry={() => void deleteRequestsQuery.refetch()}
        />
      </div>

      <AdminStudentPreview
        students={studentsQuery.data?.students ?? []}
        isLoading={studentsQuery.isLoading}
        errorMessage={toErrorMessage(studentsQuery.error)}
        onRetry={() => void studentsQuery.refetch()}
      />

      <ContentSourceOverview
        groups={contentGroupsQuery.data?.groups ?? []}
        isLoading={contentGroupsQuery.isLoading}
        errorMessage={toErrorMessage(contentGroupsQuery.error)}
        onRetry={() => void contentGroupsQuery.refetch()}
      />
    </div>
  );
}
