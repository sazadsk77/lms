import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ApiError } from '@/api/client/errorNormalizer';
import type { SchoolSummary, UpdateSchoolRequest } from '@/api/contracts/superadmin';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Input, Textarea } from '@/components/ui/Input';
import { useUpdateSchoolMutation } from '@/features/superadmin/useSuperadminQueries';

const EditSchoolFormSchema = z.object({
  school_name: z.string().trim().min(1, 'School name is required'),
  shortcode: z.string().trim().optional(),
  managed_by: z.string().trim().optional(),
  mobile_no: z.string().trim().optional(),
  address: z.string().trim().optional(),
});

type EditSchoolFormValues = z.infer<typeof EditSchoolFormSchema>;

interface SchoolEditDialogProps {
  school: SchoolSummary | null;
  onClose: () => void;
}

export function SchoolEditDialog({ school, onClose }: SchoolEditDialogProps) {
  const { addToast } = useToast();
  const mutation = useUpdateSchoolMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditSchoolFormValues>({
    resolver: zodResolver(EditSchoolFormSchema),
    defaultValues: {
      school_name: '',
      shortcode: '',
      managed_by: '',
      mobile_no: '',
      address: '',
    },
  });

  useEffect(() => {
    if (school) {
      reset({
        school_name: school.schoolName,
        shortcode: school.shortcode ?? '',
        managed_by: school.managedBy ?? '',
        mobile_no: school.mobileNo ?? '',
        address: school.address ?? '',
      });
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [school, reset]);

  const handleClose = () => {
    if (mutation.isPending) return;
    mutation.reset();
    onClose();
  };

  const onSubmit = async (values: EditSchoolFormValues) => {
    if (!school || mutation.isPending) return;

    // Never overwrite omitted/blank fields with empty strings.
    const payload: UpdateSchoolRequest = {
      school_id: school.id,
      school_name: values.school_name,
      ...(values.shortcode ? { shortcode: values.shortcode } : {}),
      ...(values.managed_by ? { managed_by: values.managed_by } : {}),
      ...(values.mobile_no ? { mobile_no: values.mobile_no } : {}),
      ...(values.address ? { address: values.address } : {}),
    };

    try {
      await mutation.mutateAsync(payload);
      addToast({
        title: 'School updated',
        description: `${values.school_name} details saved.`,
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
      title={school ? `Edit ${school.schoolName}` : 'Edit School'}
      description="Update documented school details via PUT /school_onboard.php."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {errorMessage ? <Alert variant="destructive">{errorMessage}</Alert> : null}

        <FormField
          label="School Name"
          htmlFor="edit-school-name"
          required
          error={errors.school_name?.message}
        >
          <Input
            id="edit-school-name"
            hasError={Boolean(errors.school_name)}
            disabled={mutation.isPending}
            {...register('school_name')}
          />
        </FormField>

        <FormField label="Shortcode" htmlFor="edit-shortcode" error={errors.shortcode?.message}>
          <Input id="edit-shortcode" disabled={mutation.isPending} {...register('shortcode')} />
        </FormField>

        <FormField label="Managed By" htmlFor="edit-managed-by" error={errors.managed_by?.message}>
          <Input id="edit-managed-by" disabled={mutation.isPending} {...register('managed_by')} />
        </FormField>

        <FormField label="Mobile Number" htmlFor="edit-mobile" error={errors.mobile_no?.message}>
          <Input id="edit-mobile" disabled={mutation.isPending} {...register('mobile_no')} />
        </FormField>

        <FormField label="Address" htmlFor="edit-address" error={errors.address?.message}>
          <Textarea id="edit-address" disabled={mutation.isPending} {...register('address')} />
        </FormField>

        <FormActions>
          <Button variant="outline" onClick={handleClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" isLoading={mutation.isPending} disabled={mutation.isPending}>
            Save Changes
          </Button>
        </FormActions>
      </form>
    </Dialog>
  );
}
