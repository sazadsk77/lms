import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ApiError } from '@/api/client/errorNormalizer';
import { OnboardSchoolRequestSchema } from '@/api/contracts/superadmin';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField, FormSection } from '@/components/ui/Form';
import { Input, PasswordInput, Textarea } from '@/components/ui/Input';
import { Checkbox } from '@/components/ui/SelectionControls';
import { useOnboardSchoolMutation } from '@/features/superadmin/useSuperadminQueries';

const OnboardFormSchema = OnboardSchoolRequestSchema.extend({
  include_superadmin_content_flag: z.boolean().optional(),
}).omit({ include_superadmin_content: true });

type OnboardFormValues = z.infer<typeof OnboardFormSchema>;

interface SchoolOnboardingDialogProps {
  open: boolean;
  onClose: () => void;
}

const EMPTY_VALUES: OnboardFormValues = {
  school_name: '',
  shortcode: '',
  managed_by: '',
  mobile_no: '',
  address: '',
  password: '',
  include_superadmin_content_flag: true,
};

export function SchoolOnboardingDialog({ open, onClose }: SchoolOnboardingDialogProps) {
  const { addToast } = useToast();
  const mutation = useOnboardSchoolMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OnboardFormValues>({
    resolver: zodResolver(OnboardFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (!open) {
      reset(EMPTY_VALUES);
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reset]);

  const handleClose = () => {
    if (mutation.isPending) return;
    reset(EMPTY_VALUES);
    mutation.reset();
    onClose();
  };

  const onSubmit = async (values: OnboardFormValues) => {
    if (mutation.isPending) return;
    try {
      await mutation.mutateAsync({
        school_name: values.school_name,
        shortcode: values.shortcode,
        managed_by: values.managed_by,
        mobile_no: values.mobile_no,
        address: values.address,
        ...(values.password && values.password.length > 0 ? { password: values.password } : {}),
        include_superadmin_content: values.include_superadmin_content_flag ? 1 : 0,
      });
      addToast({
        title: 'School onboarded',
        description: `${values.school_name} has been registered.`,
        variant: 'success',
      });
      reset(EMPTY_VALUES);
      onClose();
    } catch {
      // Error surfaced via mutation.error alert.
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
      open={open}
      onClose={handleClose}
      title="Onboard New School"
      description="Create a new school and its initial School Admin account via POST /school_onboard.php."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {errorMessage ? <Alert variant="destructive">{errorMessage}</Alert> : null}

        <FormSection title="School Information">
          <FormField
            label="School Name"
            htmlFor="onboard-school-name"
            required
            error={errors.school_name?.message}
          >
            <Input
              id="onboard-school-name"
              placeholder="e.g. Horizon Public School"
              hasError={Boolean(errors.school_name)}
              disabled={mutation.isPending}
              {...register('school_name')}
            />
          </FormField>

          <FormField
            label="Shortcode"
            htmlFor="onboard-shortcode"
            required
            error={errors.shortcode?.message}
          >
            <Input
              id="onboard-shortcode"
              placeholder="e.g. HPS"
              hasError={Boolean(errors.shortcode)}
              disabled={mutation.isPending}
              {...register('shortcode')}
            />
          </FormField>

          <FormField
            label="Address"
            htmlFor="onboard-address"
            required
            error={errors.address?.message}
          >
            <Textarea
              id="onboard-address"
              placeholder="School street, city, state"
              hasError={Boolean(errors.address)}
              disabled={mutation.isPending}
              {...register('address')}
            />
          </FormField>
        </FormSection>

        <FormSection title="Administrator Information">
          <FormField
            label="Managed By (Administrator Name)"
            htmlFor="onboard-managed-by"
            required
            error={errors.managed_by?.message}
          >
            <Input
              id="onboard-managed-by"
              placeholder="e.g. Dr. Nair"
              hasError={Boolean(errors.managed_by)}
              disabled={mutation.isPending}
              {...register('managed_by')}
            />
          </FormField>

          <FormField
            label="Registered Mobile Number"
            htmlFor="onboard-mobile"
            required
            error={errors.mobile_no?.message}
          >
            <Input
              id="onboard-mobile"
              placeholder="e.g. 9876543210"
              hasError={Boolean(errors.mobile_no)}
              disabled={mutation.isPending}
              {...register('mobile_no')}
            />
          </FormField>

          <FormField
            label="Initial Admin Password (Optional)"
            htmlFor="onboard-password"
            description="Leave blank if the backend assigns a default credential policy."
            error={errors.password?.message}
          >
            <PasswordInput
              id="onboard-password"
              autoComplete="new-password"
              placeholder="Optional initial password"
              hasError={Boolean(errors.password)}
              disabled={mutation.isPending}
              {...register('password')}
            />
          </FormField>
        </FormSection>

        <FormSection title="Shared Content Configuration">
          <Checkbox
            id="onboard-shared-content"
            label="Include Superadmin Master Library content for this school"
            disabled={mutation.isPending}
            {...register('include_superadmin_content_flag')}
          />
        </FormSection>

        <FormActions>
          <Button variant="outline" onClick={handleClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" isLoading={mutation.isPending} disabled={mutation.isPending}>
            Onboard School
          </Button>
        </FormActions>
      </form>
    </Dialog>
  );
}
