import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Eye,
  FolderKanban,
  Layers,
  Plus,
  RefreshCw,
  Repeat,
  UserCheck,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { StudentRecord } from '@/api/contracts/students';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/DataDisplay';
import { Alert, EmptyState } from '@/components/ui/Feedback';
import { PageTitle } from '@/components/ui/Typography';
import {
  useAcademicClassesQuery,
  useAcademicSectionsQuery,
} from '@/features/admin/academics/useAcademicQueries';
import { StudentDetailsDialog } from '@/features/admin/students/StudentDetailsDialog';
import { StudentOnboardingDialog } from '@/features/admin/students/StudentOnboardingDialog';
import {
  StudentPromoteDialog,
  type PromoteMode,
} from '@/features/admin/students/StudentPromoteDialog';
import { StudentReassignDialog } from '@/features/admin/students/StudentReassignDialog';
import { useStudentManagementQueries } from '@/features/admin/students/useStudentQueries';

export function SectionDetailsPage() {
  const { classId, sectionId } = useParams<{ classId: string; sectionId: string }>();
  const navigate = useNavigate();

  const parsedClassId = Number(classId ?? '');
  const parsedSectionId = Number(sectionId ?? '');
  const isValidClassId = Number.isInteger(parsedClassId) && parsedClassId > 0;
  const isValidSectionId = Number.isInteger(parsedSectionId) && parsedSectionId > 0;
  const classIdNum = isValidClassId ? parsedClassId : null;
  const sectionIdNum = isValidSectionId ? parsedSectionId : null;

  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [detailsStudent, setDetailsStudent] = useState<StudentRecord | null>(null);
  const [reassignStudent, setReassignStudent] = useState<StudentRecord | null>(null);
  const [promoteMode, setPromoteMode] = useState<PromoteMode | null>(null);

  const { schoolId, classesQuery } = useAcademicClassesQuery();
  const { sectionsQuery } = useAcademicSectionsQuery(classIdNum);
  const { manageQuery } = useStudentManagementQueries({
    classId: classIdNum,
    sectionId: sectionIdNum,
  });

  const academicClasses = useMemo(() => {
    const fromClasses = classesQuery.data?.classes ?? [];
    if (fromClasses.length > 0) return fromClasses;
    return sectionsQuery.data?.classes ?? [];
  }, [classesQuery.data?.classes, sectionsQuery.data?.classes]);

  const manageClasses = useMemo(() => manageQuery.data?.classes ?? [], [manageQuery.data?.classes]);
  const manageSections = useMemo(
    () => manageQuery.data?.sections ?? [],
    [manageQuery.data?.sections],
  );

  const selectedClassName = useMemo(() => {
    if (classIdNum === null) return null;
    const ac = academicClasses.find((c) => c.id === classIdNum);
    if (ac) return ac.className;
    const mc = manageClasses.find((c) => c.id === classIdNum);
    return mc ? mc.name : null;
  }, [academicClasses, classIdNum, manageClasses]);

  const selectedClassMedium = useMemo(() => {
    if (classIdNum === null) return null;
    const ac = academicClasses.find((c) => c.id === classIdNum);
    return ac?.medium ?? null;
  }, [academicClasses, classIdNum]);

  const selectedSection = useMemo(() => {
    if (sectionIdNum === null) return null;
    const sectionPool = sectionsQuery.data?.sections ?? [];
    const matchedAcademic = sectionPool.find(
      (s) =>
        s.id === sectionIdNum &&
        (s.classId === null || classIdNum === null || s.classId === classIdNum),
    );
    if (matchedAcademic) return matchedAcademic;

    const matchedManage = manageSections.find(
      (s) =>
        s.id === sectionIdNum &&
        (s.classId === null || classIdNum === null || s.classId === classIdNum),
    );
    if (!matchedManage) return null;
    return {
      id: matchedManage.id,
      name: matchedManage.name,
      classId: matchedManage.classId,
      className: selectedClassName,
      medium: selectedClassMedium,
      teacherId: null,
      teacherName: null,
      studentStrength: null,
    };
  }, [
    classIdNum,
    manageSections,
    sectionIdNum,
    sectionsQuery.data?.sections,
    selectedClassMedium,
    selectedClassName,
  ]);

  const students = useMemo(() => manageQuery.data?.students ?? [], [manageQuery.data?.students]);

  useEffect(() => {
    setSelectedIds([]);
  }, [classIdNum, sectionIdNum, students]);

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
  ];

  if (schoolId === null) {
    return (
      <div className="space-y-6">
        <PageTitle>Section Students</PageTitle>
        <Alert variant="destructive" title="School context missing">
          Your administrator account does not have an assigned school identifier. Student management
          operations are disabled for safety.
        </Alert>
      </div>
    );
  }

  const sectionNotFound =
    !isValidClassId ||
    !isValidSectionId ||
    (!sectionsQuery.isLoading &&
      !sectionsQuery.isError &&
      !manageQuery.isLoading &&
      selectedSection === null);

  if (sectionNotFound) {
    return (
      <div className="space-y-6">
        <nav
          aria-label="Section breadcrumb"
          className="flex items-center gap-1.5 text-xs sm:text-sm"
        >
          <Link
            to="/admin/classes"
            className="font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Classes
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          <span className="font-medium text-foreground">Section not found</span>
        </nav>

        <EmptyState
          icon={<FolderKanban className="h-8 w-8 text-muted-foreground" aria-hidden="true" />}
          title="Section not found"
          description="The requested section could not be found in this class."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                navigate(classIdNum !== null ? `/admin/classes/${classIdNum}` : '/admin/classes')
              }
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              Back to Sections
            </Button>
          }
        />
      </div>
    );
  }

  const resolvedClassName =
    selectedClassName ?? selectedSection?.className ?? `Class #${classIdNum}`;
  const resolvedSectionName = selectedSection?.name ?? `Section #${sectionIdNum}`;
  const resolvedMedium = selectedSection?.medium ?? selectedClassMedium ?? null;
  const resolvedTeacher =
    selectedSection?.teacherName ?? selectedSection?.teacherId ?? 'Unassigned';
  const actualStudentCount =
    !manageQuery.isLoading && !manageQuery.isError
      ? (manageQuery.data?.totalStudents ?? students.length)
      : (selectedSection?.studentStrength ?? null);

  return (
    <div className="space-y-6">
      <nav
        aria-label="Section breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm"
      >
        <Link
          to="/admin/classes"
          className="font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Classes
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        <Link
          to={`/admin/classes/${classIdNum}`}
          className="font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {resolvedClassName}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        <span className="font-medium text-foreground">Section {resolvedSectionName}</span>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate(`/admin/classes/${classIdNum}`)}
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              Back to Sections
            </Button>
            <PageTitle>Section {resolvedSectionName}</PageTitle>
            {resolvedMedium ? (
              <Badge variant="outline" className="capitalize">
                {resolvedMedium}
              </Badge>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-primary/80" aria-hidden="true" />
              Class: {resolvedClassName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-primary/80" aria-hidden="true" />
              Class Teacher: {resolvedTeacher}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-primary/80" aria-hidden="true" />
              {actualStudentCount !== null
                ? `${actualStudentCount} ${actualStudentCount === 1 ? 'student' : 'students'}`
                : 'Student count unavailable'}
            </span>
          </div>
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
            disabled={manageClasses.length === 0}
            leftIcon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
          >
            Promote Class
          </Button>
          {selectedStudents.length > 0 ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setPromoteMode({ type: 'selected', students: selectedStudents })}
              disabled={manageClasses.length === 0}
              leftIcon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
            >
              Promote Selected ({selectedStudents.length})
            </Button>
          ) : null}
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

      <DataTable
        columns={columns}
        data={students}
        getRowId={(row) => row.id}
        isLoading={manageQuery.isLoading}
        errorMessage={manageQuery.isError ? normalizeApiError(manageQuery.error).message : null}
        onRetry={() => void manageQuery.refetch()}
        emptyTitle="No students in this section"
        emptyDescription={`No students are currently assigned to ${resolvedClassName} — Section ${resolvedSectionName}.`}
        searchable
        searchPlaceholder="Search by student name or Admission ID..."
        filterRow={(row, query) => {
          const hay = `${row.name} ${row.admId ?? ''} ${row.admNumber ?? ''}`.toLowerCase();
          return hay.includes(query);
        }}
        pageSize={10}
        selectable
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        caption={`Students in ${resolvedClassName} Section ${resolvedSectionName}`}
        renderRowActions={(row) => (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDetailsStudent(row)}
              aria-label={`View details for ${row.name}`}
              leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Details
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReassignStudent(row)}
              disabled={manageClasses.length === 0}
              aria-label={`Reassign ${row.name}`}
              leftIcon={<Repeat className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Reassign
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPromoteMode({ type: 'single', student: row })}
              disabled={manageClasses.length === 0}
              aria-label={`Promote ${row.name}`}
              leftIcon={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Promote
            </Button>
          </div>
        )}
      />

      <StudentOnboardingDialog
        open={onboardOpen}
        schoolId={schoolId}
        initialClassId={classIdNum}
        initialSectionId={sectionIdNum}
        onClose={() => setOnboardOpen(false)}
      />

      <StudentDetailsDialog student={detailsStudent} onClose={() => setDetailsStudent(null)} />

      <StudentReassignDialog
        student={reassignStudent}
        schoolId={schoolId}
        classes={manageClasses}
        sections={manageSections}
        onClose={() => setReassignStudent(null)}
      />

      <StudentPromoteDialog
        mode={promoteMode}
        schoolId={schoolId}
        classes={manageClasses}
        sections={manageSections}
        onClose={() => setPromoteMode(null)}
        onSuccess={() => setSelectedIds([])}
      />
    </div>
  );
}
