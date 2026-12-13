import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { CatalogVideoItem } from '@/api/contracts/catalog';
import {
  DraftStatusBadge,
  PublishedStatusBadge,
  UnknownStatusBadge,
} from '@/components/learning/CatalogComponents';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { useVideoMutations } from '@/features/videos/hooks/useVideoQueries';

export interface DeleteVideoDialogProps {
  video: CatalogVideoItem | null;
  folderId: number;
  folderName: string;
  schoolId: number | null;
  onClose: () => void;
}

export function DeleteVideoDialog({
  video,
  folderId,
  folderName,
  schoolId,
  onClose,
}: DeleteVideoDialogProps) {
  const { addToast } = useToast();
  const { deleteVideoMutation, invalidateCatalogAndVideos } = useVideoMutations(schoolId);

  const handleClose = () => {
    deleteVideoMutation.reset();
    onClose();
  };

  const handleConfirm = async () => {
    if (!video || deleteVideoMutation.isPending) return;
    try {
      await deleteVideoMutation.mutateAsync({
        vid: video.id,
        ...(folderId > 0 ? { folder_id: folderId } : {}),
      });
      addToast({
        title: 'Video deleted',
        description: `${video.title} was removed from the LMS catalog.`,
        variant: 'success',
      });
      handleClose();
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (normalized.code === 'NETWORK_ERROR' || normalized.code === 'TIMEOUT') {
        await invalidateCatalogAndVideos();
      }
    }
  };

  const mutationError = deleteVideoMutation.error
    ? normalizeApiError(deleteVideoMutation.error).message
    : null;

  return (
    <Dialog
      open={Boolean(video)}
      onClose={handleClose}
      title="Delete Video"
      description="Removing a video from the LMS requires explicit confirmation."
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            isLoading={deleteVideoMutation.isPending}
            disabled={deleteVideoMutation.isPending}
            onClick={() => void handleConfirm()}
          >
            Confirm Delete Video
          </Button>
        </div>
      }
    >
      {video ? (
        <div className="space-y-4">
          {mutationError ? (
            <Alert variant="destructive" title="Deletion failed">
              {mutationError}
            </Alert>
          ) : null}

          <div className="rounded-lg border border-border bg-surface-muted p-3 text-sm">
            <div>
              <span className="text-muted-foreground">Video:</span>{' '}
              <strong className="text-foreground">{video.title}</strong>
            </div>
            <div className="mt-1">
              <span className="text-muted-foreground">Folder:</span>{' '}
              <strong className="text-foreground">{folderName}</strong>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-muted-foreground">Status:</span>
              {video.status === 'published' ? (
                <PublishedStatusBadge />
              ) : video.status === 'draft' ? (
                <DraftStatusBadge />
              ) : (
                <UnknownStatusBadge />
              )}
            </div>
          </div>

          <Alert variant="warning" title="Confirm LMS video removal">
            This removes <strong>{video.title}</strong> from your LMS catalog. External media hosted
            on YouTube or third-party URLs is not deleted from its external host.
          </Alert>
        </div>
      ) : null}
    </Dialog>
  );
}
