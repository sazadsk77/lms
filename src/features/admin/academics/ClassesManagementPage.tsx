import { Eye, FolderKanban, Plus, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { AcademicClassSummary } from '@/api/contracts/academics';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/Button';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { Alert } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/SelectionControls';
import { PageTitle } from '@/components/ui/Typography';
import { ClassCreationDialog } from '@/features/admin/academics/ClassCreationDialog';
import { ClassDetailsDialog } from '@/features/admin/academics/ClassDetailsDialog';
import { useAcademicClassesQuery } from '@/features/admin/academics/useAcademicQueries';

export function ClassesManagementPage() {
  const navigate = useNavigate();
  const [mediumFilter, setMediumFilter] = useState<string>('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailsClass, setDetailsClass] = useState<AcademicClassSummary | null>(null);

  const { schoolId, classesQuery } = useAcademicClassesQuery();
  const classes = useMemo(() => classesQuery.data?.classes ?? [], [classesQuery.data?.classes]);

  const filteredClasses = useMemo(() => {
    if (!mediumFilter) return classes;
    return classes.filter((c) => (c.medium ?? '').toLowerCase() === mediumFilter);
  }, [classes, mediumFilter]);

  const columns: readonly DataTableColumn<AcademicClassSummary>[] = [
    {
      key: 'className',
      header: 'Class Name',
      sortable: true,
      sortValue: (row) => row.className.toLowerCase(),
      render: (row) => <span className="font-medium text-foreground">{row.className}</span>,
    },
    {
      key: 'medium',
      header: 'Medium',
      sortable: true,
      sortValue: (row) => (row.medium ?? '').toLowerCase(),
      render: (row) =>
        row.medium ? (
          <Badge variant="outline" className="capitalize">
            {row.medium}
          </Badge>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: 'sectionCount',
      header: 'Sections',
      sortable: true,
      sortValue: (row) => row.sectionCount ?? -1,
      render: (row) => (row.sectionCount !== null ? row.sectionCount : 'Unavailable'),
    },
    {
      key: 'studentStrength',
      header: 'Strength',
      sortable: true,
      sortValue: (row) => row.studentStrength ?? -1,
      render: (row) => (row.studentStrength !== null ? row.studentStrength : 'Unavailable'),
    },
  ];

  if (schoolId === null) {
    return (
      <div className="space-y-6">
        <div>
          <PageTitle>Classes Management</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Create and review classes within your school.
          </p>
        </div>
        <Alert variant="destructive" title="School context missing">
          Your administrator account does not have an assigned school identifier. Academic
          management operations are disabled for safety.
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <PageTitle>Classes Management</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage school classes, medium configuration, and navigate to class sections.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void classesQuery.refetch()}
            disabled={classesQuery.isFetching}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setCreateOpen(true)}
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Add Class
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-4">
          <div className="max-w-xs">
            <label
              htmlFor="classes-filter-medium"
              className="mb-1 block text-xs font-medium text-muted-foreground"
            >
              Filter by Medium
            </label>
            <Select
              id="classes-filter-medium"
              value={mediumFilter}
              onChange={(e) => setMediumFilter(e.target.value)}
            >
              <option value="">All mediums</option>
              <option value="english">English</option>
              <option value="telugu">Telugu</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={filteredClasses}
        getRowId={(row) => row.id}
        isLoading={classesQuery.isLoading}
        errorMessage={classesQuery.isError ? normalizeApiError(classesQuery.error).message : null}
        onRetry={() => void classesQuery.refetch()}
        emptyTitle="No classes found"
        emptyDescription="Create a class to start structuring sections and student enrollments."
        searchable
        searchPlaceholder="Search by class name..."
        filterRow={(row, q) => row.className.toLowerCase().includes(q)}
        pageSize={10}
        caption="School classes directory"
        renderRowActions={(row) => (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setDetailsClass(row)}
              aria-label={`View details for ${row.className}`}
              leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Details
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => navigate(`/admin/sections?class_id=${row.id}`)}
              aria-label={`View sections for ${row.className}`}
              leftIcon={<FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              View Sections
            </Button>
          </div>
        )}
      />

      <ClassCreationDialog
        open={createOpen}
        schoolId={schoolId}
        onClose={() => setCreateOpen(false)}
      />

      <ClassDetailsDialog
        academicClass={detailsClass}
        onClose={() => setDetailsClass(null)}
        onViewSections={(classId) => navigate(`/admin/sections?class_id=${classId}`)}
      />
    </div>
  );
}
