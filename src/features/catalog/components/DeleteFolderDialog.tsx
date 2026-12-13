import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { CatalogFolderItem } from '@/api/contracts/catalog';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { useCatalogMutations } from '@/features/catalog/hooks/useCatalogQueries';

export interface DeleteFolderDialogProps {
  folder: CatalogFolderItem | null;
  schoolId: number | null;
  onClose: () => void;
}

export function DeleteFolderDialog({ folder, schoolId, onClose }: DeleteFolderDialogProps) {
  const { addToast } = useToast();
  const { deleteFolderMutation, invalidateCatalog } = useCatalogMutations(schoolId);

  const handleClose = () => {
    deleteFolderMutation.reset();
    onClose();
  };

  const handleConfirm = async () => {
    if (!folder || deleteFolderMutation.isPending) return;
    try {
      await deleteFolderMutation.mutateAsync(folder.id);
      addToast({
        title: 'Folder deleted',
        description: `${folder.name} has been deleted.`,
        variant: 'success',
      });
      handleClose();
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (normalized.code === 'NETWORK_ERROR' || normalized.code === 'TIMEOUT') {
        await invalidateCatalog();
      }
    }
  };

  const mutationError = deleteFolderMutation.error
    ? normalizeApiError(deleteFolderMutation.error).message
    : null;

  return (
    <Dialog
      open={Boolean(folder)}
      onClose={handleClose}
      title="Delete Folder"
      description="Permanent folder deletion requires explicit confirmation."
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            isLoading={deleteFolderMutation.isPending}
            disabled={deleteFolderMutation.isPending}
            onClick={() => void handleConfirm()}
          >
            Confirm Delete Folder
          </Button>
        </div>
      }
    >
      {folder ? (
        <div className="space-y-4">
          {mutationError ? (
            <Alert variant="destructive" title="Deletion failed">
              {mutationError}
            </Alert>
          ) : null}

          <div className="rounded-lg border border-border bg-surface-muted p-3 text-sm">
            <div>
              <span className="text-muted-foreground">Folder:</span>{' '}
              <strong className="text-foreground">{folder.name}</strong>
            </div>
            <div className="mt-1">
              <span className="text-muted-foreground">Item Count:</span>{' '}
              <strong className="text-foreground">
                {folder.itemCount !== null ? folder.itemCount : 'Unknown'}
              </strong>
            </div>
          </div>

          <Alert variant="warning" title="Confirm permanent deletion">
            Deleting <strong>{folder.name}</strong> is irreversible.{' '}
            {folder.itemCount === null
              ? 'Folder contents are not fully known; the backend enforces deletion restrictions.'
              : folder.itemCount > 0
                ? `This folder reports ${folder.itemCount} item(s).`
                : 'This folder reports 0 items.'}
          </Alert>
        </div>
      ) : null}
    </Dialog>
  );
}
