import { useEffect, useMemo, useState } from 'react';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import {
  getDescendantFolderIds,
  type CatalogFolderItem,
  type MoveFolderPayload,
} from '@/api/contracts/catalog';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, Skeleton, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Select } from '@/components/ui/SelectionControls';
import {
  useCatalogMetadataQueries,
  useCatalogMutations,
} from '@/features/catalog/hooks/useCatalogQueries';

export interface MoveFolderDialogProps {
  folder: CatalogFolderItem | null;
  schoolId: number | null;
  owner: string | null;
  onClose: () => void;
}

export function MoveFolderDialog({ folder, schoolId, owner, onClose }: MoveFolderDialogProps) {
  const { addToast } = useToast();
  const { allFoldersQuery } = useCatalogMetadataQueries(schoolId, owner, Boolean(folder));
  const { moveFolderMutation, invalidateCatalog } = useCatalogMutations(schoolId);
  const [targetParentId, setTargetParentId] = useState<string>('root');
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (folder) {
      setTargetParentId(folder.parentFolderId !== null ? String(folder.parentFolderId) : 'root');
      setConfirming(false);
      moveFolderMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder]);

  const validDestinations = useMemo(() => {
    if (!folder || !allFoldersQuery.data) return [];
    const descendants = getDescendantFolderIds(allFoldersQuery.data.folders, folder.id);
    return allFoldersQuery.data.folders.filter((candidate) => {
      if (candidate.id === folder.id) return false;
      if (descendants.has(candidate.id)) return false;
      if (owner && candidate.owner && candidate.owner !== owner) return false;
      return true;
    });
  }, [folder, allFoldersQuery.data, owner]);

  const proposedParentNum = targetParentId === 'root' ? null : Number(targetParentId);
  const isNoOp = folder !== null && proposedParentNum === (folder.parentFolderId ?? null);

  const handleClose = () => {
    setConfirming(false);
    moveFolderMutation.reset();
    onClose();
  };

  const handleConfirmMove = async () => {
    if (!folder || isNoOp || moveFolderMutation.isPending) return;
    if (!confirming) {
      setConfirming(true);
      return;
    }

    const payload: MoveFolderPayload = {
      folder_id: folder.id,
      parent_folder_id: proposedParentNum,
    };
    if (schoolId !== null) payload.school_id = schoolId;

    try {
      await moveFolderMutation.mutateAsync(payload);
      addToast({
        title: 'Folder moved',
        description: `${folder.name} has been moved.`,
        variant: 'success',
      });
      handleClose();
    } catch (err) {
      setConfirming(false);
      const normalized = normalizeApiError(err);
      if (normalized.code === 'NETWORK_ERROR' || normalized.code === 'TIMEOUT') {
        await invalidateCatalog();
      }
    }
  };

  const mutationError = moveFolderMutation.error
    ? normalizeApiError(moveFolderMutation.error).message
    : null;

  const destinationLabel =
    targetParentId === 'root'
      ? 'Root Library'
      : (validDestinations.find((d) => String(d.id) === targetParentId)?.fullPath ??
        'Selected folder');

  return (
    <Dialog
      open={Boolean(folder)}
      onClose={handleClose}
      title="Move Folder"
      description="Move this folder to another valid parent within the same content owner."
    >
      {folder ? (
        <div className="space-y-4">
          {mutationError ? (
            <Alert variant="destructive" title="Move failed">
              {mutationError}
            </Alert>
          ) : null}

          {allFoldersQuery.data?.hasCycle ? (
            <Alert variant="warning" title="Tree integrity warning">
              Cyclic folder references were detected in backend data and excluded from destinations.
            </Alert>
          ) : null}

          <div className="rounded-lg border border-border bg-surface-muted p-3 text-xs text-muted-foreground">
            <div>
              Source: <strong className="text-foreground">{folder.name}</strong>
            </div>
            <div className="mt-1">
              Current Parent:{' '}
              <strong className="text-foreground">
                {folder.parentFolderId ? `Folder #${folder.parentFolderId}` : 'Root'}
              </strong>
            </div>
          </div>

          {allFoldersQuery.isLoading ? (
            <Skeleton className="h-9 w-full" />
          ) : (
            <FormField label="Destination Parent" htmlFor="move-folder-destination">
              <Select
                id="move-folder-destination"
                value={targetParentId}
                onChange={(e) => {
                  setTargetParentId(e.target.value);
                  setConfirming(false);
                }}
              >
                <option value="root">Root Library</option>
                {validDestinations.map((dest) => (
                  <option key={dest.id} value={String(dest.id)}>
                    {dest.fullPath}
                  </option>
                ))}
              </Select>
            </FormField>
          )}

          {confirming ? (
            <Alert variant="warning" title="Confirm folder move">
              Move <strong>{folder.name}</strong> into <strong>{destinationLabel}</strong>?
            </Alert>
          ) : null}

          <FormActions>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isNoOp || allFoldersQuery.isLoading || moveFolderMutation.isPending}
              isLoading={moveFolderMutation.isPending}
              onClick={() => void handleConfirmMove()}
            >
              {confirming ? 'Confirm Move' : 'Review Move'}
            </Button>
          </FormActions>
        </div>
      ) : null}
    </Dialog>
  );
}
