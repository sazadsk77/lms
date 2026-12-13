import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ApiError } from '@/api/client/errorNormalizer';
import type { SchoolSummary } from '@/api/contracts/superadmin';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { PasswordInput } from '@/components/ui/Input';
import { Checkbox } from '@/components/ui/SelectionControls';
import { useResetSchoolAdminPasswordMutation } from '@/features/superadmin/useSuperadminQueries';

const PasswordResetFormSchema = z.object({
  new_password: z.string().min(1, 'New password is required'),
});

type PasswordResetFormValues = z.infer<typeof PasswordResetFormSchema>;

interface SchoolPasswordResetDialogProps {
  school: SchoolSummary | null;
  onClose: () => void;
}

export function SchoolPasswordResetDialog({ school, onClose }: SchoolPasswordResetDialogProps) {
  const { addToast } = useToast();
  const mutation = useResetSchoolAdminPasswordMutation();
  const [confirmed, setConfirmed] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordResetFormValues>({
    resolver: zodResolver(PasswordResetFormSchema),
    defaultValues: { new_password: '' },
  });

  useEffect(() => {
    if (!school) {
      reset({ new_password: '' });
      setConfirmed(false);
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [school, reset]);

  const handleClose = () => {
    if (mutation.isPending) return;
    reset({ new_password: '' });
    setConfirmed(false);
    mutation.reset();
    onClose();
  };

  const onSubmit = async (values: PasswordResetFormValues) => {
    if (!school || !confirmed || mutation.isPending) return;
    try {
      await mutation.mutateAsync({
        school_id: school.id,
        new_password: values.new_password,
      });
      addToast({
        title: 'Administrator password reset',
        description: `Password updated for ${school.schoolName}.`,
        variant: 'success',
      });
      reset({ new_password: '' });
      setConfirmed(false);
      onClose();
    } catch {
      // Error surfaced via Alert.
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
      title="Reset School Admin Password"
      {...(school
        ? {
            description: `Target school: ${school.schoolName} (Administrator: ${school.managedBy ?? school.mobileNo ?? 'School Admin'}).`,
          }
        : {})}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {errorMessage ? <Alert variant="destructive">{errorMessage}</Alert> : null}

        <Alert variant="warning">
          This updates the School Admin login password immediately via{' '}
          <code className="rounded bg-surface-muted px-1">PUT /school_onboard.php</code>.
        </Alert>

        <FormField
          label="New Administrator Password"
          htmlFor="reset-admin-password"
          required
          error={errors.new_password?.message}
        >
          <PasswordInput
            id="reset-admin-password"
            autoComplete="new-password"
            placeholder="Enter new password"
            hasError={Boolean(errors.new_password)}
            disabled={mutation.isPending}
            {...register('new_password')}
          />
        </FormField>

        <Checkbox
          id="confirm-password-reset"
          label="I confirm resetting the administrator password for this school"
          checked={confirmed}
          disabled={mutation.isPending}
          onChange={(e) => setConfirmed(e.target.checked)}
        />

        <FormActions>
          <Button variant="outline" onClick={handleClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="destructive"
            isLoading={mutation.isPending}
            disabled={!confirmed || mutation.isPending}
          >
            Reset Password
          </Button>
        </FormActions>
      </form>
    </Dialog>
  );
}
