import { BookOpen, CalendarDays, Eye, Search, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { SubjectOption, TeacherRecord } from '@/api/contracts/teachers';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/Button';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, EmptyState, ErrorState } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Input';
import { useTeacherManagementQueries } from '@/features/admin/teachers/useTeacherQueries';

interface SubjectDirectoryRow {
  id: number;
  name: string;
  teachers: TeacherRecord[];
}

export function SubjectsPage() {
  const { schoolId, teachersQuery } = useTeacherManagementQueries();
  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<SubjectDirectoryRow | null>(null);

  const rows = useMemo<SubjectDirectoryRow[]>(() => {
    const subjects: SubjectOption[] = teachersQuery.data?.subjects ?? [];
    const teachers: TeacherRecord[] = teachersQuery.data?.teachers ?? [];
    return subjects.map((subj) => ({
      id: subj.id,
      name: subj.name,
      teachers: teachers.filter((t) => t.subjectId === subj.id),
    }));
  }, [teachersQuery.data]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        String(r.id).includes(q) ||
        r.teachers.some((t) => t.name.toLowerCase().includes(q)),
    );
  }, [rows, search]);

  const totalTeachersAssigned = useMemo(
    () => rows.reduce((sum, r) => sum + r.teachers.length, 0),
    [rows],
  );
  const unassignedCount = useMemo(() => rows.filter((r) => r.teachers.length === 0).length, [rows]);

  if (!schoolId) {
    return (
      <ErrorState
        title="School Context Required"
        message="Subject directory is locked to an authenticated School Admin with a valid school assignment."
      />
    );
  }

  const columns: DataTableColumn<SubjectDirectoryRow>[] = [
    {
      key: 'id',
      header: 'Subject ID',
      render: (row) => <span className="font-mono text-xs text-muted-foreground">#{row.id}</span>,
    },
    {
      key: 'name',
      header: 'Subject Name',
      render: (row) => <span className="font-medium text-foreground">{row.name}</span>,
    },
    {
      key: 'teachers',
      header: 'Associated Teachers',
      render: (row) =>
        row.teachers.length === 0 ? (
          <Badge variant="warning">No teachers onboarded</Badge>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{row.teachers.length}</Badge>
            <span className="text-xs text-muted-foreground">
              {row.teachers.map((t) => t.name).join(', ')}
            </span>
          </div>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            onClick={() => setSelectedSubject(row)}
          >
            Details
          </Button>
          <Link
            to="/admin/timetable"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-muted"
          >
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            Timetable
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Subjects</h1>
            <Badge variant="secondary">Read-only Catalog</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Backend-provided academic subjects for School #{schoolId} and their associated teachers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/teachers"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-surface px-3 text-sm font-medium text-foreground hover:bg-surface-muted"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Onboard Teachers
          </Link>
          <Link
            to="/admin/timetable"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Open Timetable
          </Link>
        </div>
      </div>

      <Alert variant="info" title="Backend Subject Management Scope">
        Academic subjects are provided by the backend catalog (`GET /onboard_teacher.php` and `GET
        /timetable.php`). Subject creation, editing, deletion, and modifying existing
        teacher-subject associations are unsupported by the current API.
      </Alert>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <div className="text-xs font-medium text-muted-foreground">Available Subjects</div>
            <div className="mt-1 text-2xl font-bold text-foreground">
              {teachersQuery.isLoading ? '—' : rows.length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs font-medium text-muted-foreground">
              Subject-Assigned Teachers
            </div>
            <div className="mt-1 text-2xl font-bold text-foreground">
              {teachersQuery.isLoading ? '—' : totalTeachersAssigned}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-xs font-medium text-muted-foreground">
              Subjects Without Teachers
            </div>
            <div className="mt-1 text-2xl font-bold text-foreground">
              {teachersQuery.isLoading ? '—' : unassignedCount}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search subjects or teachers…"
          aria-label="Search subjects"
          className="pl-9"
        />
      </div>

      {teachersQuery.isError ? (
        <ErrorState
          title="Unable to Load Subjects"
          message={normalizeApiError(teachersQuery.error).message}
          onRetry={() => void teachersQuery.refetch()}
        />
      ) : !teachersQuery.isLoading && rows.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-8 w-8 text-muted-foreground" />}
          title="No Subjects Returned by Backend"
          description="The backend did not return any subjects for this school yet."
        />
      ) : (
        <DataTable
          data={filteredRows}
          columns={columns}
          isLoading={teachersQuery.isLoading}
          emptyTitle="No matching subjects"
          emptyDescription="Try clearing or adjusting your search query."
          getRowId={(row) => String(row.id)}
        />
      )}

      <Dialog
        open={Boolean(selectedSubject)}
        onClose={() => setSelectedSubject(null)}
        title={selectedSubject ? selectedSubject.name : 'Subject Details'}
        description="Read-only backend subject metadata and associated teachers."
      >
        {selectedSubject ? (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-surface-muted/40 p-3 text-xs">
              <div>
                <div className="text-muted-foreground">Subject ID</div>
                <div className="font-mono font-semibold text-foreground">#{selectedSubject.id}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Subject Name</div>
                <div className="font-semibold text-foreground">{selectedSubject.name}</div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Associated Teachers ({selectedSubject.teachers.length})
              </h3>
              {selectedSubject.teachers.length === 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">
                  No teachers are currently onboarded for this subject. Onboard a teacher on{' '}
                  <Link to="/admin/teachers" className="font-medium text-primary underline">
                    Teachers Management
                  </Link>{' '}
                  to make them eligible for timetable assignment.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                  {selectedSubject.teachers.map((t) => (
                    <li key={t.id} className="flex items-center justify-between px-3 py-2 text-xs">
                      <div>
                        <div className="font-medium text-foreground">{t.name}</div>
                        <div className="text-muted-foreground">
                          {t.sctId ? `Staff Code: ${t.sctId}` : `Teacher #${t.id}`}
                          {t.qualification ? ` • ${t.qualification}` : ''}
                        </div>
                      </div>
                      <Badge variant="outline">Specialized</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
