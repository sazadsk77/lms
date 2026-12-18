import {
  ArrowUpRight,
  Download,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  Plus,
  RefreshCw,
  Repeat,
  UserCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { StudentRecord } from '@/api/contracts/students';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/DataDisplay';
import { Alert } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/SelectionControls';
import { PageTitle } from '@/components/ui/Typography';
import { exportDirectoryCsv, exportDirectoryXlsx } from '@/features/admin/shared/directoryExport';
import { BulkStudentImportDialog } from '@/features/admin/students/BulkStudentImportDialog';
import { StudentDetailsDialog } from '@/features/admin/students/StudentDetailsDialog';
import { StudentOnboardingDialog } from '@/features/admin/students/StudentOnboardingDialog';
import {
  StudentPromoteDialog,
  type PromoteMode,
} from '@/features/admin/students/StudentPromoteDialog';
import { StudentReassignDialog } from '@/features/admin/students/StudentReassignDialog';
import { useStudentManagementQueries } from '@/features/admin/students/useStudentQueries';

export function StudentManagementPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialClassParam = Number(searchParams.get('class_id') ?? '');
  const initialSectionParam = Number(searchParams.get('section_id') ?? '');
  const [classFilter, setClassFilter] = useState<string>(
    Number.isInteger(initialClassParam) && initialClassParam > 0 ? String(initialClassParam) : '',
  );
  const [sectionFilter, setSectionFilter] = useState<string>(
    Number.isInteger(initialSectionParam) && initialSectionParam > 0
      ? String(initialSectionParam)
      : '',
  );
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [detailsStudent, setDetailsStudent] = useState<StudentRecord | null>(null);
  const [reassignStudent, setReassignStudent] = useState<StudentRecord | null>(null);
  const [promoteMode, setPromoteMode] = useState<PromoteMode | null>(null);

  const classIdNum = classFilter ? Number(classFilter) : null;
  const sectionIdNum = sectionFilter ? Number(sectionFilter) : null;

  const { schoolId, manageQuery } = useStudentManagementQueries({
    classId: classIdNum,
    sectionId: sectionIdNum,
  });

  const data = manageQuery.data;
  const students = useMemo(() => data?.students ?? [], [data?.students]);
  const classes = useMemo(() => data?.classes ?? [], [data?.classes]);
  const allSections = useMemo(() => data?.sections ?? [], [data?.sections]);

  const filteredSections = useMemo(() => {
    if (!classIdNum) return allSections;
    const hasClassIds = allSections.some((s) => s.classId !== null);
    return hasClassIds
      ? allSections.filter((s) => s.classId === null || s.classId === classIdNum)
      : allSections;
  }, [allSections, classIdNum]);

  useEffect(() => {
    setSelectedIds([]);
  }, [classFilter, sectionFilter, students]);

  useEffect(() => {
    if (!sectionFilter || allSections.length === 0) return;
    if (!filteredSections.some((s) => String(s.id) === sectionFilter)) {
      setSectionFilter('');
    }
  }, [allSections.length, filteredSections, sectionFilter]);

  const updateFilterParams = (nextClass: string, nextSection: string) => {
    const next = new URLSearchParams();
    if (nextClass) next.set('class_id', nextClass);
    if (nextSection) next.set('section_id', nextSection);
    setSearchParams(next, { replace: true });
  };

  const selectedStudents = useMemo(() => {
    const idSet = new Set(selectedIds);
    return students.filter((s) => idSet.has(s.id));
  }, [students, selectedIds]);

  const columns: readonly DataTableColumn<StudentRecord>[] = [
    {
      key: 'name',
      header: 'Student',
      sortable: true,
      sortValue: (row) => row.name.toLowerCase(),
      render: (row) => <span className="font-medium text-foreground">{row.name}</span>,
    },
    {
      key: 'admId',
      header: 'Admission ID',
      sortable: true,
      sortValue: (row) => (row.admId ?? row.admNumber ?? '').toLowerCase(),
      render: (row) => row.admId ?? row.admNumber ?? '—',
    },
    {
      key: 'className',
      header: 'Class',
      sortable: true,
      sortValue: (row) => (row.className ?? '').toLowerCase(),
      render: (row) => row.className ?? 'Unassigned',
    },
    {
      key: 'sectionName',
      header: 'Section',
      sortable: true,
      sortValue: (row) => (row.sectionName ?? '').toLowerCase(),
      render: (row) => row.sectionName ?? 'Unassigned',
    },
  ];

  if (schoolId === null) {
    return (
      <div className="space-y-6">
        <div>
          <PageTitle>Student Management</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Onboard, reassign, and promote students within your school.
          </p>
        </div>
        <Alert variant="destructive" title="School context missing">
          Your administrator account does not have an assigned school identifier. Student management
          operations are disabled for safety.
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <PageTitle>Student Management</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Onboard students, link parents, reassign classes/sections, and run student promotions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void manageQuery.refetch()}
            disabled={manageQuery.isFetching}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Refresh
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPromoteMode({ type: 'class' })}
            disabled={classes.length === 0}
            leftIcon={<GraduationCap className="h-4 w-4" aria-hidden="true" />}
          >
            Promote Class
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              exportDirectoryCsv(
                'students-directory.csv',
                ['Student Name', 'Admission ID', 'Class', 'Section'],
                students.map((s) => [
                  s.name,
                  s.admId ?? s.admNumber ?? '',
                  s.className ?? '',
                  s.sectionName ?? '',
                ]),
              )
            }
            disabled={students.length === 0}
            leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
          >
            Export CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              exportDirectoryXlsx(
                'students-directory.xlsx',
                'Students',
                ['Student Name', 'Admission ID', 'Class', 'Section'],
                students.map((s) => [
                  s.name,
                  s.admId ?? s.admNumber ?? '',
                  s.className ?? '',
                  s.sectionName ?? '',
                ]),
              )
            }
            disabled={students.length === 0}
            leftIcon={<FileSpreadsheet className="h-4 w-4" aria-hidden="true" />}
          >
            Export Excel
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setBulkImportOpen(true)}
            leftIcon={<FileSpreadsheet className="h-4 w-4" aria-hidden="true" />}
          >
            Bulk Import
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setOnboardOpen(true)}
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Add Student
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
            <div>
              <label
                htmlFor="student-filter-class"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                Filter by Class
              </label>
              <Select
                id="student-filter-class"
                value={classFilter}
                onChange={(e) => {
                  const nextClass = e.target.value;
                  setClassFilter(nextClass);
                  setSectionFilter('');
                  updateFilterParams(nextClass, '');
                }}
              >
                <option value="">All classes</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={String(cls.id)}>
                    {cls.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label
                htmlFor="student-filter-section"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                Filter by Section
              </label>
              <Select
                id="student-filter-section"
                value={sectionFilter}
                onChange={(e) => {
                  const nextSection = e.target.value;
                  setSectionFilter(nextSection);
                  updateFilterParams(classFilter, nextSection);
                }}
                disabled={filteredSections.length === 0}
              >
                <option value="">All sections</option>
                {filteredSections.map((sec) => (
                  <option key={sec.id} value={String(sec.id)}>
                    {sec.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedStudents.length > 0 ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm"
          role="region"
          aria-label="Bulk selection actions"
        >
          <span className="font-medium text-foreground">
            {selectedStudents.length} student(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setSelectedIds([])}>
              Clear selection
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setPromoteMode({ type: 'selected', students: selectedStudents })}
              disabled={classes.length === 0}
              leftIcon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
            >
              Promote Selected
            </Button>
          </div>
        </div>
      ) : null}

      <DataTable
        columns={columns}
        data={students}
        getRowId={(row) => row.id}
        isLoading={manageQuery.isLoading}
        errorMessage={manageQuery.isError ? normalizeApiError(manageQuery.error).message : null}
        onRetry={() => void manageQuery.refetch()}
        emptyTitle="No students found"
        emptyDescription="Onboard a student or adjust your class/section filters."
        searchable
        searchPlaceholder="Search by student name or admission ID..."
        filterRow={(row, q) =>
          row.name.toLowerCase().includes(q) ||
          (row.admId ?? '').toLowerCase().includes(q) ||
          (row.admNumber ?? '').toLowerCase().includes(q)
        }
        pageSize={10}
        selectable
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        caption="School student directory"
        renderRowActions={(row) => (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setDetailsStudent(row)}
              aria-label={`View details for ${row.name}`}
              leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Details
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setReassignStudent(row)}
              disabled={classes.length === 0}
              aria-label={`Reassign ${row.name}`}
              leftIcon={<Repeat className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Reassign
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPromoteMode({ type: 'single', student: row })}
              disabled={classes.length === 0}
              aria-label={`Promote ${row.name}`}
              leftIcon={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Promote
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => navigate(`/admin/enrollments?student_id=${row.id}`)}
              aria-label={`Enrollments for ${row.name}`}
              leftIcon={<UserCheck className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Enrollments
            </Button>
          </div>
        )}
      />

      <StudentOnboardingDialog
        open={onboardOpen}
        schoolId={schoolId}
        onClose={() => setOnboardOpen(false)}
      />

      <BulkStudentImportDialog
        open={bulkImportOpen}
        schoolId={schoolId}
        onClose={() => setBulkImportOpen(false)}
      />

      <StudentDetailsDialog student={detailsStudent} onClose={() => setDetailsStudent(null)} />

      <StudentReassignDialog
        student={reassignStudent}
        schoolId={schoolId}
        classes={classes}
        sections={allSections}
        onClose={() => setReassignStudent(null)}
      />

      <StudentPromoteDialog
        mode={promoteMode}
        schoolId={schoolId}
        classes={classes}
        sections={allSections}
        onClose={() => setPromoteMode(null)}
        onSuccess={() => setSelectedIds([])}
      />
    </div>
  );
}
