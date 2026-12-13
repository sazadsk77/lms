import { useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '@/api/client/errorNormalizer';
import type { SchoolSummary } from '@/api/contracts/superadmin';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { FormActions } from '@/components/ui/Form';
import { Switch } from '@/components/ui/SelectionControls';
import { useUpdateSharedContentMutation } from '@/features/superadmin/useSuperadminQueries';

interface SharedContentDialogProps {
  school: SchoolSummary | null;
  onClose: () => void;
}

export function SharedContentDialog({ school, onClose }: SharedContentDialogProps) {
  const { addToast } = useToast();
  const mutation = useUpdateSharedContentMutation();
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (school) {
      setEnabled(school.includeSuperadminContent === true);
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [school]);

  const handleClose = () => {
    if (mutation.isPending) return;
    mutation.reset();
    onClose();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!school || mutation.isPending) return;
    try {
      await mutation.mutateAsync({
        school_id: school.id,
        include_superadmin_content: enabled ? 1 : 0,
      });
      addToast({
        title: 'Shared content configuration updated',
        description: `Superadmin Master Library access ${enabled ? 'enabled' : 'disabled'} for ${school.schoolName}.`,
        variant: 'success',
      });
      onClose();
    } catch {
      // Error displayed via Alert.
    }
  };

  const errorMessage =
    mutation.error instanceof ApiError
      ? mutation.error.message
      : mutation.error instanceof Error
        ? mutation.error.message
        : null;

  return (
    <Dialog
      open={school !== null}
      onClose={handleClose}
      title="Shared Content Configuration"
      {...(school
        ? {
            description: `Configure Superadmin Master Library visibility for ${school.schoolName}.`,
          }
        : {})}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMessage ? <Alert variant="destructive">{errorMessage}</Alert> : null}

        <p className="text-xs text-muted-foreground sm:text-sm">
          Controls <code className="rounded bg-surface-muted px-1">include_superadmin_content</code>{' '}
          for this school. Enabling allows the school to access Superadmin-owned Master Library
          content where supported by the backend.
        </p>

        <div className="rounded-lg border border-border bg-surface-muted/40 p-4">
          <Switch
            id="shared-content-switch"
            checked={enabled}
            onCheckedChange={setEnabled}
            disabled={mutation.isPending}
            label={enabled ? 'Master Library content enabled' : 'Master Library content disabled'}
          />
        </div>

        <FormActions>
          <Button variant="outline" onClick={handleClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" isLoading={mutation.isPending} disabled={mutation.isPending}>
            Save Configuration
          </Button>
        </FormActions>
      </form>
    </Dialog>
  );
}
