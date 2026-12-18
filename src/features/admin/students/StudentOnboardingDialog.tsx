import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { OnboardStudentPayload } from '@/api/contracts/students';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, EmptyState, Skeleton, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField, FormSection } from '@/components/ui/Form';
import { Input, PasswordInput } from '@/components/ui/Input';
import { RadioGroup, Select } from '@/components/ui/SelectionControls';
import {
  useStudentMutations,
  useStudentOnboardingMetadataQuery,
} from '@/features/admin/students/useStudentQueries';

const studentOnboardSchema = z
  .object({
    name: z.string().trim().min(1, 'Student name is required.'),
    adm_id: z.string().optional(),
    adm_number: z.string().optional(),
    class_id: z.string().min(1, 'Class is required.'),
    section_id: z.string().min(1, 'Section is required.'),
    password: z.string().optional(),
    parent_mode: z.enum(['none', 'existing', 'new']),
    existing_parent_id: z.string().optional(),
    parent_name: z.string().optional(),
    parent_mobile: z.string().optional(),
    parent_address: z.string().optional(),
    parent_password: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.parent_mode === 'existing' && !values.existing_parent_id?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['existing_parent_id'],
        message: 'Select an existing parent or choose another parent option.',
      });
    }
    if (values.parent_mode === 'new') {
      if (!values.parent_name?.trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['parent_name'],
          message: 'Parent name is required when registering a new parent.',
        });
      }
      if (!values.parent_mobile?.trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['parent_mobile'],
          message: 'Parent mobile number is required when registering a new parent.',
        });
      }
    }
  });

type StudentOnboardFormValues = z.infer<typeof studentOnboardSchema>;

const DEFAULT_VALUES: StudentOnboardFormValues = {
  name: '',
  adm_id: '',
  adm_number: '',
  class_id: '',
  section_id: '',
  password: '',
  parent_mode: 'none',
  existing_parent_id: '',
  parent_name: '',
  parent_mobile: '',
  parent_address: '',
  parent_password: '',
};

export interface StudentOnboardingDialogProps {
  open: boolean;
  schoolId: number | null;
  initialClassId?: number | null;
  initialSectionId?: number | null;
  onClose: () => void;
}

export function StudentOnboardingDialog({
  open,
  schoolId,
  initialClassId = null,
  initialSectionId = null,
  onClose,
}: StudentOnboardingDialogProps) {
  const { addToast } = useToast();
  const { onboardMutation } = useStudentMutations();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StudentOnboardFormValues>({
    resolver: zodResolver(studentOnboardSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const watchedClassId = useWatch({ control, name: 'class_id' });
  const watchedSectionId = useWatch({ control, name: 'section_id' });
  const watchedParentMode = useWatch({ control, name: 'parent_mode' });
  const selectedClassIdNum = watchedClassId ? Number(watchedClassId) : null;

  const metadataQuery = useStudentOnboardingMetadataQuery(
    Number.isFinite(selectedClassIdNum) ? selectedClassIdNum : null,
    open,
  );

  const availableSections = useMemo(() => {
    const allSections = metadataQuery.data?.sections ?? [];
    if (!selectedClassIdNum) return allSections;
    const hasClassIds = allSections.some((s) => s.classId !== null);
    if (!hasClassIds) return allSections;
    return allSections.filter((s) => s.classId === null || s.classId === selectedClassIdNum);
  }, [metadataQuery.data?.sections, selectedClassIdNum]);

  useEffect(() => {
    if (!open) return;
    if (initialClassId && Number.isInteger(initialClassId) && initialClassId > 0) {
      setValue('class_id', String(initialClassId));
    }
  }, [open, initialClassId, setValue]);

  useEffect(() => {
    if (!open || !initialSectionId || availableSections.length === 0) return;
    const match = availableSections.find((s) => s.id === initialSectionId);
    if (match && !watchedSectionId) {
      setValue('section_id', String(match.id));
    }
  }, [open, initialSectionId, availableSections, watchedSectionId, setValue]);

  useEffect(() => {
    if (!watchedSectionId || availableSections.length === 0) return;
    const stillValid = availableSections.some((s) => String(s.id) === watchedSectionId);
    if (!stillValid) {
      setValue('section_id', '');
    }
  }, [availableSections, watchedSectionId, setValue]);

  const handleClose = () => {
    reset(DEFAULT_VALUES);
    onboardMutation.reset();
    onClose();
  };

  const onSubmit = async (values: StudentOnboardFormValues) => {
    if (schoolId === null || onboardMutation.isPending) return;

    const payload: OnboardStudentPayload = {
      school_id: schoolId,
      name: values.name.trim(),
      class_id: Number(values.class_id),
      section_id: Number(values.section_id),
    };

    if (values.adm_id && values.adm_id.trim().length > 0) {
      payload.adm_id = values.adm_id.trim();
    }
    if (values.adm_number && values.adm_number.trim().length > 0) {
      payload.adm_number = values.adm_number.trim();
    }
    if (values.password && values.password.length > 0) {
      payload.password = values.password;
    }

    if (values.parent_mode === 'existing' && values.existing_parent_id) {
      payload.existing_parent_id = Number(values.existing_parent_id);
    } else if (values.parent_mode === 'new') {
      if (values.parent_name?.trim()) payload.parent_name = values.parent_name.trim();
      if (values.parent_mobile?.trim()) payload.parent_mobile = values.parent_mobile.trim();
      if (values.parent_address?.trim()) payload.parent_address = values.parent_address.trim();
      if (values.parent_password && values.parent_password.length > 0) {
        payload.parent_password = values.parent_password;
      }
    }

    try {
      await onboardMutation.mutateAsync(payload);
      addToast({
        title: 'Student onboarded',
        description: `${payload.name} has been registered successfully.`,
        variant: 'success',
      });
      reset(DEFAULT_VALUES);
      onClose();
    } catch {
      // Error surfaced via onboardMutation.error Alert below.
    }
  };

  const mutationError = onboardMutation.error
    ? normalizeApiError(onboardMutation.error).message
    : null;
  const meta = metadataQuery.data;
  const noClasses = !metadataQuery.isLoading && meta && meta.classes.length === 0;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Onboard Student"
      description="Register a new student and optionally link an existing or new parent account."
      className="max-w-2xl"
    >
      {metadataQuery.isLoading ? (
        <div className="space-y-3" data-testid="student-onboarding-loading">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      ) : metadataQuery.isError ? (
        <Alert variant="destructive" title="Metadata unavailable">
          {normalizeApiError(metadataQuery.error).message}
        </Alert>
      ) : noClasses ? (
        <EmptyState
          title="No classes available"
          description="Classes must exist in this school before onboarding students."
        />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          {mutationError ? (
            <Alert variant="destructive" title="Onboarding failed">
              {mutationError}
            </Alert>
          ) : null}

          <FormSection title="Student Information">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Student Name"
                htmlFor="onboard-student-name"
                required
                error={errors.name?.message}
              >
                <Input
                  id="onboard-student-name"
                  placeholder="Enter full name"
                  hasError={Boolean(errors.name)}
                  {...register('name')}
                />
              </FormField>

              <FormField
                label="Student Password"
                htmlFor="onboard-student-password"
                description="Optional initial login password"
                error={errors.password?.message}
              >
                <PasswordInput
                  id="onboard-student-password"
                  autoComplete="new-password"
                  placeholder="Optional password"
                  {...register('password')}
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Admission Information">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Admission ID"
                htmlFor="onboard-student-adm-id"
                description={
                  meta?.nextAdmId
                    ? `Suggested (provisional): ${meta.nextAdmId}`
                    : 'Auto-generated if left blank'
                }
                error={errors.adm_id?.message}
              >
                <Input
                  id="onboard-student-adm-id"
                  placeholder={meta?.nextAdmId ?? 'Optional admission ID'}
                  {...register('adm_id')}
                />
              </FormField>

              <FormField
                label="Admission Number"
                htmlFor="onboard-student-adm-number"
                description={
                  meta?.nextAdmNumber
                    ? `Suggested (provisional): ${meta.nextAdmNumber}`
                    : 'Optional admission number'
                }
                error={errors.adm_number?.message}
              >
                <Input
                  id="onboard-student-adm-number"
                  placeholder={meta?.nextAdmNumber ?? 'Optional admission number'}
                  {...register('adm_number')}
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Academic Assignment">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Class"
                htmlFor="onboard-student-class"
                required
                error={errors.class_id?.message}
              >
                <Select
                  id="onboard-student-class"
                  hasError={Boolean(errors.class_id)}
                  {...register('class_id')}
                >
                  <option value="">Select class</option>
                  {(meta?.classes ?? []).map((cls) => (
                    <option key={cls.id} value={String(cls.id)}>
                      {cls.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                label="Section"
                htmlFor="onboard-student-section"
                required
                error={errors.section_id?.message}
              >
                <Select
                  id="onboard-student-section"
                  hasError={Boolean(errors.section_id)}
                  disabled={availableSections.length === 0}
                  {...register('section_id')}
                >
                  <option value="">
                    {availableSections.length === 0 ? 'No sections available' : 'Select section'}
                  </option>
                  {availableSections.map((sec) => (
                    <option key={sec.id} value={String(sec.id)}>
                      {sec.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Parent Linking">
            <RadioGroup
              name="parent_mode"
              value={watchedParentMode}
              onChange={(val) =>
                setValue('parent_mode', val as StudentOnboardFormValues['parent_mode'])
              }
              options={[
                { value: 'none', label: 'Skip parent linking' },
                { value: 'existing', label: 'Link existing parent' },
                { value: 'new', label: 'Register new parent' },
              ]}
            />

            {watchedParentMode === 'existing' ? (
              <FormField
                label="Existing Parent"
                htmlFor="onboard-existing-parent"
                required
                error={errors.existing_parent_id?.message}
              >
                <Select
                  id="onboard-existing-parent"
                  hasError={Boolean(errors.existing_parent_id)}
                  {...register('existing_parent_id')}
                >
                  <option value="">Select parent</option>
                  {(meta?.parents ?? []).map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name}
                      {p.mobile ? ` (${p.mobile})` : ''}
                    </option>
                  ))}
                </Select>
              </FormField>
            ) : null}

            {watchedParentMode === 'new' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Parent Name"
                  htmlFor="onboard-parent-name"
                  required
                  error={errors.parent_name?.message}
                >
                  <Input
                    id="onboard-parent-name"
                    placeholder="Enter parent name"
                    hasError={Boolean(errors.parent_name)}
                    {...register('parent_name')}
                  />
                </FormField>

                <FormField
                  label="Parent Mobile Number"
                  htmlFor="onboard-parent-mobile"
                  required
                  error={errors.parent_mobile?.message}
                >
                  <Input
                    id="onboard-parent-mobile"
                    placeholder="Enter mobile number"
                    hasError={Boolean(errors.parent_mobile)}
                    {...register('parent_mobile')}
                  />
                </FormField>

                <FormField
                  label="Parent Address"
                  htmlFor="onboard-parent-address"
                  error={errors.parent_address?.message}
                >
                  <Input
                    id="onboard-parent-address"
                    placeholder="Optional address"
                    {...register('parent_address')}
                  />
                </FormField>

                <FormField
                  label="Parent Password"
                  htmlFor="onboard-parent-password"
                  error={errors.parent_password?.message}
                >
                  <PasswordInput
                    id="onboard-parent-password"
                    autoComplete="new-password"
                    placeholder="Optional parent password"
                    {...register('parent_password')}
                  />
                </FormField>
              </div>
            ) : null}
          </FormSection>

          <FormActions>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting || onboardMutation.isPending}
              disabled={isSubmitting || onboardMutation.isPending}
            >
              Onboard Student
            </Button>
          </FormActions>
        </form>
      )}
    </Dialog>
  );
}
