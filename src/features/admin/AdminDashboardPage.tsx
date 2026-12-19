import {
  ArrowRight,
  Building2,
  CalendarDays,
  FolderKanban,
  GraduationCap,
  Layers,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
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
  const { user, schoolId } = useAuth();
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

  const classesList = classesQuery.data?.classes ?? [];
  const sectionsList = sectionsQuery.data?.sections ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <PageTitle>Welcome, {welcomeName}</PageTitle>
            {rawSchoolName ? (
              <Badge variant="primary">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{rawSchoolName}</span>
              </Badge>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            Manage students, teachers, classes, content library, and schedules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/students"
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary-hover"
          >
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Students</span>
          </Link>
          <Link
            to="/admin/teachers"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            <Users className="h-3.5 w-3.5 text-[var(--admin-teal)]" aria-hidden="true" />
            <span>Teachers</span>
          </Link>
          <Link
            to="/admin/classes"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            <Layers className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Classes</span>
          </Link>
          <Link
            to="/admin/timetable"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            <CalendarDays className="h-3.5 w-3.5 text-[var(--admin-teal)]" aria-hidden="true" />
            <span>Timetable</span>
          </Link>
        </div>
      </div>

      {/* Academic KPI Summary Cards (strictly from real responses; never fabricated) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between gap-3 pt-4">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Students</div>
              {renderMetricValue(
                studentsQuery.isLoading,
                studentsQuery.isError,
                studentsQuery.data?.totalStudents ?? null,
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3 pt-4">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Teachers</div>
              {renderMetricValue(
                teachersQuery.isLoading,
                teachersQuery.isError,
                teachersQuery.data?.totalTeachers ?? null,
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/10 text-[var(--admin-teal)]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3 pt-4">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Classes</div>
              {renderMetricValue(
                classesQuery.isLoading,
                classesQuery.isError,
                classesQuery.data?.totalClasses ?? null,
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3 pt-4">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Sections</div>
              {renderMetricValue(
                sectionsQuery.isLoading,
                sectionsQuery.isError,
                sectionsQuery.data?.totalSections ?? null,
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/10 text-[var(--admin-teal)]">
              <FolderKanban className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Timetable Quick Preview */}
      <Card>
        <CardContent className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-[var(--admin-teal)]">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-sm font-semibold text-foreground">Class Timetable</div>
              <p className="text-xs text-muted-foreground">
                {classesList.length > 0
                  ? `${classesList.length} class(es) and ${sectionsList.length} section(s) ready for daily and weekly scheduling.`
                  : 'Configure periods and assign teachers to daily and weekly class schedules.'}
              </p>
            </div>
          </div>
          <Link
            to="/admin/timetable"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <span>Open Timetable</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardContent>
      </Card>

      <AdminAcademicOverview
        classes={classesList}
        classesLoading={classesQuery.isLoading}
        classesError={toErrorMessage(classesQuery.error)}
        onRetryClasses={() => void classesQuery.refetch()}
        sections={sectionsList}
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
