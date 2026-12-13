import { Eye, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { AcademicSectionSummary } from '@/api/contracts/academics';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/Button';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { Dialog } from '@/components/ui/Dialog';
import { Alert } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/SelectionControls';
import { PageTitle } from '@/components/ui/Typography';
import { SectionCreationDialog } from '@/features/admin/academics/SectionCreationDialog';
import { SectionDeleteDialog } from '@/features/admin/academics/SectionDeleteDialog';
import {
  useAcademicClassesQuery,
  useAcademicSectionsQuery,
} from '@/features/admin/academics/useAcademicQueries';

export function SectionsManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialClassParam = searchParams.get('class_id') ?? '';
  const parsedInitial = Number(initialClassParam);
  const [classFilter, setClassFilter] = useState<string>(
    Number.isInteger(parsedInitial) && parsedInitial > 0 ? String(parsedInitial) : '',
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [detailsSection, setDetailsSection] = useState<AcademicSectionSummary | null>(null);
  const [deleteSection, setDeleteSection] = useState<AcademicSectionSummary | null>(null);

  const classIdNum = classFilter ? Number(classFilter) : null;
  const { schoolId, sectionsQuery } = useAcademicSectionsQuery(classIdNum);
  const { classesQuery } = useAcademicClassesQuery();

  const sections = useMemo(
    () => sectionsQuery.data?.sections ?? [],
    [sectionsQuery.data?.sections],
  );
  const classes = useMemo(() => {
    const fromSections = sectionsQuery.data?.classes ?? [];
    return fromSections.length > 0 ? fromSections : (classesQuery.data?.classes ?? []);
  }, [sectionsQuery.data?.classes, classesQuery.data?.classes]);
  const teachers = useMemo(
    () => sectionsQuery.data?.teachers ?? [],
    [sectionsQuery.data?.teachers],
  );

  useEffect(() => {
    if (!classFilter || classes.length === 0) return;
    if (!classes.some((c) => String(c.id) === classFilter)) {
      setClassFilter('');
      setSearchParams({}, { replace: true });
    }
  }, [classFilter, classes, setSearchParams]);

  const handleClassFilterChange = (nextVal: string) => {
    setClassFilter(nextVal);
    if (nextVal) {
      setSearchParams({ class_id: nextVal }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const columns: readonly DataTableColumn<AcademicSectionSummary>[] = [
    {
      key: 'name',
      header: 'Section',
      sortable: true,
      sortValue: (row) => row.name.toLowerCase(),
      render: (row) => <span className="font-medium text-foreground">{row.name}</span>,
    },
    {
      key: 'className',
      header: 'Class',
      sortable: true,
      sortValue: (row) => (row.className ?? '').toLowerCase(),
      render: (row) =>
        row.className ?? (row.classId !== null ? `Class #${row.classId}` : 'Unassigned'),
    },
    {
      key: 'medium',
      header: 'Medium',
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
      key: 'teacherName',
      header: 'Class Teacher',
      render: (row) => row.teacherName ?? row.teacherId ?? 'Unassigned',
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
          <PageTitle>Sections Management</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Create sections and safely remove unused sections within your school.
          </p>
        </div>
        <Alert variant="destructive" title="School context missing">
          Your administrator account does not have an assigned school identifier. Section management
          operations are disabled for safety.
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <PageTitle>Sections Management</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage class sections, optional class teachers, and safe unused-section removal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void sectionsQuery.refetch()}
            disabled={sectionsQuery.isFetching}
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
            Add Section
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-4">
          <div className="max-w-xs">
            <label
              htmlFor="sections-filter-class"
              className="mb-1 block text-xs font-medium text-muted-foreground"
            >
              Filter by Class
            </label>
            <Select
              id="sections-filter-class"
              value={classFilter}
              onChange={(e) => handleClassFilterChange(e.target.value)}
            >
              <option value="">All classes</option>
              {classes.map((cls) => (
                <option key={cls.id} value={String(cls.id)}>
                  {cls.className}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      <DataTable
        columns={columns}
        data={sections}
        getRowId={(row) => row.id}
        isLoading={sectionsQuery.isLoading}
        errorMessage={sectionsQuery.isError ? normalizeApiError(sectionsQuery.error).message : null}
        onRetry={() => void sectionsQuery.refetch()}
        emptyTitle="No sections found"
        emptyDescription="Create a section or clear the class filter."
        searchable
        searchPlaceholder="Search by section, class, or teacher..."
        filterRow={(row, q) =>
          row.name.toLowerCase().includes(q) ||
          (row.className ?? '').toLowerCase().includes(q) ||
          (row.teacherName ?? '').toLowerCase().includes(q)
        }
        pageSize={10}
        caption="School sections directory"
        renderRowActions={(row) => (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setDetailsSection(row)}
              aria-label={`View details for section ${row.name}`}
              leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Details
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setDeleteSection(row)}
              aria-label={`Delete section ${row.name}`}
              leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Delete
            </Button>
          </div>
        )}
      />

      <SectionCreationDialog
        open={createOpen}
        schoolId={schoolId}
        classes={classes}
        teachers={teachers}
        defaultClassId={classIdNum}
        onClose={() => setCreateOpen(false)}
      />

      <Dialog
        open={Boolean(detailsSection)}
        onClose={() => setDetailsSection(null)}
        title={detailsSection ? `Section ${detailsSection.name}` : 'Section Details'}
        description="Read-only section summary."
        footer={
          <Button type="button" variant="outline" onClick={() => setDetailsSection(null)}>
            Close
          </Button>
        }
      >
        {detailsSection ? (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Section ID</dt>
              <dd className="mt-0.5 font-medium text-foreground">{detailsSection.id}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Class</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {detailsSection.className ??
                  (detailsSection.classId ? `Class #${detailsSection.classId}` : 'Unassigned')}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Medium</dt>
              <dd className="mt-0.5 font-medium capitalize text-foreground">
                {detailsSection.medium ?? 'Not specified'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Class Teacher</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {detailsSection.teacherName ?? detailsSection.teacherId ?? 'Unassigned'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Student Strength</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {detailsSection.studentStrength !== null
                  ? detailsSection.studentStrength
                  : 'Unavailable'}
              </dd>
            </div>
          </dl>
        ) : null}
      </Dialog>

      <SectionDeleteDialog section={deleteSection} onClose={() => setDeleteSection(null)} />
    </div>
  );
}
