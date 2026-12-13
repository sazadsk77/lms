import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { AddVideoPayload } from '@/api/contracts/videos';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Input } from '@/components/ui/Input';
import { useVideoMutations } from '@/features/videos/hooks/useVideoQueries';
import { validateSafeMediaUrl } from '@/utils/videoUrl';

const addVideoSchema = z.object({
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

type AddVideoFormValues = z.infer<typeof addVideoSchema>;

const DEFAULT_VALUES: AddVideoFormValues = {
  title: '',
  video_url: '',
  thumbnail_url: '',
};

export interface AddVideoDialogProps {
  open: boolean;
  folderId: number;
  folderName: string;
  schoolId: number | null;
  owner: string | null;
  onClose: () => void;
}

export function AddVideoDialog({
  open,
  folderId,
  folderName,
  schoolId,
  owner,
  onClose,
}: AddVideoDialogProps) {
  const { addToast } = useToast();
  const { addVideoMutation } = useVideoMutations(schoolId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddVideoFormValues>({
    resolver: zodResolver(addVideoSchema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    if (open) {
      reset(DEFAULT_VALUES);
      addVideoMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleClose = () => {
    reset(DEFAULT_VALUES);
    addVideoMutation.reset();
    onClose();
  };

  const onSubmit = async (values: AddVideoFormValues) => {
    if (folderId <= 0 || addVideoMutation.isPending) return;

    const payload: AddVideoPayload = {
      title: values.title.trim(),
      video_url: values.video_url.trim(),
      folder_id: folderId,
    };
    if (values.thumbnail_url && values.thumbnail_url.trim().length > 0) {
      payload.thumbnail_url = values.thumbnail_url.trim();
    }
    if (schoolId !== null) payload.school_id = schoolId;
    if (owner) payload.created_by = owner;

    try {
      await addVideoMutation.mutateAsync(payload);
      addToast({
        title: 'Video added',
        description: `${payload.title} was created in draft status.`,
        variant: 'success',
      });
      handleClose();
    } catch {
      // Surfaced via Alert below.
    }
  };

  const mutationError = addVideoMutation.error
    ? normalizeApiError(addVideoMutation.error).message
    : null;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Add Video URL"
      description={`Folder: ${folderName}`}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {mutationError ? (
          <Alert variant="destructive" title="Could not add video">
            {mutationError}
          </Alert>
        ) : null}

        <Alert variant="info" title="Draft publication lifecycle">
          Newly added videos start in <strong>Draft</strong> status and are automatically published
          once at least one MCQ is added.
        </Alert>

        <FormField
          label="Video Title"
          htmlFor="add-video-title"
          required
          error={errors.title?.message}
        >
          <Input
            id="add-video-title"
            placeholder="e.g., Quadratic Equations — Part 1"
            hasError={Boolean(errors.title)}
            {...register('title')}
          />
        </FormField>

        <FormField
          label="Video URL"
          htmlFor="add-video-url"
          required
          description="Supports YouTube URLs and external HTTPS video URLs."
          error={errors.video_url?.message}
        >
          <Input
            id="add-video-url"
            placeholder="https://www.youtube.com/watch?v=..."
            hasError={Boolean(errors.video_url)}
            {...register('video_url')}
          />
        </FormField>

        <FormField
          label="Thumbnail URL (Optional)"
          htmlFor="add-video-thumbnail"
          error={errors.thumbnail_url?.message}
        >
          <Input
            id="add-video-thumbnail"
            placeholder="https://..."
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
            isLoading={isSubmitting || addVideoMutation.isPending}
            disabled={isSubmitting || addVideoMutation.isPending || folderId <= 0}
          >
            Add Video
          </Button>
        </FormActions>
      </form>
    </Dialog>
  );
}
