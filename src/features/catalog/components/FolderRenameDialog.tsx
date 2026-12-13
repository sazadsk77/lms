import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { CatalogFolderItem, UpdateFolderPayload } from '@/api/contracts/catalog';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Input } from '@/components/ui/Input';
import { useCatalogMutations } from '@/features/catalog/hooks/useCatalogQueries';

const renameSchema = z.object({
  folder_name: z.string().trim().min(1, 'Folder name is required.'),
});

type RenameFormValues = z.infer<typeof renameSchema>;

export interface FolderRenameDialogProps {
  folder: CatalogFolderItem | null;
  schoolId: number | null;
  onClose: () => void;
}

export function FolderRenameDialog({ folder, schoolId, onClose }: FolderRenameDialogProps) {
  const { addToast } = useToast();
  const { updateFolderMutation } = useCatalogMutations(schoolId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RenameFormValues>({
    resolver: zodResolver(renameSchema),
    defaultValues: { folder_name: '' },
  });

  useEffect(() => {
    if (folder) {
      reset({ folder_name: folder.name });
      updateFolderMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder]);

  const handleClose = () => {
    reset();
    updateFolderMutation.reset();
    onClose();
  };

  const onSubmit = async (values: RenameFormValues) => {
    if (!folder || updateFolderMutation.isPending) return;
    const trimmed = values.folder_name.trim();
    if (trimmed === folder.name) {
      handleClose();
      return;
    }

    const payload: UpdateFolderPayload = {
      folder_id: folder.id,
      folder_name: trimmed,
    };
    if (schoolId !== null) payload.school_id = schoolId;

    try {
      await updateFolderMutation.mutateAsync(payload);
      addToast({
        title: 'Folder renamed',
        description: `Folder renamed to ${trimmed}.`,
        variant: 'success',
      });
      handleClose();
    } catch {
      // Surfaced via Alert below.
    }
  };

  const mutationError = updateFolderMutation.error
    ? normalizeApiError(updateFolderMutation.error).message
    : null;

  return (
    <Dialog
      open={Boolean(folder)}
      onClose={handleClose}
      title="Rename Folder"
      description="Update the display name of this folder."
    >
      {folder ? (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {mutationError ? (
            <Alert variant="destructive" title="Rename failed">
              {mutationError}
            </Alert>
          ) : null}

          <FormField
            label="Folder Name"
            htmlFor="rename-folder-name"
            required
            error={errors.folder_name?.message}
          >
            <Input
              id="rename-folder-name"
              hasError={Boolean(errors.folder_name)}
              {...register('folder_name')}
            />
          </FormField>

          <FormActions>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting || updateFolderMutation.isPending}
              disabled={isSubmitting || updateFolderMutation.isPending}
            >
              Save Name
            </Button>
          </FormActions>
        </form>
      ) : null}
    </Dialog>
  );
}
