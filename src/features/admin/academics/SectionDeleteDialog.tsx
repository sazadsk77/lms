import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { AcademicSectionSummary } from '@/api/contracts/academics';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { useAcademicMutations } from '@/features/admin/academics/useAcademicQueries';

export interface SectionDeleteDialogProps {
  section: AcademicSectionSummary | null;
  onClose: () => void;
}

export function SectionDeleteDialog({ section, onClose }: SectionDeleteDialogProps) {
  const { addToast } = useToast();
  const { deleteSectionMutation, invalidateAcademicAndDependentQueries } = useAcademicMutations();

  const isOccupied =
    section !== null && section.studentStrength !== null && section.studentStrength > 0;

  const handleClose = () => {
    deleteSectionMutation.reset();
    onClose();
  };

  const handleConfirmDelete = async () => {
    if (!section || isOccupied || deleteSectionMutation.isPending) return;
    try {
      await deleteSectionMutation.mutateAsync(section.id);
      addToast({
        title: 'Section deleted',
        description: `Section ${section.name} has been removed.`,
        variant: 'success',
      });
      handleClose();
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (normalized.code === 'NETWORK_ERROR' || normalized.code === 'TIMEOUT') {
        await invalidateAcademicAndDependentQueries();
      }
    }
  };

  const mutationError = deleteSectionMutation.error
    ? normalizeApiError(deleteSectionMutation.error).message
    : null;

  return (
    <Dialog
      open={Boolean(section)}
      onClose={handleClose}
      title="Delete Section"
      description="Only unused sections without enrolled students can be deleted."
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void handleConfirmDelete()}
            disabled={isOccupied || deleteSectionMutation.isPending}
            isLoading={deleteSectionMutation.isPending}
          >
            Confirm Delete Section
          </Button>
        </div>
      }
    >
      {section ? (
        <div className="space-y-4">
          {mutationError ? (
            <Alert variant="destructive" title="Deletion failed">
              {mutationError}
            </Alert>
          ) : null}

          <div className="rounded-lg border border-border bg-surface-muted p-3 text-sm">
            <div>
              <span className="text-muted-foreground">Section:</span>{' '}
              <span className="font-semibold text-foreground">{section.name}</span>
            </div>
            <div className="mt-1">
              <span className="text-muted-foreground">Class:</span>{' '}
              <span className="font-medium text-foreground">
                {section.className ?? (section.classId ? `Class #${section.classId}` : 'Unknown')}
              </span>
            </div>
            <div className="mt-1">
              <span className="text-muted-foreground">Enrolled Students:</span>{' '}
              <span className="font-medium text-foreground">
                {section.studentStrength !== null ? section.studentStrength : 'Unavailable'}
              </span>
            </div>
          </div>

          {isOccupied ? (
            <Alert variant="warning" title="Section in use">
              This section currently has {section.studentStrength} enrolled student(s) and cannot be
              deleted. Reassign or promote enrolled students first.
            </Alert>
          ) : section.studentStrength === null ? (
            <Alert variant="warning" title="Usage count unavailable">
              Student strength is not reported in the current response. The backend will reject
              deletion if students are still enrolled in this section.
            </Alert>
          ) : (
            <Alert variant="warning" title="Confirm permanent removal">
              This action permanently deletes unused section <strong>{section.name}</strong>.
            </Alert>
          )}
        </div>
      ) : null}
    </Dialog>
  );
}
