import {
  ArrowLeft,
  ChevronRight,
  Eye,
  FolderKanban,
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { AcademicSectionSummary } from '@/api/contracts/academics';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Input';
import { PageTitle } from '@/components/ui/Typography';
import { SectionCreationDialog } from '@/features/admin/academics/SectionCreationDialog';
import { SectionDeleteDialog } from '@/features/admin/academics/SectionDeleteDialog';
import {
  useAcademicClassesQuery,
  useAcademicSectionsQuery,
} from '@/features/admin/academics/useAcademicQueries';
import { getClassTeachers, resolveClassFolderId } from '@/features/enrollments/classFolderUtils';
import { useClassContentQueries } from '@/features/enrollments/hooks/useEnrollmentQueries';

export function ClassDetailsPage() {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();
  const parsedClassId = Number(classId ?? '');
  const isValidClassId = Number.isInteger(parsedClassId) && parsedClassId > 0;
  const classIdNum = isValidClassId ? parsedClassId : null;

  const [searchQuery, setSearchQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailsSection, setDetailsSection] = useState<AcademicSectionSummary | null>(null);
  const [deleteSection, setDeleteSection] = useState<AcademicSectionSummary | null>(null);

  const { schoolId, classesQuery } = useAcademicClassesQuery();
  const { sectionsQuery } = useAcademicSectionsQuery(classIdNum);
  const initialContentQueries = useClassContentQueries(null);
  const catalogClasses = useMemo(
    () => initialContentQueries.catalogClassesQuery.data ?? [],
    [initialContentQueries.catalogClassesQuery.data],
  );
  const rootFolders = useMemo(
    () => initialContentQueries.rootTreeQuery.data?.folders ?? [],
    [initialContentQueries.rootTreeQuery.data?.folders],
  );

  const classes = useMemo(() => {
    const fromClasses = classesQuery.data?.classes ?? [];
    if (fromClasses.length > 0) return fromClasses;
    return sectionsQuery.data?.classes ?? [];
  }, [classesQuery.data?.classes, sectionsQuery.data?.classes]);

  const selectedClass = useMemo(
    () => (classIdNum !== null ? (classes.find((c) => c.id === classIdNum) ?? null) : null),
    [classes, classIdNum],
  );

  const teachers = useMemo(
    () => sectionsQuery.data?.teachers ?? [],
    [sectionsQuery.data?.teachers],
  );

  const classSections = useMemo(() => {
    if (classIdNum === null) return [];
    const all = sectionsQuery.data?.sections ?? [];
    return all.filter(
      (s) =>
        s.classId === classIdNum ||
        (s.classId === null && selectedClass !== null && s.className === selectedClass.className),
    );
  }, [sectionsQuery.data?.sections, classIdNum, selectedClass]);

  const classFolderId = useMemo(
    () => resolveClassFolderId(selectedClass, catalogClasses, rootFolders),
    [selectedClass, catalogClasses, rootFolders],
  );
  const classContentQueries = useClassContentQueries(classFolderId);
  const classSubfolders = useMemo(
    () =>
      (classContentQueries.classTreeQuery.data?.folders ?? []).filter(
        (f) => f.id !== classFolderId,
      ),
    [classContentQueries.classTreeQuery.data?.folders, classFolderId],
  );
  const classTeachers = useMemo(
    () => getClassTeachers(classIdNum, sectionsQuery.data?.sections ?? []),
    [classIdNum, sectionsQuery.data?.sections],
  );

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return classSections;
    return classSections.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.teacherName ?? '').toLowerCase().includes(q) ||
        (s.teacherId ?? '').toLowerCase().includes(q),
    );
  }, [classSections, searchQuery]);

  if (schoolId === null) {
    return (
      <div className="space-y-6">
        <PageTitle>Class Sections</PageTitle>
        <Alert variant="destructive" title="School context missing">
          Your administrator account does not have an assigned school identifier. Academic
          management operations are disabled for safety.
        </Alert>
      </div>
    );
  }

  const classNotFound =
    !isValidClassId ||
    (!classesQuery.isLoading &&
      !classesQuery.isError &&
      !sectionsQuery.isLoading &&
      classes.length > 0 &&
      selectedClass === null);

  if (classNotFound) {
    return (
      <div className="space-y-6">
        <nav aria-label="Class breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm">
          <Link
            to="/admin/classes"
            className="font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Classes
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          <span className="font-medium text-foreground">Not found</span>
        </nav>

        <EmptyState
          icon={<Layers className="h-8 w-8 text-muted-foreground" aria-hidden="true" />}
          title="Class not found"
          description="The requested class could not be found in your school."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate('/admin/classes')}
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              Back to Classes
            </Button>
          }
        />
      </div>
    );
  }

  const resolvedClassName =
    selectedClass?.className ?? classSections[0]?.className ?? 'Class Sections';
  const resolvedMedium = selectedClass?.medium ?? classSections[0]?.medium ?? null;

  return (
    <div className="space-y-6">
      <nav aria-label="Class breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm">
        <Link
          to="/admin/classes"
          className="font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Classes
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        <span className="font-medium text-foreground">{resolvedClassName}</span>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate('/admin/classes')}
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              Back to Classes
            </Button>
            <PageTitle>{resolvedClassName}</PageTitle>
            {resolvedMedium ? (
              <Badge variant="outline" className="capitalize">
                {resolvedMedium}
              </Badge>
            ) : null}
          </div>
          {selectedClass ? (
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <FolderKanban className="h-3.5 w-3.5 text-primary/80" aria-hidden="true" />
                {`${classSections.length} ${classSections.length === 1 ? 'section' : 'sections'}`}
              </span>
              {selectedClass.studentStrength !== null ? (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-primary/80" aria-hidden="true" />
                  {`${selectedClass.studentStrength} ${selectedClass.studentStrength === 1 ? 'student' : 'students'}`}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled
            title="Backend support pending: PUT /onboard_class.php"
            leftIcon={<Pencil className="h-4 w-4" aria-hidden="true" />}
          >
            Edit Class
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled
            title="Backend support pending: DELETE /onboard_class.php"
            leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
          >
            Delete Class
          </Button>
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

      <p className="text-xs text-muted-foreground">
        Edit Class and Delete Class are currently disabled because backend support for{' '}
        <code>PUT/DELETE /onboard_class.php</code> is pending.
      </p>

      <Card>
        <CardContent className="space-y-3 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Assigned Content Folders</h2>
              <p className="text-xs text-muted-foreground">
                {classFolderId !== null
                  ? `Linked class folder tree covers all ${classSections.length} section(s) and students in ${resolvedClassName}.`
                  : 'No linked class.folder_id detected for this class yet.'}
              </p>
            </div>
            {classIdNum !== null ? (
              <Link
                to={`/admin/enrollments?class_id=${classIdNum}`}
                className="text-xs font-medium text-primary hover:underline"
              >
                Manage Class Content
              </Link>
            ) : null}
          </div>

          {classFolderId !== null ? (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">
                {rootFolders.find((f) => f.id === classFolderId)?.name ??
                  `${resolvedClassName} Content`}
              </Badge>
              {classSubfolders.map((folder) => (
                <Badge key={folder.id} variant="outline">
                  {folder.name}
                </Badge>
              ))}
            </div>
          ) : null}

          {classTeachers.length > 0 ? (
            <p className="text-xs text-muted-foreground">
              Assigned section teachers:{' '}
              {classTeachers
                .map((t) => `${t.teacherName} (${t.sectionNames.join(', ')})`)
                .join(' · ')}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {classSections.length > 0 ? (
        <Card>
          <CardContent className="pt-4">
            <div className="max-w-sm">
              <label
                htmlFor="class-sections-search"
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                Search Sections
              </label>
              <Input
                id="class-sections-search"
                type="search"
                placeholder="Search by section or class teacher..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
      ) : null}

      {sectionsQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
          <Skeleton className="h-36 w-full rounded-xl" />
        </div>
      ) : sectionsQuery.isError ? (
        <ErrorState
          message={normalizeApiError(sectionsQuery.error).message}
          onRetry={() => void sectionsQuery.refetch()}
        />
      ) : filteredSections.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-8 w-8 text-muted-foreground" aria-hidden="true" />}
          title="No sections found"
          description={
            searchQuery.trim()
              ? 'No sections match your search.'
              : `No sections have been added to ${resolvedClassName} yet.`
          }
          action={
            searchQuery.trim() ? (
              <Button type="button" variant="outline" size="sm" onClick={() => setSearchQuery('')}>
                Clear Search
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => setCreateOpen(true)}
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Add Section
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSections.map((sec) => (
            <Card
              key={sec.id}
              className="group transition-all hover:border-border-interactive hover:shadow-md"
            >
              <CardContent className="flex h-full flex-col justify-between gap-4 pt-5">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/classes/${classIdNum}/sections/${sec.id}`)}
                    aria-label={`Open section ${sec.name}`}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FolderKanban className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold text-foreground">
                        {sec.name}
                      </h2>
                      {sec.medium ? (
                        <Badge variant="outline" className="mt-1 capitalize">
                          {sec.medium}
                        </Badge>
                      ) : null}
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <IconButton
                      aria-label={`View details for section ${sec.name}`}
                      onClick={() => setDetailsSection(sec)}
                      icon={<Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                    />
                    <IconButton
                      aria-label={`Delete section ${sec.name}`}
                      onClick={() => setDeleteSection(sec)}
                      icon={<Trash2 className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/admin/classes/${classIdNum}/sections/${sec.id}`)}
                  className="flex w-full cursor-pointer items-end justify-between gap-3 rounded-lg border-t border-border pt-3 text-left text-xs text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <UserCheck
                        className="h-3.5 w-3.5 shrink-0 text-primary/80"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        Class Teacher: {sec.teacherName ?? sec.teacherId ?? 'Unassigned'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 shrink-0 text-primary/80" aria-hidden="true" />
                      <span>
                        {sec.studentStrength !== null
                          ? `${sec.studentStrength} ${sec.studentStrength === 1 ? 'student' : 'students'}`
                          : 'Strength unavailable'}
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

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
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {detailsSection && classIdNum !== null ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const secId = detailsSection.id;
                  setDetailsSection(null);
                  navigate(`/admin/classes/${classIdNum}/sections/${secId}`);
                }}
                leftIcon={<GraduationCap className="h-4 w-4" aria-hidden="true" />}
              >
                View Students
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={() => setDetailsSection(null)}>
              Close
            </Button>
          </div>
        }
      >
        {detailsSection ? (
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Class</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {detailsSection.className ?? resolvedClassName}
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
