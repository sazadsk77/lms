import { Building2, Globe, Layers } from 'lucide-react';
import { ApiError } from '@/api/client/errorNormalizer';
import { useAuth } from '@/app/providers/AuthContext';
import { Card, CardContent } from '@/components/ui/DataDisplay';
import { Skeleton } from '@/components/ui/Feedback';
import { PageTitle } from '@/components/ui/Typography';
import { ContentSourceOverview } from '@/features/superadmin/components/ContentSourceOverview';
import { SchoolContextSelector } from '@/features/superadmin/components/SchoolContextSelector';
import { SchoolDirectoryPreview } from '@/features/superadmin/components/SchoolDirectoryPreview';
import {
  useSuperadminContentGroupsQuery,
  useSuperadminSchoolsQuery,
} from '@/features/superadmin/useSuperadminQueries';

function toErrorMessage(error: unknown): string | null {
  if (!error) return null;
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Unable to load data.';
}

export function SuperadminDashboardPage() {
  const { user, schoolContext } = useAuth();

  const schoolsQuery = useSuperadminSchoolsQuery();
  const contentGroupsQuery = useSuperadminContentGroupsQuery(schoolContext.activeSchoolId);

  const schools = schoolsQuery.data?.schools ?? [];
  const totalSchools = schoolsQuery.data?.totalSchools ?? null;
  const groups = contentGroupsQuery.data?.groups ?? [];

  const activeSchool =
    schoolContext.activeSchoolId !== null
      ? (schools.find((s) => s.id === schoolContext.activeSchoolId) ?? null)
      : null;

  const welcomeName = user?.name ?? user?.username ?? 'Superadmin';

  return (
    <div className="space-y-6">
      <div>
        <PageTitle>Welcome, {welcomeName}</PageTitle>
        <p className="mt-1 text-sm text-muted-foreground">
          Platform governance overview powered by verified Superadmin read endpoints.
        </p>
      </div>

      {/* KPI Summary Cards (strictly from real API responses; never fabricated) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Registered Schools</div>
              {schoolsQuery.isLoading ? (
                <Skeleton className="mt-2 h-7 w-16" />
              ) : (
                <div className="mt-1 text-2xl font-semibold text-foreground">
                  {totalSchools !== null ? totalSchools : '—'}
                </div>
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Content Source Groups</div>
              {contentGroupsQuery.isLoading ? (
                <Skeleton className="mt-2 h-7 w-16" />
              ) : contentGroupsQuery.isError ? (
                <div className="mt-1 text-2xl font-semibold text-foreground">—</div>
              ) : (
                <div className="mt-1 text-2xl font-semibold text-foreground">{groups.length}</div>
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 lg:col-span-1">
          <CardContent className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-medium text-muted-foreground">Active Context</div>
              <div className="mt-1 truncate text-lg font-semibold text-foreground">
                {activeSchool ? activeSchool.schoolName : 'Platform-wide'}
              </div>
            </div>
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Globe className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>
      </div>

      <SchoolContextSelector schools={schools} isLoading={schoolsQuery.isLoading} />

      <ContentSourceOverview
        groups={groups}
        isLoading={contentGroupsQuery.isLoading}
        errorMessage={toErrorMessage(contentGroupsQuery.error)}
        onRetry={() => void contentGroupsQuery.refetch()}
      />

      <SchoolDirectoryPreview
        schools={schools}
        isLoading={schoolsQuery.isLoading}
        errorMessage={toErrorMessage(schoolsQuery.error)}
        onRetry={() => void schoolsQuery.refetch()}
      />
    </div>
  );
}
