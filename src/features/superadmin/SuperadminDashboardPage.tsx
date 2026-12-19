import { Building2, FolderTree, Layers, Library, Plus, Video } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '@/api/client/errorNormalizer';
import { useAuth } from '@/app/providers/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/DataDisplay';
import { Skeleton } from '@/components/ui/Feedback';
import { PageTitle } from '@/components/ui/Typography';
import { ContentSourceOverview } from '@/features/superadmin/components/ContentSourceOverview';
import { SchoolContextSelector } from '@/features/superadmin/components/SchoolContextSelector';
import { SchoolDirectoryPreview } from '@/features/superadmin/components/SchoolDirectoryPreview';
import { SchoolOnboardingDialog } from '@/features/superadmin/components/SchoolOnboardingDialog';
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
  const [onboardOpen, setOnboardOpen] = useState(false);

  const schoolsQuery = useSuperadminSchoolsQuery();
  const contentGroupsQuery = useSuperadminContentGroupsQuery(schoolContext.activeSchoolId);

  const schools = useMemo(() => schoolsQuery.data?.schools ?? [], [schoolsQuery.data?.schools]);
  const totalSchools = schoolsQuery.data?.totalSchools ?? null;
  const groups = useMemo(
    () => contentGroupsQuery.data?.groups ?? [],
    [contentGroupsQuery.data?.groups],
  );

  const verifiedFolders = useMemo(() => {
    const counts = groups.map((g) => g.folderCount).filter((c): c is number => c !== null);
    if (counts.length === 0) return null;
    return counts.reduce((sum, val) => sum + val, 0);
  }, [groups]);

  const verifiedVideos = useMemo(() => {
    const counts = groups.map((g) => g.videoCount).filter((c): c is number => c !== null);
    if (counts.length === 0) return null;
    return counts.reduce((sum, val) => sum + val, 0);
  }, [groups]);

  const welcomeName = user?.name ?? user?.username ?? 'Superadmin';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <PageTitle>Welcome, {welcomeName}</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Multi-school administration, content library governance, and access oversight.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            onClick={() => setOnboardOpen(true)}
          >
            Add School
          </Button>
          <Link
            to="/superadmin/library"
            className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted"
          >
            <Library className="h-4 w-4 text-[var(--sa-teal)]" aria-hidden="true" />
            <span>Manage Master Library</span>
          </Link>
        </div>
      </div>

      {/* Compact KPI Cards (strictly from real API responses; never fabricated) */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between gap-3 pt-4">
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
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3 pt-4">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Content Sources</div>
              {contentGroupsQuery.isLoading ? (
                <Skeleton className="mt-2 h-7 w-16" />
              ) : contentGroupsQuery.isError ? (
                <div className="mt-1 text-2xl font-semibold text-foreground">—</div>
              ) : (
                <div className="mt-1 text-2xl font-semibold text-foreground">{groups.length}</div>
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/10 text-[var(--sa-teal)]">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3 pt-4">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Verified Folders</div>
              {contentGroupsQuery.isLoading ? (
                <Skeleton className="mt-2 h-7 w-16" />
              ) : contentGroupsQuery.isError ? (
                <div className="mt-1 text-2xl font-semibold text-foreground">—</div>
              ) : (
                <div className="mt-1 text-2xl font-semibold text-foreground">
                  {verifiedFolders !== null ? verifiedFolders : '—'}
                </div>
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FolderTree className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between gap-3 pt-4">
            <div>
              <div className="text-xs font-medium text-muted-foreground">Verified Videos</div>
              {contentGroupsQuery.isLoading ? (
                <Skeleton className="mt-2 h-7 w-16" />
              ) : contentGroupsQuery.isError ? (
                <div className="mt-1 text-2xl font-semibold text-foreground">—</div>
              ) : (
                <div className="mt-1 text-2xl font-semibold text-foreground">
                  {verifiedVideos !== null ? verifiedVideos : '—'}
                </div>
              )}
            </div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/10 text-[var(--sa-teal)]">
              <Video className="h-5 w-5" aria-hidden="true" />
            </span>
          </CardContent>
        </Card>
      </div>

      <SchoolContextSelector schools={schools} isLoading={schoolsQuery.isLoading} />

      <ContentSourceOverview
        groups={groups}
        schools={schools}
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

      <SchoolOnboardingDialog open={onboardOpen} onClose={() => setOnboardOpen(false)} />
    </div>
  );
}
