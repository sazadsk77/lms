import { Eye, KeyRound, Layers, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { ApiError } from '@/api/client/errorNormalizer';
import type { SchoolSummary } from '@/api/contracts/superadmin';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { PageTitle } from '@/components/ui/Typography';
import { SchoolContextSelector } from '@/features/superadmin/components/SchoolContextSelector';
import { SchoolDetailDialog } from '@/features/superadmin/components/SchoolDetailDialog';
import { SchoolEditDialog } from '@/features/superadmin/components/SchoolEditDialog';
import { SchoolOnboardingDialog } from '@/features/superadmin/components/SchoolOnboardingDialog';
import { SchoolPasswordResetDialog } from '@/features/superadmin/components/SchoolPasswordResetDialog';
import { SharedContentDialog } from '@/features/superadmin/components/SharedContentDialog';
import { useSuperadminSchoolsQuery } from '@/features/superadmin/useSuperadminQueries';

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
  const schoolsQuery = useSuperadminSchoolsQuery();
  const schools = schoolsQuery.data?.schools ?? [];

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <PageTitle>Schools Management</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Onboard schools, inspect school profiles, update school details, reset School Admin
            passwords, and configure Master Library access.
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
        <CardContent>
          <DataTable
            caption="Registered schools management table"
            columns={COLUMNS}
            data={schools}
            getRowId={(row) => row.id}
            isLoading={schoolsQuery.isLoading}
            errorMessage={errorMessage}
            onRetry={() => void schoolsQuery.refetch()}
            searchable
            searchPlaceholder="Search schools by name, shortcode, or administrator..."
            filterRow={(row, query) =>
              row.schoolName.toLowerCase().includes(query) ||
              (row.shortcode?.toLowerCase().includes(query) ?? false) ||
              (row.managedBy?.toLowerCase().includes(query) ?? false)
            }
            pageSize={10}
            emptyTitle="No schools registered"
            emptyDescription="Use Add School to onboard the first school."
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

      <SchoolOnboardingDialog open={onboardOpen} onClose={() => setOnboardOpen(false)} />
      <SchoolDetailDialog schoolId={detailSchoolId} onClose={() => setDetailSchoolId(null)} />
      <SchoolEditDialog school={editSchool} onClose={() => setEditSchool(null)} />
      <SchoolPasswordResetDialog
        school={resetPasswordSchool}
        onClose={() => setResetPasswordSchool(null)}
      />
      <SharedContentDialog
        school={sharedContentSchool}
        onClose={() => setSharedContentSchool(null)}
      />
    </div>
  );
}
