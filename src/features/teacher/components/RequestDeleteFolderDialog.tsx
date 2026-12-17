import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { CatalogFolderItem } from '@/api/contracts/catalog';
import { catalogService } from '@/api/services/catalogService';
import { queryKeys } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert } from '@/components/ui/Feedback';
import { FormField } from '@/components/ui/Form';
import { Input } from '@/components/ui/Input';

interface RequestDeleteFolderDialogProps {
  open: boolean;
  folder: CatalogFolderItem | null;
  schoolId: number | null;
  onClose: () => void;
}

export function RequestDeleteFolderDialog({
  open,
  folder,
  schoolId,
  onClose,
}: RequestDeleteFolderDialogProps) {
  const queryClient = useQueryClient();
  const { role, userId } = useAuth();
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (open) {
      setReason('');
      setConfirmed(false);
    }
  }, [open, folder]);

  const mutation = useMutation({
    retry: false,
    mutationFn: async () => {
      if (!folder) throw new Error('No folder selected.');
      return catalogService.requestDeleteFolder({
        folder_id: folder.id,
        reason: reason.trim(),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys
          .scoped({ role: role ?? 'teacher', userId, schoolId }, 'catalog-tree')
          .slice(0, 5),
      });
      onClose();
    },
  });

  const handleClose = () => {
    if (!mutation.isPending) {
      mutation.reset();
      onClose();
    }
  };

  return (
    <Dialog
      open={open && Boolean(folder)}
      onClose={handleClose}
      title="Request Folder Deletion"
      description="Teachers cannot directly delete folders. Submit a deletion request for School Admin or Superadmin review."
      footer={
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!confirmed || reason.trim().length < 3 || mutation.isPending}
            isLoading={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            Submit Request
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {mutation.isError ? (
          <Alert variant="destructive" title="Unable to Submit Deletion Request">
            {normalizeApiError(mutation.error).message}
          </Alert>
        ) : null}

        <div className="rounded-lg border border-border bg-surface-muted p-3 text-sm">
          <div className="text-xs text-muted-foreground">Selected Folder</div>
          <div className="mt-0.5 font-semibold text-foreground">{folder?.name}</div>
        </div>

        <FormField label="Reason for Deletion" htmlFor="delete-request-reason" required>
          <Input
            id="delete-request-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why this folder should be deleted..."
            disabled={mutation.isPending}
          />
        </FormField>

        <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-3 text-sm">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
          />
          <span className="text-foreground-secondary">
            I confirm this deletion request for <strong>{folder?.name}</strong> and understand an
            administrator must approve it before removal.
          </span>
        </label>
      </div>
    </Dialog>
  );
}
