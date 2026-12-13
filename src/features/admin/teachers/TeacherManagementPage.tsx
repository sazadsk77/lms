import { Eye, Plus, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { TeacherRecord } from '@/api/contracts/teachers';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/DataDisplay';
import { Alert } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/SelectionControls';
import { PageTitle } from '@/components/ui/Typography';
import { TeacherDetailsDialog } from '@/features/admin/teachers/TeacherDetailsDialog';
import { TeacherOnboardingDialog } from '@/features/admin/teachers/TeacherOnboardingDialog';
import { useTeacherManagementQueries } from '@/features/admin/teachers/useTeacherQueries';

export function TeacherManagementPage() {
  const [subjectFilter, setSubjectFilter] = useState<string>('');
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [detailsTeacher, setDetailsTeacher] = useState<TeacherRecord | null>(null);

  const { schoolId, teachersQuery } = useTeacherManagementQueries();
  const data = teachersQuery.data;
  const teachers = useMemo(() => data?.teachers ?? [], [data?.teachers]);
  const subjects = useMemo(() => data?.subjects ?? [], [data?.subjects]);

  const filteredTeachers = useMemo(() => {
    if (!subjectFilter) return teachers;
    return teachers.filter(
      (t) => String(t.subjectId ?? '') === subjectFilter || t.subjectName === subjectFilter,
    );
  }, [teachers, subjectFilter]);

  const columns: readonly DataTableColumn<TeacherRecord>[] = [
    {
      key: 'name',
      header: 'Teacher',
      sortable: true,
      sortValue: (row) => row.name.toLowerCase(),
      render: (row) => <span className="font-medium text-foreground">{row.name}</span>,
    },
    {
      key: 'sctId',
      header: 'Staff Code',
      sortable: true,
      sortValue: (row) => (row.sctId ?? row.sctNumber ?? '').toLowerCase(),
      render: (row) => row.sctId ?? row.sctNumber ?? '—',
    },
    {
      key: 'subjectName',
      header: 'Subject',
      sortable: true,
      sortValue: (row) => (row.subjectName ?? '').toLowerCase(),
      render: (row) => row.subjectName ?? 'Not specified',
    },
    {
      key: 'qualification',
      header: 'Qualification',
      sortable: true,
      sortValue: (row) => (row.qualification ?? '').toLowerCase(),
      render: (row) => row.qualification ?? 'Not specified',
    },
  ];

  if (schoolId === null) {
    return (
      <div className="space-y-6">
        <div>
          <PageTitle>Teacher Management</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            View teaching staff and onboard new faculty members.
          </p>
        </div>
        <Alert variant="destructive" title="School context missing">
          Your administrator account does not have an assigned school identifier. Teacher management
          operations are disabled for safety.
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <PageTitle>Teacher Management</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage teaching staff directory and onboard new faculty members.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void teachersQuery.refetch()}
            disabled={teachersQuery.isFetching}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setOnboardOpen(true)}
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Add Teacher
          </Button>
        </div>
      </div>

      {subjects.length > 0 ? (
        <Card>
          <CardContent className="pt-4">
            <div className="max-w-xs">
              <label
                htmlFor="teacher-filter-subject"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                Filter by Subject
              </label>
              <Select
                id="teacher-filter-subject"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
              >
                <option value="">All subjects</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={String(sub.id)}>
                    {sub.name}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <DataTable
        columns={columns}
        data={filteredTeachers}
        getRowId={(row) => row.id}
        isLoading={teachersQuery.isLoading}
        errorMessage={teachersQuery.isError ? normalizeApiError(teachersQuery.error).message : null}
        onRetry={() => void teachersQuery.refetch()}
        emptyTitle="No teachers found"
        emptyDescription="Onboard a teacher or adjust the subject filter."
        searchable
        searchPlaceholder="Search by teacher name, staff code, or subject..."
        filterRow={(row, q) =>
          row.name.toLowerCase().includes(q) ||
          (row.sctId ?? '').toLowerCase().includes(q) ||
          (row.subjectName ?? '').toLowerCase().includes(q)
        }
        pageSize={10}
        caption="School teaching staff directory"
        renderRowActions={(row) => (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setDetailsTeacher(row)}
            aria-label={`View details for ${row.name}`}
            leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Details
          </Button>
        )}
      />

      <TeacherOnboardingDialog
        open={onboardOpen}
        schoolId={schoolId}
        subjects={subjects}
        nextSctId={data?.nextSctId ?? null}
        nextSctNumber={data?.nextSctNumber ?? null}
        onClose={() => setOnboardOpen(false)}
      />

      <TeacherDetailsDialog teacher={detailsTeacher} onClose={() => setDetailsTeacher(null)} />
    </div>
  );
}
