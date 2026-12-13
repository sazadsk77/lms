import { useEffect, useMemo, useState } from 'react';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { CatalogVideoItem } from '@/api/contracts/catalog';
import type { MoveVideoPayload } from '@/api/contracts/videos';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, Skeleton, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Select } from '@/components/ui/SelectionControls';
import { useCatalogMetadataQueries } from '@/features/catalog/hooks/useCatalogQueries';
import { useVideoMutations } from '@/features/videos/hooks/useVideoQueries';

export interface MoveVideoDialogProps {
  video: CatalogVideoItem | null;
  currentFolderId: number;
  currentFolderName: string;
  schoolId: number | null;
  owner: string | null;
  onClose: () => void;
}

export function MoveVideoDialog({
  video,
  currentFolderId,
  currentFolderName,
  schoolId,
  owner,
  onClose,
}: MoveVideoDialogProps) {
  const { addToast } = useToast();
  const { allFoldersQuery } = useCatalogMetadataQueries(schoolId, owner, Boolean(video));
  const { moveVideoMutation, invalidateCatalogAndVideos } = useVideoMutations(schoolId);
  const [targetFolderId, setTargetFolderId] = useState<string>('');
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (video) {
      setTargetFolderId('');
      setConfirming(false);
      moveVideoMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video]);

  const validDestinations = useMemo(() => {
    if (!allFoldersQuery.data) return [];
    return allFoldersQuery.data.folders.filter((f) => {
      if (f.id === currentFolderId) return false;
      if (owner && f.owner && f.owner !== owner) return false;
      return true;
    });
  }, [allFoldersQuery.data, currentFolderId, owner]);

  const targetIdNum = targetFolderId ? Number(targetFolderId) : null;
  const isInvalidOrNoOp =
    targetIdNum === null ||
    targetIdNum === currentFolderId ||
    !validDestinations.some((d) => d.id === targetIdNum);

  const handleClose = () => {
    setConfirming(false);
    moveVideoMutation.reset();
    onClose();
  };

  const handleConfirmMove = async () => {
    if (!video || isInvalidOrNoOp || moveVideoMutation.isPending) return;
    if (!confirming) {
      setConfirming(true);
      return;
    }

    const payload: MoveVideoPayload = {
      video_id: video.id,
      target_folder_id: targetIdNum!,
    };
    if (schoolId !== null) payload.school_id = schoolId;

    try {
      await moveVideoMutation.mutateAsync(payload);
      addToast({
        title: 'Video moved',
        description: `${video.title} was moved to the selected folder.`,
        variant: 'success',
      });
      handleClose();
    } catch (err) {
      setConfirming(false);
      const normalized = normalizeApiError(err);
      if (normalized.code === 'NETWORK_ERROR' || normalized.code === 'TIMEOUT') {
        await invalidateCatalogAndVideos();
      }
    }
  };

  const mutationError = moveVideoMutation.error
    ? normalizeApiError(moveVideoMutation.error).message
    : null;

  const destinationLabel =
    validDestinations.find((d) => d.id === targetIdNum)?.fullPath ?? 'Selected folder';

  return (
    <Dialog
      open={Boolean(video)}
      onClose={handleClose}
      title="Move Video"
      description="Move this video to another authorized folder within the same content owner."
    >
      {video ? (
        <div className="space-y-4">
          {mutationError ? (
            <Alert variant="destructive" title="Move failed">
              {mutationError}
            </Alert>
          ) : null}

          <div className="rounded-lg border border-border bg-surface-muted p-3 text-xs text-muted-foreground">
            <div>
              Video: <strong className="text-foreground">{video.title}</strong>
            </div>
            <div className="mt-1">
              Current Folder: <strong className="text-foreground">{currentFolderName}</strong>
            </div>
          </div>

          {allFoldersQuery.isLoading ? (
            <Skeleton className="h-9 w-full" />
          ) : (
            <FormField label="Target Folder" htmlFor="move-video-destination">
              <Select
                id="move-video-destination"
                value={targetFolderId}
                onChange={(e) => {
                  setTargetFolderId(e.target.value);
                  setConfirming(false);
                }}
              >
                <option value="">Select destination folder</option>
                {validDestinations.map((dest) => (
                  <option key={dest.id} value={String(dest.id)}>
                    {dest.fullPath}
                  </option>
                ))}
              </Select>
            </FormField>
          )}

          {confirming ? (
            <Alert variant="warning" title="Confirm video move">
              Move <strong>{video.title}</strong> to <strong>{destinationLabel}</strong>?
            </Alert>
          ) : null}

          <FormActions>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isInvalidOrNoOp || allFoldersQuery.isLoading || moveVideoMutation.isPending}
              isLoading={moveVideoMutation.isPending}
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
