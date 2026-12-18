import { useQueryClient } from '@tanstack/react-query';
import { Eye, FolderKey, Layers, Plus, RefreshCw, UserCheck, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type {
  EnrollmentRecord,
  EnrollmentStudentItem,
  FolderAccessItem,
} from '@/api/contracts/enrollments';
import { queryKeys } from '@/app/config/queryKeys';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/Button';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { Dialog } from '@/components/ui/Dialog';
import { Alert } from '@/components/ui/Feedback';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/NavigationPrimitives';
import { Select } from '@/components/ui/SelectionControls';
import { PageTitle } from '@/components/ui/Typography';
import { AssignAccessDialog } from '@/features/enrollments/components/AssignAccessDialog';
import { ClassContentAssignmentPanel } from '@/features/enrollments/components/ClassContentAssignmentPanel';
import {
  useEnrollmentQueries,
  type EnrollmentPortalTab,
} from '@/features/enrollments/hooks/useEnrollmentQueries';

export function AdminEnrollmentsPage() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const rawStudentParam = Number(searchParams.get('student_id') ?? '');
  const rawFolderParam = Number(searchParams.get('folder_id') ?? '');
  const rawClassParam = Number(searchParams.get('class_id') ?? '');
  const initialClassId =
    Number.isInteger(rawClassParam) && rawClassParam > 0 ? rawClassParam : null;
  const hasExplicitFilterParams =
    (Number.isInteger(rawStudentParam) && rawStudentParam > 0) ||
    (Number.isInteger(rawFolderParam) && rawFolderParam > 0);

  const [activeTab, setActiveTab] = useState<EnrollmentPortalTab>(
    initialClassId !== null
      ? 'class-content'
      : hasExplicitFilterParams
        ? 'enrollments'
        : 'class-content',
  );
  const [studentFilter, setStudentFilter] = useState<string>(
    Number.isInteger(rawStudentParam) && rawStudentParam > 0 ? String(rawStudentParam) : '',
  );
  const [folderFilter, setFolderFilter] = useState<string>(
    Number.isInteger(rawFolderParam) && rawFolderParam > 0 ? String(rawFolderParam) : '',
  );
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignDefaultStudentId, setAssignDefaultStudentId] = useState<number | null>(null);
  const [assignDefaultFolderId, setAssignDefaultFolderId] = useState<number | null>(null);
  const [detailsEnrollment, setDetailsEnrollment] = useState<EnrollmentRecord | null>(null);

  const { schoolId, scope, studentsQuery, enrollmentsQuery, folderAccessQuery } =
    useEnrollmentQueries(undefined, { activeTab, assignOpen });

  const students = useMemo(
    () => studentsQuery.data?.students ?? [],
    [studentsQuery.data?.students],
  );
  const enrollments = useMemo(
    () => enrollmentsQuery.data?.enrollments ?? [],
    [enrollmentsQuery.data?.enrollments],
  );
  const folderAccessItems = useMemo(
    () => folderAccessQuery.data?.items ?? [],
    [folderAccessQuery.data?.items],
  );

  // Validate URL student filter against authorized school students
  useEffect(() => {
    if (!studentFilter || students.length === 0) return;
    if (!students.some((s) => String(s.id) === studentFilter)) {
      setStudentFilter('');
    }
  }, [studentFilter, students]);

  const filteredEnrollments = useMemo(() => {
    return enrollments.filter((e) => {
      if (studentFilter && String(e.studentId ?? '') !== studentFilter) return false;
      if (folderFilter && String(e.folderId ?? '') !== folderFilter) return false;
      return true;
    });
  }, [enrollments, studentFilter, folderFilter]);

  const enrollmentColumns: readonly DataTableColumn<EnrollmentRecord>[] = [
    {
      key: 'studentName',
      header: 'Student',
      sortable: true,
      sortValue: (row) => (row.studentName ?? '').toLowerCase(),
      render: (row) => (
        <span className="font-medium text-foreground">
          {row.studentName ?? (row.studentId ? `Student #${row.studentId}` : 'Unknown')}
        </span>
      ),
    },
    {
      key: 'admId',
      header: 'Admission ID',
      render: (row) => row.admId ?? '—',
    },
    {
      key: 'folderName',
      header: 'Folder',
      sortable: true,
      sortValue: (row) => (row.folderName ?? '').toLowerCase(),
      render: (row) =>
        row.folderName ?? (row.folderId !== null ? `Folder #${row.folderId}` : 'Unknown'),
    },
    {
      key: 'accessType',
      header: 'Access Type',
      render: (row) =>
        row.accessType ? (
          <Badge variant="outline" className="capitalize">
            {row.accessType}
          </Badge>
        ) : (
          <span className="text-muted-foreground">Explicit</span>
        ),
    },
  ];

  const enrollmentsByStudentId = useMemo(() => {
    const map = new Map<number, EnrollmentRecord[]>();
    for (const enr of enrollments) {
      if (enr.studentId === null) continue;
      const list = map.get(enr.studentId) ?? [];
      list.push(enr);
      map.set(enr.studentId, list);
    }
    return map;
  }, [enrollments]);

  const filteredFolderAccessItems = useMemo(() => {
    if (!folderFilter) return folderAccessItems;
    return folderAccessItems.filter((item) => {
      if (String(item.folderId ?? '') === folderFilter) return true;
      const matched = enrollmentsByStudentId.get(item.studentId) ?? [];
      return matched.some((e) => String(e.folderId ?? '') === folderFilter);
    });
  }, [folderAccessItems, folderFilter, enrollmentsByStudentId]);

  const accessColumns: readonly DataTableColumn<FolderAccessItem>[] = [
    {
      key: 'studentName',
      header: 'Student',
      sortable: true,
      sortValue: (row) => row.studentName.toLowerCase(),
      render: (row) => <span className="font-medium text-foreground">{row.studentName}</span>,
    },
    {
      key: 'admId',
      header: 'Admission ID',
      render: (row) => row.admId ?? '—',
    },
    {
      key: 'classSection',
      header: 'Class / Section',
      render: (row) =>
        row.className ? `${row.className}${row.sectionName ? ` / ${row.sectionName}` : ''}` : '—',
    },
    {
      key: 'explicitFolders',
      header: 'Explicit Folder Grants',
      render: (row) => {
        const matched = enrollmentsByStudentId.get(row.studentId) ?? [];
        if (matched.length > 0) {
          return (
            <span className="text-xs text-foreground">
              {matched
                .map(
                  (m) => m.folderName ?? (m.folderId !== null ? `Folder #${m.folderId}` : 'Folder'),
                )
                .join(', ')}
            </span>
          );
        }
        return row.folderName ? (
          <span className="text-xs text-foreground">{row.folderName}</span>
        ) : (
          <span className="text-xs text-muted-foreground">Class folder only</span>
        );
      },
    },
    {
      key: 'accessSource',
      header: 'Access Status',
      render: (row) => {
        const matched = enrollmentsByStudentId.get(row.studentId) ?? [];
        if (row.accessSource === 'explicit' || row.hasAccess === true || matched.length > 0) {
          return (
            <Badge variant="success" className="capitalize">
              {row.accessSource === 'explicit' ? 'Explicit' : `Assigned (${matched.length || 1})`}
            </Badge>
          );
        }
        if (row.accessSource === 'implicit') {
          return <Badge variant="outline">Implicit Class</Badge>;
        }
        if (row.hasAccess === false) {
          return <Badge variant="outline">Not Assigned</Badge>;
        }
        return <Badge variant="outline">No Explicit Grant</Badge>;
      },
    },
  ];

  const studentColumns: readonly DataTableColumn<EnrollmentStudentItem>[] = [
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
      render: (row) => row.admId ?? row.admNumber ?? '—',
    },
    {
      key: 'className',
      header: 'Class',
      render: (row) => row.className ?? 'Unassigned',
    },
    {
      key: 'sectionName',
      header: 'Section',
      render: (row) => row.sectionName ?? 'Unassigned',
    },
  ];

  if (schoolId === null) {
    return (
      <div className="space-y-6">
        <div>
          <PageTitle>Student Enrollments &amp; Access</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage explicit student folder enrollments within your school.
          </p>
        </div>
        <Alert variant="destructive" title="School context missing">
          Your administrator account does not have an assigned school identifier. Enrollment
          operations are disabled for safety.
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <PageTitle>Content Assignment &amp; Enrollments</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Assign school content folders at the class level via linked class folder trees, or grant
            individual student folder access as an optional exception.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (activeTab === 'class-content') {
                void Promise.all([
                  queryClient.invalidateQueries({
                    queryKey: queryKeys.scoped(scope, 'class-content-classes').slice(0, 5),
                  }),
                  queryClient.invalidateQueries({
                    queryKey: queryKeys.scoped(scope, 'class-content-sections').slice(0, 5),
                  }),
                  queryClient.invalidateQueries({
                    queryKey: queryKeys.scoped(scope, 'class-content-catalog-classes').slice(0, 5),
                  }),
                  queryClient.invalidateQueries({
                    queryKey: queryKeys.scoped(scope, 'class-content-tree').slice(0, 5),
                  }),
                  queryClient.invalidateQueries({
                    queryKey: queryKeys.scoped(scope, 'class-content-all-folders').slice(0, 5),
                  }),
                ]);
              } else if (activeTab === 'enrollments') {
                void enrollmentsQuery.refetch();
                void studentsQuery.refetch();
              } else if (activeTab === 'folder-access') {
                void folderAccessQuery.refetch();
                void enrollmentsQuery.refetch();
              } else {
                void studentsQuery.refetch();
              }
            }}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setAssignDefaultStudentId(studentFilter ? Number(studentFilter) : null);
              setAssignDefaultFolderId(folderFilter ? Number(folderFilter) : null);
              setAssignOpen(true);
            }}
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Assign Access
          </Button>
        </div>
      </div>

      {activeTab === 'enrollments' || activeTab === 'folder-access' ? (
        <Card>
          <CardContent className="pt-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
              {activeTab === 'enrollments' ? (
                <div>
                  <label
                    htmlFor="enrollments-filter-student"
                    className="mb-1 block text-xs font-medium text-muted-foreground"
                  >
                    Filter by Student
                  </label>
                  <Select
                    id="enrollments-filter-student"
                    value={studentFilter}
                    onChange={(e) => setStudentFilter(e.target.value)}
                  >
                    <option value="">All students</option>
                    {students.map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        {s.name}
                        {s.admId ? ` (${s.admId})` : ''}
                      </option>
                    ))}
                  </Select>
                </div>
              ) : null}
              <div>
                <label
                  htmlFor="enrollments-filter-folder"
                  className="mb-1 block text-xs font-medium text-muted-foreground"
                >
                  Filter by Folder
                </label>
                <Select
                  id="enrollments-filter-folder"
                  value={folderFilter}
                  onChange={(e) => setFolderFilter(e.target.value)}
                >
                  <option value="">All folders</option>
                  {Array.from(
                    new Map(
                      enrollments
                        .filter((e) => e.folderId !== null)
                        .map((e) => [e.folderId!, e.folderName ?? `Folder #${e.folderId}`]),
                    ).entries(),
                  ).map(([fid, fname]) => (
                    <option key={fid} value={String(fid)}>
                      {fname}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Tabs
        defaultValue="class-content"
        value={activeTab}
        onValueChange={(next) => setActiveTab(next as EnrollmentPortalTab)}
      >
        <TabsList>
          <TabsTrigger value="class-content">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-4 w-4" aria-hidden="true" />
              Class Content
            </span>
          </TabsTrigger>
          <TabsTrigger value="enrollments">
            <span className="inline-flex items-center gap-1.5">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              Individual Access (Exception)
            </span>
          </TabsTrigger>
          <TabsTrigger value="folder-access">
            <span className="inline-flex items-center gap-1.5">
              <FolderKey className="h-4 w-4" aria-hidden="true" />
              Folder Access
            </span>
          </TabsTrigger>
          <TabsTrigger value="students">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4" aria-hidden="true" />
              Student Directory
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="class-content">
          {activeTab === 'class-content' ? (
            <ClassContentAssignmentPanel initialClassId={initialClassId} />
          ) : null}
        </TabsContent>

        <TabsContent value="enrollments">
          <DataTable
            columns={enrollmentColumns}
            data={filteredEnrollments}
            getRowId={(row) => row.id}
            isLoading={enrollmentsQuery.isLoading}
            errorMessage={
              enrollmentsQuery.isError ? normalizeApiError(enrollmentsQuery.error).message : null
            }
            onRetry={() => void enrollmentsQuery.refetch()}
            emptyTitle="No explicit enrollments found"
            emptyDescription="Students may still have implicit access to their assigned class folder."
            searchable
            searchPlaceholder="Search by student, admission ID, or folder..."
            filterRow={(row, q) =>
              (row.studentName ?? '').toLowerCase().includes(q) ||
              (row.admId ?? '').toLowerCase().includes(q) ||
              (row.folderName ?? '').toLowerCase().includes(q)
            }
            pageSize={10}
            caption="Explicit student folder enrollments"
            renderRowActions={(row) => (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setDetailsEnrollment(row)}
                aria-label={`View enrollment details for ${row.studentName ?? row.id}`}
                leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Details
              </Button>
            )}
          />
        </TabsContent>

        <TabsContent value="folder-access">
          <div className="space-y-4">
            <Alert variant="info" title="Folder Access Student Directory">
              Displays school students returned by{' '}
              <code>GET /folder_access.php?action=list_students</code> enriched with actual explicit
              folder enrollments. Implicit class-wide content is managed under the{' '}
              <strong>Class Content</strong> tab.
            </Alert>
            <DataTable
              columns={accessColumns}
              data={filteredFolderAccessItems}
              getRowId={(row) => `${row.studentId}-${row.folderId ?? 'none'}`}
              isLoading={folderAccessQuery.isLoading}
              errorMessage={
                folderAccessQuery.isError
                  ? normalizeApiError(folderAccessQuery.error).message
                  : null
              }
              onRetry={() => void folderAccessQuery.refetch()}
              emptyTitle="No folder access records"
              emptyDescription="No student records were returned for your school."
              searchable
              searchPlaceholder="Search by student or admission ID..."
              filterRow={(row, q) =>
                row.studentName.toLowerCase().includes(q) ||
                (row.admId ?? '').toLowerCase().includes(q)
              }
              pageSize={10}
              caption="Folder access directory"
            />
          </div>
        </TabsContent>

        <TabsContent value="students">
          <div className="space-y-4">
            {studentsQuery.data?.isIncomplete ? (
              <Alert variant="warning" title="Partial student list loaded">
                The backend returned a paginated student slice. Use Student Management for full
                class-by-class browsing if a student is not listed here.
              </Alert>
            ) : null}
            <DataTable
              columns={studentColumns}
              data={students}
              getRowId={(row) => row.id}
              isLoading={studentsQuery.isLoading}
              errorMessage={
                studentsQuery.isError ? normalizeApiError(studentsQuery.error).message : null
              }
              onRetry={() => void studentsQuery.refetch()}
              emptyTitle="No students found"
              emptyDescription="No students were returned for enrollment assignment."
              searchable
              searchPlaceholder="Search by student name or admission ID..."
              filterRow={(row, q) =>
                row.name.toLowerCase().includes(q) ||
                (row.admId ?? '').toLowerCase().includes(q) ||
                (row.admNumber ?? '').toLowerCase().includes(q)
              }
              pageSize={10}
              caption="Eligible school students"
              renderRowActions={(row) => (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setAssignDefaultStudentId(row.id);
                    setAssignDefaultFolderId(folderFilter ? Number(folderFilter) : null);
                    setAssignOpen(true);
                  }}
                  aria-label={`Assign folder access to ${row.name}`}
                >
                  Assign Folder
                </Button>
              )}
            />
          </div>
        </TabsContent>
      </Tabs>

      <AssignAccessDialog
        open={assignOpen}
        schoolId={schoolId}
        students={students}
        existingEnrollments={enrollments}
        defaultStudentId={assignDefaultStudentId}
        defaultFolderId={assignDefaultFolderId}
        onClose={() => setAssignOpen(false)}
      />

      <Dialog
        open={Boolean(detailsEnrollment)}
        onClose={() => setDetailsEnrollment(null)}
        title="Enrollment Details"
        description="Read-only explicit folder enrollment record."
        footer={
          <Button type="button" variant="outline" onClick={() => setDetailsEnrollment(null)}>
            Close
          </Button>
        }
      >
        {detailsEnrollment ? (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Student</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {detailsEnrollment.studentName ?? `Student #${detailsEnrollment.studentId ?? '—'}`}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Admission ID</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {detailsEnrollment.admId ?? 'Unavailable'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Folder</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {detailsEnrollment.folderName ?? `Folder #${detailsEnrollment.folderId ?? '—'}`}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Access Type</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {detailsEnrollment.accessType ?? 'Explicit'}
              </dd>
            </div>
          </dl>
        ) : null}
      </Dialog>
    </div>
  );
}
