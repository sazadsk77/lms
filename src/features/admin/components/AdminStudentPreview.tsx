import type { AdminStudentPreview as AdminStudentRow } from '@/api/contracts/admin';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';

interface AdminStudentPreviewProps {
  students: readonly AdminStudentRow[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
}

const COLUMNS: readonly DataTableColumn<AdminStudentRow>[] = [
  {
    key: 'name',
    header: 'Student Name',
    sortable: true,
    sortValue: (row) => row.name,
    render: (row) => <span className="font-medium text-foreground">{row.name}</span>,
  },
  {
    key: 'admId',
    header: 'Admission No.',
    sortable: true,
    sortValue: (row) => row.admId ?? '',
    render: (row) =>
      row.admId ? (
        <code className="rounded bg-surface-muted px-1.5 py-0.5 text-xs">{row.admId}</code>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    key: 'className',
    header: 'Class',
    render: (row) => row.className ?? <span className="text-muted-foreground">—</span>,
  },
  {
    key: 'sectionName',
    header: 'Section',
    render: (row) => row.sectionName ?? <span className="text-muted-foreground">—</span>,
  },
];

export function AdminStudentPreview({
  students,
  isLoading,
  errorMessage,
  onRetry,
}: AdminStudentPreviewProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Student Directory Preview</CardTitle>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Read-only school student summary. Onboarding, promotion, and reassignment belong to Phase
          08.
        </p>
      </CardHeader>
      <CardContent>
        <DataTable
          caption="School student directory preview"
          columns={COLUMNS}
          data={students}
          getRowId={(row) => row.id}
          isLoading={isLoading}
          errorMessage={errorMessage}
          onRetry={onRetry}
          pageSize={5}
          emptyTitle="No students enrolled"
          emptyDescription="No student records were returned for this school."
        />
      </CardContent>
    </Card>
  );
}
