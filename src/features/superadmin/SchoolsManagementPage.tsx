import {
  Building2,
  CheckCircle2,
  Eye,
  KeyRound,
  Layers,
  LayoutGrid,
  List,
  Pencil,
  Phone,
  Plus,
  User,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ApiError } from '@/api/client/errorNormalizer';
import type { SchoolSummary } from '@/api/contracts/superadmin';
import { useAuth } from '@/app/providers/AuthContext';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/SelectionControls';
import { PageTitle } from '@/components/ui/Typography';
import { SchoolContextSelector } from '@/features/superadmin/components/SchoolContextSelector';
import { SchoolDetailDialog } from '@/features/superadmin/components/SchoolDetailDialog';
import { SchoolEditDialog } from '@/features/superadmin/components/SchoolEditDialog';
import { SchoolOnboardingDialog } from '@/features/superadmin/components/SchoolOnboardingDialog';
import { SchoolPasswordResetDialog } from '@/features/superadmin/components/SchoolPasswordResetDialog';
import { SharedContentDialog } from '@/features/superadmin/components/SharedContentDialog';
import { useSuperadminSchoolsQuery } from '@/features/superadmin/useSuperadminQueries';
import { cn } from '@/utils/cn';

const COLUMNS: readonly DataTableColumn<SchoolSummary>[] = [
  {
    key: 'schoolName',
    header: 'School Name',
    sortable: true,
    sortValue: (row) => row.schoolName,
    render: (row) => <span className="font-medium text-foreground">{row.schoolName}</span>,
  },
  {
    key: 'shortcode',
    header: 'Shortcode',
    sortable: true,
    sortValue: (row) => row.shortcode ?? '',
    render: (row) =>
      row.shortcode ? (
        <code className="rounded bg-surface-muted px-1.5 py-0.5 text-xs">{row.shortcode}</code>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    key: 'managedBy',
    header: 'Administrator',
    render: (row) => row.managedBy ?? <span className="text-muted-foreground">—</span>,
  },
  {
    key: 'mobileNo',
    header: 'Mobile',
    render: (row) => row.mobileNo ?? <span className="text-muted-foreground">—</span>,
  },
  {
    key: 'sharedContent',
    header: 'Master Library',
    render: (row) =>
      row.includeSuperadminContent === true ? (
        <Badge variant="success">Enabled</Badge>
      ) : row.includeSuperadminContent === false ? (
        <Badge variant="outline">Disabled</Badge>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
];

export function SchoolsManagementPage() {
  const { schoolContext, setSuperadminSchoolContext } = useAuth();
  const schoolsQuery = useSuperadminSchoolsQuery();
  const schools = useMemo(() => schoolsQuery.data?.schools ?? [], [schoolsQuery.data?.schools]);

  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [sharedFilter, setSharedFilter] = useState<'all' | 'enabled' | 'disabled'>('all');

  const [onboardOpen, setOnboardOpen] = useState(false);
  const [detailSchoolId, setDetailSchoolId] = useState<number | null>(null);
  const [editSchool, setEditSchool] = useState<SchoolSummary | null>(null);
  const [resetPasswordSchool, setResetPasswordSchool] = useState<SchoolSummary | null>(null);
  const [sharedContentSchool, setSharedContentSchool] = useState<SchoolSummary | null>(null);

  const errorMessage =
    schoolsQuery.error instanceof ApiError
      ? schoolsQuery.error.message
      : schoolsQuery.error instanceof Error
        ? schoolsQuery.error.message
        : null;

  const filteredSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schools.filter((school) => {
      if (sharedFilter === 'enabled' && school.includeSuperadminContent !== true) return false;
      if (sharedFilter === 'disabled' && school.includeSuperadminContent !== false) return false;
      if (!q) return true;
      return (
        school.schoolName.toLowerCase().includes(q) ||
        (school.shortcode?.toLowerCase().includes(q) ?? false) ||
        (school.managedBy?.toLowerCase().includes(q) ?? false) ||
        (school.mobileNo?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [schools, searchQuery, sharedFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <PageTitle>Schools</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage registered schools, administrator credentials, and Master Library access.
          </p>
        </div>
        <Button
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          onClick={() => setOnboardOpen(true)}
        >
          Add School
        </Button>
      </div>

      <SchoolContextSelector schools={schools} isLoading={schoolsQuery.isLoading} />

      <Card>
        <CardContent className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
            <div>
              <label
                htmlFor="schools-search-input"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                Search Schools
              </label>
              <Input
                id="schools-search-input"
                type="search"
                placeholder="Search by name, shortcode, or administrator..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="schools-shared-filter"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                Master Library Access
              </label>
              <Select
                id="schools-shared-filter"
                value={sharedFilter}
                onChange={(e) => setSharedFilter(e.target.value as 'all' | 'enabled' | 'disabled')}
                options={[
                  { value: 'all', label: 'All Schools' },
                  { value: 'enabled', label: 'Shared Library Enabled' },
                  { value: 'disabled', label: 'Shared Library Disabled' },
                ]}
              />
            </div>
          </div>

          <div
            role="group"
            aria-label="View layout"
            className="inline-flex items-center self-start rounded-lg border border-border bg-surface-muted p-1 sm:self-end"
          >
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                viewMode === 'list'
                  ? 'bg-surface text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                viewMode === 'grid'
                  ? 'bg-surface text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Grid</span>
            </button>
          </div>
        </CardContent>
      </Card>

      {viewMode === 'list' ? (
        <Card>
          <CardContent className="pt-4">
            <DataTable
              caption="Registered schools management table"
              columns={COLUMNS}
              data={filteredSchools}
              getRowId={(row) => row.id}
              isLoading={schoolsQuery.isLoading}
              errorMessage={errorMessage}
              onRetry={() => void schoolsQuery.refetch()}
              pageSize={10}
              emptyTitle="No matching schools"
              emptyDescription="Adjust your search or filters, or use Add School to onboard a new school."
              renderRowActions={(row) => (
                <div className="inline-flex items-center justify-end gap-1">
                  <IconButton
                    size="sm"
                    aria-label={`View details for ${row.schoolName}`}
                    onClick={() => setDetailSchoolId(row.id)}
                    icon={<Eye className="h-4 w-4" aria-hidden="true" />}
                  />
                  <IconButton
                    size="sm"
                    aria-label={`Edit ${row.schoolName}`}
                    onClick={() => setEditSchool(row)}
                    icon={<Pencil className="h-4 w-4" aria-hidden="true" />}
                  />
                  <IconButton
                    size="sm"
                    aria-label={`Reset admin password for ${row.schoolName}`}
                    onClick={() => setResetPasswordSchool(row)}
                    icon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
                  />
                  <IconButton
                    size="sm"
                    aria-label={`Configure shared content for ${row.schoolName}`}
                    onClick={() => setSharedContentSchool(row)}
                    icon={<Layers className="h-4 w-4" aria-hidden="true" />}
                  />
                </div>
              )}
            />
          </CardContent>
        </Card>
      ) : schoolsQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : errorMessage ? (
        <ErrorState
          title="Unable to load schools"
          message={errorMessage}
          onRetry={() => void schoolsQuery.refetch()}
        />
      ) : filteredSchools.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-6 w-6" aria-hidden="true" />}
          title="No matching schools"
          description="Adjust your search or filters, or use Add School to onboard a new school."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSchools.map((school) => {
            const isActiveContext = schoolContext.activeSchoolId === school.id;
            return (
              <Card
                key={school.id}
                className={cn(
                  'transition-all hover:border-primary/40',
                  isActiveContext && 'border-primary ring-1 ring-primary/20',
                )}
              >
                <CardContent className="flex h-full flex-col justify-between gap-4 pt-5">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold text-foreground">
                          {school.schoolName}
                        </h3>
                        {school.shortcode ? (
                          <code className="mt-1 inline-block rounded bg-surface-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                            {school.shortcode}
                          </code>
                        ) : null}
                      </div>
                      {school.includeSuperadminContent === true ? (
                        <Badge variant="success">Shared On</Badge>
                      ) : school.includeSuperadminContent === false ? (
                        <Badge variant="outline">Shared Off</Badge>
                      ) : null}
                    </div>

                    <div className="space-y-1.5 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <User className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <span className="truncate">{school.managedBy ?? 'No administrator'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone
                          className="h-3.5 w-3.5 shrink-0 text-[var(--sa-teal)]"
                          aria-hidden="true"
                        />
                        <span>{school.mobileNo ?? 'No mobile recorded'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <Button
                      type="button"
                      size="sm"
                      variant={isActiveContext ? 'secondary' : 'outline'}
                      onClick={() => setSuperadminSchoolContext(isActiveContext ? null : school.id)}
                      leftIcon={
                        isActiveContext ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : undefined
                      }
                    >
                      {isActiveContext ? 'Active Scope' : 'Switch Context'}
                    </Button>

                    <div className="inline-flex items-center gap-1">
                      <IconButton
                        size="sm"
                        aria-label={`View details for ${school.schoolName}`}
                        onClick={() => setDetailSchoolId(school.id)}
                        icon={<Eye className="h-4 w-4" aria-hidden="true" />}
                      />
                      <IconButton
                        size="sm"
                        aria-label={`Edit ${school.schoolName}`}
                        onClick={() => setEditSchool(school)}
                        icon={<Pencil className="h-4 w-4" aria-hidden="true" />}
                      />
                      <IconButton
                        size="sm"
                        aria-label={`Reset admin password for ${school.schoolName}`}
                        onClick={() => setResetPasswordSchool(school)}
                        icon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
                      />
                      <IconButton
                        size="sm"
                        aria-label={`Configure shared content for ${school.schoolName}`}
                        onClick={() => setSharedContentSchool(school)}
                        icon={<Layers className="h-4 w-4" aria-hidden="true" />}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <SchoolOnboardingDialog open={onboardOpen} onClose={() => setOnboardOpen(false)} />

      <SchoolDetailDialog
        schoolId={detailSchoolId}
        open={detailSchoolId !== null}
        onClose={() => setDetailSchoolId(null)}
        onEdit={(school) => setEditSchool(school)}
        onResetPassword={(school) => setResetPasswordSchool(school)}
        onManageSharedContent={(school) => setSharedContentSchool(school)}
      />

      <SchoolEditDialog
        school={editSchool}
        open={editSchool !== null}
        onClose={() => setEditSchool(null)}
      />

      <SchoolPasswordResetDialog
        school={resetPasswordSchool}
        open={resetPasswordSchool !== null}
        onClose={() => setResetPasswordSchool(null)}
      />

      <SharedContentDialog
        school={sharedContentSchool}
        open={sharedContentSchool !== null}
        onClose={() => setSharedContentSchool(null)}
      />
    </div>
  );
}
