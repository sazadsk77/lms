import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { CatalogVideoItem } from '@/api/contracts/catalog';
import type { UpdateVideoPayload } from '@/api/contracts/videos';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Input } from '@/components/ui/Input';
import { useVideoMutations } from '@/features/videos/hooks/useVideoQueries';
import { validateSafeMediaUrl } from '@/utils/videoUrl';

const editVideoSchema = z.object({
  title: z.string().trim().min(1, 'Video title is required.'),
  video_url: z
    .string()
    .trim()
    .superRefine((val, ctx) => {
      const check = validateSafeMediaUrl(val);
      if (!check.valid) {
        ctx.addIssue({ code: 'custom', message: check.reason ?? 'Invalid video URL.' });
      }
    }),
  thumbnail_url: z
    .string()
    .trim()
    .optional()
    .superRefine((val, ctx) => {
      if (!val) return;
      const check = validateSafeMediaUrl(val);
      if (!check.valid) {
        ctx.addIssue({ code: 'custom', message: check.reason ?? 'Invalid thumbnail URL.' });
      }
    }),
});

type EditVideoFormValues = z.infer<typeof editVideoSchema>;

export interface EditVideoDialogProps {
  video: CatalogVideoItem | null;
  folderId: number;
  schoolId: number | null;
  onClose: () => void;
}

export function EditVideoDialog({ video, folderId, schoolId, onClose }: EditVideoDialogProps) {
  const { addToast } = useToast();
  const { updateVideoMutation } = useVideoMutations(schoolId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EditVideoFormValues>({
    resolver: zodResolver(editVideoSchema),
    defaultValues: { title: '', video_url: '', thumbnail_url: '' },
  });

  useEffect(() => {
    if (video) {
      reset({
        title: video.title,
        video_url: video.videoUrl ?? '',
        thumbnail_url: video.thumbnailUrl ?? '',
      });
      updateVideoMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video]);

  const handleClose = () => {
    reset();
    updateVideoMutation.reset();
    onClose();
  };

  const onSubmit = async (values: EditVideoFormValues) => {
    if (!video || updateVideoMutation.isPending) return;

    const payload: UpdateVideoPayload = {
      video_id: video.id,
      title: values.title.trim(),
      video_url: values.video_url.trim(),
    };
    if (folderId > 0) payload.folder_id = folderId;
    if (schoolId !== null) payload.school_id = schoolId;
    if (values.thumbnail_url && values.thumbnail_url.trim().length > 0) {
      payload.thumbnail_url = values.thumbnail_url.trim();
    }

    try {
      await updateVideoMutation.mutateAsync(payload);
      addToast({
        title: 'Video updated',
        description: `${payload.title} has been updated.`,
        variant: 'success',
      });
      handleClose();
    } catch {
      // Surfaced via Alert below.
    }
  };

  const mutationError = updateVideoMutation.error
    ? normalizeApiError(updateVideoMutation.error).message
    : null;

  return (
    <Dialog
      open={Boolean(video)}
      onClose={handleClose}
      title="Edit Video"
      description="Update video title, source URL, or thumbnail URL."
    >
      {video ? (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {mutationError ? (
            <Alert variant="destructive" title="Update failed">
              {mutationError}
            </Alert>
          ) : null}

          <FormField
            label="Video Title"
            htmlFor="edit-video-title"
            required
            error={errors.title?.message}
          >
            <Input id="edit-video-title" hasError={Boolean(errors.title)} {...register('title')} />
          </FormField>

          <FormField
            label="Video URL"
            htmlFor="edit-video-url"
            required
            error={errors.video_url?.message}
          >
            <Input
              id="edit-video-url"
              hasError={Boolean(errors.video_url)}
              {...register('video_url')}
            />
          </FormField>

          <FormField
            label="Thumbnail URL (Optional)"
            htmlFor="edit-video-thumbnail"
            error={errors.thumbnail_url?.message}
          >
            <Input
              id="edit-video-thumbnail"
              hasError={Boolean(errors.thumbnail_url)}
              {...register('thumbnail_url')}
            />
          </FormField>

          <FormActions>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting || updateVideoMutation.isPending}
              disabled={isSubmitting || updateVideoMutation.isPending}
            >
              Save Changes
            </Button>
          </FormActions>
        </form>
      ) : null}
    </Dialog>
  );
}
