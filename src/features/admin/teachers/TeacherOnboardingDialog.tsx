import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { OnboardTeacherPayload, SubjectOption } from '@/api/contracts/teachers';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, EmptyState, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField, FormSection } from '@/components/ui/Form';
import { Input, PasswordInput } from '@/components/ui/Input';
import { Select } from '@/components/ui/SelectionControls';
import { useTeacherMutations } from '@/features/admin/teachers/useTeacherQueries';

const teacherOnboardSchema = z.object({
  name: z.string().trim().min(1, 'Teacher name is required.'),
  mobile_no: z.string().trim().min(1, 'Mobile number is required.'),
  subject_id: z.string().min(1, 'Subject is required.'),
  qualification: z.string().trim().min(1, 'Qualification is required.'),
  sct_id: z.string().optional(),
  sct_number: z.string().optional(),
  password: z.string().optional(),
});

type TeacherOnboardFormValues = z.infer<typeof teacherOnboardSchema>;

const DEFAULT_VALUES: TeacherOnboardFormValues = {
  name: '',
  mobile_no: '',
  subject_id: '',
  qualification: '',
  sct_id: '',
  sct_number: '',
  password: '',
};

export interface TeacherOnboardingDialogProps {
  open: boolean;
  schoolId: number | null;
  subjects: readonly SubjectOption[];
  nextSctId: string | null;
  nextSctNumber: string | null;
  onClose: () => void;
}

export function TeacherOnboardingDialog({
  open,
  schoolId,
  subjects,
  nextSctId,
  nextSctNumber,
  onClose,
}: TeacherOnboardingDialogProps) {
  const { addToast } = useToast();
  const { onboardTeacherMutation } = useTeacherMutations();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TeacherOnboardFormValues>({
    resolver: zodResolver(teacherOnboardSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const handleClose = () => {
    reset(DEFAULT_VALUES);
    onboardTeacherMutation.reset();
    onClose();
  };

  const onSubmit = async (values: TeacherOnboardFormValues) => {
    if (schoolId === null || onboardTeacherMutation.isPending) return;

    const payload: OnboardTeacherPayload = {
      school_id: schoolId,
      name: values.name.trim(),
      mobile_no: values.mobile_no.trim(),
      subject_id: Number(values.subject_id),
      qualification: values.qualification.trim(),
    };

    if (values.sct_id && values.sct_id.trim().length > 0) {
      payload.sct_id = values.sct_id.trim();
    }
    if (values.sct_number && values.sct_number.trim().length > 0) {
      payload.sct_number = values.sct_number.trim();
    }
    if (values.password && values.password.length > 0) {
      payload.password = values.password;
    }

    try {
      await onboardTeacherMutation.mutateAsync(payload);
      addToast({
        title: 'Teacher onboarded',
        description: `${payload.name} has been registered successfully.`,
        variant: 'success',
      });
      reset(DEFAULT_VALUES);
      onClose();
    } catch {
      // Error surfaced via onboardTeacherMutation.error Alert below.
    }
  };

  const mutationError = onboardTeacherMutation.error
    ? normalizeApiError(onboardTeacherMutation.error).message
    : null;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Onboard Teacher"
      description="Register a new faculty member within your school."
      className="max-w-2xl"
    >
      {subjects.length === 0 ? (
        <EmptyState
          title="No subjects available"
          description="Subject metadata from the backend is required before onboarding teachers."
        />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          {mutationError ? (
            <Alert variant="destructive" title="Onboarding failed">
              {mutationError}
            </Alert>
          ) : null}

          <FormSection title="Teacher Information">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Teacher Name"
                htmlFor="onboard-teacher-name"
                required
                error={errors.name?.message}
              >
                <Input
                  id="onboard-teacher-name"
                  placeholder="Enter full name"
                  hasError={Boolean(errors.name)}
                  {...register('name')}
                />
              </FormField>

              <FormField
                label="Mobile Number"
                htmlFor="onboard-teacher-mobile"
                required
                error={errors.mobile_no?.message}
              >
                <Input
                  id="onboard-teacher-mobile"
                  placeholder="Enter mobile number"
                  hasError={Boolean(errors.mobile_no)}
                  {...register('mobile_no')}
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Professional Information & Subject Assignment">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Subject"
                htmlFor="onboard-teacher-subject"
                required
                error={errors.subject_id?.message}
              >
                <Select
                  id="onboard-teacher-subject"
                  hasError={Boolean(errors.subject_id)}
                  {...register('subject_id')}
                >
                  <option value="">Select subject</option>
                  {subjects.map((sub) => (
                    <option key={sub.id} value={String(sub.id)}>
                      {sub.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label="Qualification"
                htmlFor="onboard-teacher-qualification"
                required
                error={errors.qualification?.message}
              >
                <Input
                  id="onboard-teacher-qualification"
                  placeholder="e.g., M.Sc, B.Ed"
                  hasError={Boolean(errors.qualification)}
                  {...register('qualification')}
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Staff Code & Authentication">
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                label="Staff Code (SCT ID)"
                htmlFor="onboard-teacher-sct-id"
                description={
                  nextSctId ? `Suggested (provisional): ${nextSctId}` : 'Optional staff code'
                }
              >
                <Input
                  id="onboard-teacher-sct-id"
                  placeholder={nextSctId ?? 'Optional SCT ID'}
                  {...register('sct_id')}
                />
              </FormField>

              <FormField
                label="Staff Number"
                htmlFor="onboard-teacher-sct-number"
                description={
                  nextSctNumber
                    ? `Suggested (provisional): ${nextSctNumber}`
                    : 'Optional staff number'
                }
              >
                <Input
                  id="onboard-teacher-sct-number"
                  placeholder={nextSctNumber ?? 'Optional staff number'}
                  {...register('sct_number')}
                />
              </FormField>

              <FormField
                label="Password"
                htmlFor="onboard-teacher-password"
                description="Optional login password"
              >
                <PasswordInput
                  id="onboard-teacher-password"
                  autoComplete="new-password"
                  placeholder="Optional password"
                  {...register('password')}
                />
              </FormField>
            </div>
          </FormSection>

          <FormActions>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting || onboardTeacherMutation.isPending}
              disabled={isSubmitting || onboardTeacherMutation.isPending}
            >
              Onboard Teacher
            </Button>
          </FormActions>
        </form>
      )}
    </Dialog>
  );
}
