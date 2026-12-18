import { Folder, FolderInput, FolderMinus, Layers, Lock, ShieldCheck, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { Button } from '@/components/ui/Button';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { ConfirmationDialog } from '@/components/ui/Dialog';
import { Alert, EmptyState, ErrorState, Skeleton, useToast } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/SelectionControls';
import { SectionHeading } from '@/components/ui/Typography';
import {
  buildClassFolderAssignmentView,
  getClassTeachers,
  resolveClassFolderId,
} from '@/features/enrollments/classFolderUtils';
import {
  useAccessMutations,
  useClassContentQueries,
} from '@/features/enrollments/hooks/useEnrollmentQueries';

interface ClassContentAssignmentPanelProps {
  initialClassId?: number | null;
}

export function ClassContentAssignmentPanel({ initialClassId }: ClassContentAssignmentPanelProps) {
  const { addToast } = useToast();
  const [selectedClassIdStr, setSelectedClassIdStr] = useState<string>(
    initialClassId && initialClassId > 0 ? String(initialClassId) : '',
  );
  const [selectedFolderIdStr, setSelectedFolderIdStr] = useState<string>('');
  const [detachTarget, setDetachTarget] = useState<{ id: number; name: string } | null>(null);

  const initialQueries = useClassContentQueries(null);
  const classes = useMemo(
    () => initialQueries.classesQuery.data?.classes ?? [],
    [initialQueries.classesQuery.data?.classes],
  );
  const sections = useMemo(
    () => initialQueries.sectionsQuery.data?.sections ?? [],
    [initialQueries.sectionsQuery.data?.sections],
  );
  const catalogClasses = useMemo(
    () => initialQueries.catalogClassesQuery.data ?? [],
    [initialQueries.catalogClassesQuery.data],
  );
  const rootFolders = useMemo(
    () => initialQueries.rootTreeQuery.data?.folders ?? [],
    [initialQueries.rootTreeQuery.data?.folders],
  );
  const flatFolders = useMemo(
    () => initialQueries.allFoldersQuery.data?.folders ?? [],
    [initialQueries.allFoldersQuery.data?.folders],
  );

  useEffect(() => {
    if (selectedClassIdStr && classes.some((c) => String(c.id) === selectedClassIdStr)) {
      return;
    }
    if (initialClassId && classes.some((c) => c.id === initialClassId)) {
      setSelectedClassIdStr(String(initialClassId));
      return;
    }
    if (!selectedClassIdStr && classes.length > 0) {
      setSelectedClassIdStr(String(classes[0]!.id));
    }
  }, [classes, initialClassId, selectedClassIdStr]);

  const selectedClass = useMemo(
    () => classes.find((c) => String(c.id) === selectedClassIdStr) ?? null,
    [classes, selectedClassIdStr],
  );

  const selectedClassFolderId = useMemo(
    () => resolveClassFolderId(selectedClass, catalogClasses, rootFolders),
    [selectedClass, catalogClasses, rootFolders],
  );

  const classTreeQueries = useClassContentQueries(selectedClassFolderId);
  const classTreeFolders = useMemo(
    () => classTreeQueries.classTreeQuery.data?.folders ?? [],
    [classTreeQueries.classTreeQuery.data?.folders],
  );

  const allClassFolderIds = useMemo(() => {
    const ids = new Set<number>();
    for (const c of classes) {
      const fid = resolveClassFolderId(c, catalogClasses, rootFolders);
      if (fid !== null) ids.add(fid);
    }
    for (const f of rootFolders) {
      if (f.classId !== null) ids.add(f.id);
    }
    return ids;
  }, [classes, catalogClasses, rootFolders]);

  const classSections = useMemo(
    () =>
      selectedClass
        ? sections.filter(
            (s) =>
              s.classId === selectedClass.id ||
              (s.classId === null && s.className === selectedClass.className),
          )
        : [],
    [sections, selectedClass],
  );

  const classTeachers = useMemo(
    () => getClassTeachers(selectedClass?.id ?? null, sections),
    [selectedClass?.id, sections],
  );

  const assignmentView = useMemo(
    () =>
      buildClassFolderAssignmentView({
        classId: selectedClass?.id ?? null,
        classFolderId: selectedClassFolderId,
        schoolId: initialQueries.schoolId,
        allClassFolderIds,
        rootFolders,
        classTreeFolders,
        flatFolders,
      }),
    [
      selectedClass?.id,
      selectedClassFolderId,
      initialQueries.schoolId,
      allClassFolderIds,
      rootFolders,
      classTreeFolders,
      flatFolders,
    ],
  );

  const { moveFolderMutation } = useAccessMutations();

  const handleAssignFolderToClass = async () => {
    if (
      !selectedClass ||
      selectedClassFolderId === null ||
      !selectedFolderIdStr ||
      initialQueries.schoolId === null
    ) {
      return;
    }
    const folderId = Number(selectedFolderIdStr);
    if (!Number.isInteger(folderId) || folderId <= 0) return;
    try {
      await moveFolderMutation.mutateAsync({
        folder_id: folderId,
        parent_folder_id: selectedClassFolderId,
        school_id: initialQueries.schoolId,
      });
      setSelectedFolderIdStr('');
      addToast({
        title: 'Content folder assigned to class',
        description: `Folder moved into ${selectedClass.className}'s class tree. All sections and enrolled/promoted students in this class inherit access.`,
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Unable to assign folder to class',
        description: normalizeApiError(err).message,
        variant: 'destructive',
      });
    }
  };

  const handleDetachFolder = async () => {
    if (!detachTarget || initialQueries.schoolId === null) return;
    try {
      await moveFolderMutation.mutateAsync({
        folder_id: detachTarget.id,
        parent_folder_id: null,
        school_id: initialQueries.schoolId,
      });
      addToast({
        title: 'Folder detached from class',
        description: `"${detachTarget.name}" was moved back to the school root library.`,
        variant: 'success',
      });
      setDetachTarget(null);
    } catch (err) {
      addToast({
        title: 'Unable to detach folder',
        description: normalizeApiError(err).message,
        variant: 'destructive',
      });
    }
  };

  if (initialQueries.classesQuery.isLoading || initialQueries.rootTreeQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (initialQueries.classesQuery.isError) {
    return (
      <ErrorState
        message={normalizeApiError(initialQueries.classesQuery.error).message}
        onRetry={() => void initialQueries.classesQuery.refetch()}
      />
    );
  }

  if (classes.length === 0) {
    return (
      <EmptyState
        title="No onboarded classes found"
        description="Create a class in Classes Management first to configure class-based content folders."
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <label
                htmlFor="class-content-class-select"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Target Class (All Sections &amp; Students)
              </label>
              <Select
                id="class-content-class-select"
                value={selectedClassIdStr}
                onChange={(e) => {
                  setSelectedClassIdStr(e.target.value);
                  setSelectedFolderIdStr('');
                }}
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={String(cls.id)}>
                    {cls.className}
                    {cls.medium ? ` (${cls.medium})` : ''}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label
                htmlFor="class-content-folder-select"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Assign Existing School Folder to Selected Class
              </label>
              <div className="flex flex-wrap gap-2">
                <Select
                  id="class-content-folder-select"
                  className="min-w-[220px] flex-1"
                  value={selectedFolderIdStr}
                  onChange={(e) => setSelectedFolderIdStr(e.target.value)}
                  disabled={
                    selectedClassFolderId === null ||
                    assignmentView.assignableSchoolFolders.length === 0
                  }
                >
                  <option value="">
                    {selectedClassFolderId === null
                      ? 'Class has no linked class.folder_id'
                      : assignmentView.assignableSchoolFolders.length === 0
                        ? 'No additional school folders available'
                        : 'Select school-owned content folder...'}
                  </option>
                  {assignmentView.assignableSchoolFolders.map((folder) => (
                    <option key={folder.id} value={String(folder.id)}>
                      {folder.fullPath || folder.name}
                    </option>
                  ))}
                </Select>
                <Button
                  type="button"
                  size="sm"
                  disabled={
                    selectedClassFolderId === null ||
                    !selectedFolderIdStr ||
                    moveFolderMutation.isPending
                  }
                  isLoading={moveFolderMutation.isPending}
                  onClick={() => void handleAssignFolderToClass()}
                  leftIcon={<FolderInput className="h-4 w-4" aria-hidden="true" />}
                >
                  Assign to Class
                </Button>
              </div>
            </div>
          </div>

          {selectedClass ? (
            <div className="grid gap-3 rounded-lg border border-border bg-surface-muted/40 p-3 sm:grid-cols-3">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Layers className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Sections Covered ({classSections.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {classSections.length > 0 ? (
                    classSections.map((sec) => (
                      <Badge key={sec.id} variant="outline">
                        {sec.name}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">No sections yet</span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Student Coverage</span>
                </div>
                <p className="text-xs text-foreground">
                  {selectedClass.studentStrength !== null
                    ? `${selectedClass.studentStrength} current student(s) + future admissions & promotions`
                    : 'All existing, newly admitted, and promoted students in this class'}
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>Verified Class Teachers</span>
                </div>
                {classTeachers.length > 0 ? (
                  <p className="text-xs text-foreground">
                    {classTeachers
                      .map((t) => `${t.teacherName} (${t.sectionNames.join(', ')})`)
                      .join(' · ')}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">No section teachers assigned</p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  Student learning access is separate from teacher content-authoring permissions
                  enforced by the backend.
                </p>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {selectedClassFolderId === null ? (
        <Alert variant="warning" title="No linked class folder detected (class.folder_id)">
          This class does not currently expose a linked <code>class.folder_id</code> or root{' '}
          <code>lms_folders.class_id</code> record from the backend. Implicit class content
          assignment requires a linked class folder.
        </Alert>
      ) : (
        <Card>
          <CardContent className="space-y-4 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <SectionHeading>
                  Assigned Content Folders for {selectedClass?.className}
                </SectionHeading>
                <p className="text-xs text-muted-foreground">
                  Nested folders, chapters, videos, and MCQs inside this class folder tree are
                  inherited by all students in the class.
                </p>
              </div>
              {selectedClass ? (
                <Link
                  to={`/admin/classes/${selectedClass.id}`}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  View Class Details
                </Link>
              ) : null}
            </div>

            {assignmentView.linkedRootFolder ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface p-3">
                <div className="flex items-center gap-2.5">
                  <Folder className="h-4 w-4 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {assignmentView.linkedRootFolder.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Implicit Class Root Folder · {assignmentView.assignedSubfolders.length}{' '}
                      subfolder(s)
                    </p>
                  </div>
                </div>
                <Badge variant="success">Active Class Tree</Badge>
              </div>
            ) : null}

            {classTreeQueries.classTreeQuery.isLoading ? (
              <Skeleton className="h-24 w-full rounded-lg" />
            ) : assignmentView.assignedSubfolders.length === 0 ? (
              <EmptyState
                title="No subfolders inside this class yet"
                description="Select a school-owned folder above to assign it to this class, or create chapters directly inside the Content Library."
              />
            ) : (
              <div className="divide-y divide-border rounded-lg border border-border">
                {assignmentView.assignedSubfolders.map((folder) => {
                  const isShared = folder.owner?.toLowerCase() === 'superadmin';
                  return (
                    <div
                      key={folder.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <Folder className="h-4 w-4 text-primary" aria-hidden="true" />
                        <div>
                          <p className="text-sm font-medium text-foreground">{folder.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {folder.itemCount !== null
                              ? `${folder.itemCount} item(s)`
                              : 'Nested content preserved'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isShared ? (
                          <Badge variant="outline">Shared Superadmin (Read-Only)</Badge>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setDetachTarget({ id: folder.id, name: folder.name })}
                            leftIcon={<FolderMinus className="h-3.5 w-3.5" aria-hidden="true" />}
                          >
                            Detach
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Alert variant="info" title="Shared Superadmin & Many-to-Many Class Access Scope">
        <div className="space-y-1 text-xs">
          <p>
            School-owned folders are assigned to a class by linking them under the class&apos;s
            implicit folder tree (<code>PUT /index.php?action=move_folder</code>), which the backend
            propagates across all sections, new admissions, and class promotions.
          </p>
          <p className="flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              Shared Superadmin folders ({assignmentView.sharedSuperadminFolders.length}) remain
              strictly read-only. Assigning an arbitrary folder to multiple classes simultaneously
              without moving it requires backend <code>class_folder_access</code> support (
              <code>GAP-014</code>).
            </span>
          </p>
        </div>
      </Alert>

      <ConfirmationDialog
        open={detachTarget !== null}
        onClose={() => setDetachTarget(null)}
        onConfirm={() => void handleDetachFolder()}
        title="Detach Folder from Class"
        description={`Move "${detachTarget?.name ?? ''}" out of ${selectedClass?.className ?? 'this class'} back to the school root library?`}
        confirmLabel="Detach Folder"
        isLoading={moveFolderMutation.isPending}
      />
    </div>
  );
}
