import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { CreateFolderPayload } from '@/api/contracts/catalog';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, Skeleton, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/SelectionControls';
import {
  useCatalogMetadataQueries,
  useCatalogMutations,
} from '@/features/catalog/hooks/useCatalogQueries';

const createFolderSchema = z.object({
  folder_name: z.string().trim().min(1, 'Folder name is required.'),
  class_id: z.string().optional(),
  teacher_id: z.string().optional(),
  thumbnail_url: z.string().optional(),
});

type CreateFolderFormValues = z.infer<typeof createFolderSchema>;

const DEFAULT_VALUES: CreateFolderFormValues = {
  folder_name: '',
  class_id: '',
  teacher_id: '',
  thumbnail_url: '',
};

export interface CreateFolderDialogProps {
  open: boolean;
  schoolId: number | null;
  owner: string | null;
  parentFolderId: number;
  parentFolderName: string;
  onClose: () => void;
}

export function CreateFolderDialog({
  open,
  schoolId,
  owner,
  parentFolderId,
  parentFolderName,
  onClose,
}: CreateFolderDialogProps) {
  const { addToast } = useToast();
  const { createMetaQuery } = useCatalogMetadataQueries(schoolId, owner, open);
  const { createFolderMutation } = useCatalogMutations(schoolId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateFolderFormValues>({
    resolver: zodResolver(createFolderSchema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    if (open) {
      reset(DEFAULT_VALUES);
      createFolderMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleClose = () => {
    reset(DEFAULT_VALUES);
    createFolderMutation.reset();
    onClose();
  };

  const onSubmit = async (values: CreateFolderFormValues) => {
    if (createFolderMutation.isPending) return;

    const payload: CreateFolderPayload = {
      folder_name: values.folder_name.trim(),
      parent_folder_id: parentFolderId === 0 ? null : parentFolderId,
    };
    if (schoolId !== null) payload.school_id = schoolId;
    if (owner) payload.created_by = owner;
    if (values.class_id) payload.class_id = Number(values.class_id);
    if (values.teacher_id) payload.teacher_id = Number(values.teacher_id);
    if (values.thumbnail_url && values.thumbnail_url.trim().length > 0) {
      payload.thumbnail_url = values.thumbnail_url.trim();
    }

    try {
      await createFolderMutation.mutateAsync(payload);
      addToast({
        title: 'Folder created',
        description: `${payload.folder_name} has been created.`,
        variant: 'success',
      });
      handleClose();
    } catch {
      // Surfaced via Alert below.
    }
  };

  const mutationError = createFolderMutation.error
    ? normalizeApiError(createFolderMutation.error).message
    : null;

  const classes = createMetaQuery.data?.classes ?? [];
  const teachers = createMetaQuery.data?.teachers ?? [];

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Create Folder"
      description={`Location: ${parentFolderName}`}
    >
      {createMetaQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      ) : createMetaQuery.isError ? (
        <Alert variant="destructive" title="Metadata unavailable">
          {normalizeApiError(createMetaQuery.error).message}
        </Alert>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {mutationError ? (
            <Alert variant="destructive" title="Folder creation failed">
              {mutationError}
            </Alert>
          ) : null}

          <FormField
            label="Folder Name"
            htmlFor="create-folder-name"
            required
            error={errors.folder_name?.message}
          >
            <Input
              id="create-folder-name"
              placeholder="e.g., Mathematics"
              hasError={Boolean(errors.folder_name)}
              {...register('folder_name')}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            {classes.length > 0 ? (
              <FormField label="Class (Optional)" htmlFor="create-folder-class">
                <Select id="create-folder-class" {...register('class_id')}>
                  <option value="">None</option>
                  {classes.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : null}

            {teachers.length > 0 ? (
              <FormField label="Teacher (Optional)" htmlFor="create-folder-teacher">
                <Select id="create-folder-teacher" {...register('teacher_id')}>
                  <option value="">None</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : null}
          </div>

          <FormField
            label="Thumbnail URL (Optional)"
            htmlFor="create-folder-thumbnail"
            error={errors.thumbnail_url?.message}
          >
            <Input
              id="create-folder-thumbnail"
              placeholder="https://..."
              {...register('thumbnail_url')}
            />
          </FormField>

          <FormActions>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting || createFolderMutation.isPending}
              disabled={isSubmitting || createFolderMutation.isPending}
            >
              Create Folder
            </Button>
          </FormActions>
        </form>
      )}
    </Dialog>
  );
}
