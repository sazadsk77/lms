import { useEffect, useMemo, useState } from 'react';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { EnrollmentRecord, EnrollmentStudentItem } from '@/api/contracts/enrollments';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, Skeleton, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/SelectionControls';
import { useCatalogMetadataQueries } from '@/features/catalog/hooks/useCatalogQueries';
import { useAccessMutations } from '@/features/enrollments/hooks/useEnrollmentQueries';

export interface AssignAccessDialogProps {
  open: boolean;
  schoolId: number | null;
  students: readonly EnrollmentStudentItem[];
  existingEnrollments: readonly EnrollmentRecord[];
  defaultFolderId?: number | null;
  defaultStudentId?: number | null;
  onClose: () => void;
}

export function AssignAccessDialog({
  open,
  schoolId,
  students,
  existingEnrollments,
  defaultFolderId = null,
  defaultStudentId = null,
  onClose,
}: AssignAccessDialogProps) {
  const { addToast } = useToast();
  const { allFoldersQuery } = useCatalogMetadataQueries(schoolId, null, open);
  const { grantStudentAccessMutation, invalidateEnrollmentQueries } = useAccessMutations();

  const [folderId, setFolderId] = useState<string>('');
  const [studentId, setStudentId] = useState<string>('');
  const [studentSearch, setStudentSearch] = useState<string>('');
  const [confirming, setConfirming] = useState(false);

  const authorizedFolders = useMemo(() => {
    const list = allFoldersQuery.data?.folders ?? [];
    return list.filter((f) => {
      if (schoolId !== null && f.schoolId !== null && f.schoolId !== schoolId) {
        return false;
      }
      return true;
    });
  }, [allFoldersQuery.data?.folders, schoolId]);

  useEffect(() => {
    if (open) {
      setFolderId(defaultFolderId && defaultFolderId > 0 ? String(defaultFolderId) : '');
      setStudentId(defaultStudentId && defaultStudentId > 0 ? String(defaultStudentId) : '');
      setStudentSearch('');
      setConfirming(false);
      grantStudentAccessMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultFolderId, defaultStudentId]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.admId ?? '').toLowerCase().includes(q) ||
        (s.admNumber ?? '').toLowerCase().includes(q),
    );
  }, [students, studentSearch]);

  const folderIdNum = folderId ? Number(folderId) : null;
  const studentIdNum = studentId ? Number(studentId) : null;

  const isDuplicateAssignment = useMemo(() => {
    if (!folderIdNum || !studentIdNum) return false;
    return existingEnrollments.some(
      (e) => e.folderId === folderIdNum && e.studentId === studentIdNum,
    );
  }, [existingEnrollments, folderIdNum, studentIdNum]);

  const selectedFolder = authorizedFolders.find((f) => f.id === folderIdNum) ?? null;
  const selectedStudent = students.find((s) => s.id === studentIdNum) ?? null;

  const handleClose = () => {
    setConfirming(false);
    grantStudentAccessMutation.reset();
    onClose();
  };

  const handleSubmit = async () => {
    if (
      schoolId === null ||
      !selectedFolder ||
      !selectedStudent ||
      isDuplicateAssignment ||
      grantStudentAccessMutation.isPending
    ) {
      return;
    }
    if (!confirming) {
      setConfirming(true);
      return;
    }

    try {
      await grantStudentAccessMutation.mutateAsync({
        student_id: selectedStudent.id,
        folder_id: selectedFolder.id,
      });
      addToast({
        title: 'Folder access granted',
        description: `${selectedStudent.name} now has explicit access to ${selectedFolder.name}.`,
        variant: 'success',
      });
      handleClose();
    } catch (err) {
      setConfirming(false);
      const normalized = normalizeApiError(err);
      if (normalized.code === 'NETWORK_ERROR' || normalized.code === 'TIMEOUT') {
        await invalidateEnrollmentQueries();
      }
    }
  };

  const mutationError = grantStudentAccessMutation.error
    ? normalizeApiError(grantStudentAccessMutation.error).message
    : null;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Assign Folder Access"
      description="Grant a student explicit access to an authorized folder."
    >
      <div className="space-y-4">
        {mutationError ? (
          <Alert variant="destructive" title="Assignment failed">
            {mutationError}
          </Alert>
        ) : null}

        {allFoldersQuery.isLoading ? (
          <Skeleton className="h-9 w-full" />
        ) : allFoldersQuery.isError ? (
          <Alert variant="destructive" title="Folders unavailable">
            {normalizeApiError(allFoldersQuery.error).message}
          </Alert>
        ) : (
          <FormField label="Authorized Folder" htmlFor="assign-access-folder" required>
            <Select
              id="assign-access-folder"
              value={folderId}
              onChange={(e) => {
                setFolderId(e.target.value);
                setConfirming(false);
              }}
            >
              <option value="">Select folder</option>
              {authorizedFolders.map((f) => (
                <option key={f.id} value={String(f.id)}>
                  {f.fullPath}
                  {f.owner === 'Superadmin' ? ' (Shared)' : ''}
                </option>
              ))}
            </Select>
          </FormField>
        )}

        <FormField label="Search Student" htmlFor="assign-access-student-search">
          <Input
            id="assign-access-student-search"
            type="search"
            placeholder="Search by name or admission ID..."
            value={studentSearch}
            onChange={(e) => setStudentSearch(e.target.value)}
          />
        </FormField>

        <FormField label="Student" htmlFor="assign-access-student" required>
          <Select
            id="assign-access-student"
            value={studentId}
            onChange={(e) => {
              setStudentId(e.target.value);
              setConfirming(false);
            }}
          >
            <option value="">Select student</option>
            {filteredStudents.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.name}
                {s.admId ? ` (${s.admId})` : ''}
                {s.className ? ` — ${s.className}` : ''}
              </option>
            ))}
          </Select>
        </FormField>

        {isDuplicateAssignment ? (
          <Alert variant="warning" title="Already enrolled">
            {selectedStudent?.name} already has an explicit enrollment for {selectedFolder?.name}.
          </Alert>
        ) : null}

        {confirming && selectedStudent && selectedFolder ? (
          <Alert variant="warning" title="Confirm access grant">
            Grant <strong>{selectedStudent.name}</strong> explicit access to{' '}
            <strong>{selectedFolder.fullPath}</strong>?
          </Alert>
        ) : null}

        <FormActions>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={
              !selectedFolder ||
              !selectedStudent ||
              isDuplicateAssignment ||
              grantStudentAccessMutation.isPending
            }
            isLoading={grantStudentAccessMutation.isPending}
            onClick={() => void handleSubmit()}
          >
            {confirming ? 'Confirm Grant Access' : 'Review Assignment'}
          </Button>
        </FormActions>
      </div>
    </Dialog>
  );
}
