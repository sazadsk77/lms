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
    header: 'Managed By',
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
      <CardHeader>
        <CardTitle>Registered Schools Directory</CardTitle>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Read-only preview from{' '}
          <code className="rounded bg-surface-muted px-1">school_onboard.php</code>. Onboarding and
          editing are scheduled for Phase 06.
        </p>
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
          searchPlaceholder="Search schools by name, shortcode, or manager..."
          filterRow={(row, query) =>
            row.schoolName.toLowerCase().includes(query) ||
            (row.shortcode?.toLowerCase().includes(query) ?? false) ||
            (row.managedBy?.toLowerCase().includes(query) ?? false)
          }
          pageSize={10}
          emptyTitle="No registered schools"
          emptyDescription="No schools were returned by the backend."
        />
      </CardContent>
    </Card>
  );
}
