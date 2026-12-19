import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SchoolSummary } from '@/api/contracts/superadmin';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';

interface SchoolDirectoryPreviewProps {
  schools: readonly SchoolSummary[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
}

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

export function SchoolDirectoryPreview({
  schools,
  isLoading,
  errorMessage,
  onRetry,
}: SchoolDirectoryPreviewProps) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Registered Schools</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Overview of onboarded schools and shared library access.
          </p>
        </div>
        <Link
          to="/superadmin/schools"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          <span>Manage Schools</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardHeader>
      <CardContent>
        <DataTable
          caption="Registered schools directory"
          columns={COLUMNS}
          data={schools}
          getRowId={(row) => row.id}
          isLoading={isLoading}
          errorMessage={errorMessage}
          onRetry={onRetry}
          searchable
          searchPlaceholder="Search schools by name, shortcode, or administrator..."
          filterRow={(row, query) =>
            row.schoolName.toLowerCase().includes(query) ||
            (row.shortcode?.toLowerCase().includes(query) ?? false) ||
            (row.managedBy?.toLowerCase().includes(query) ?? false)
          }
          pageSize={8}
          emptyTitle="No registered schools"
          emptyDescription="No schools have been onboarded yet."
        />
      </CardContent>
    </Card>
  );
}
