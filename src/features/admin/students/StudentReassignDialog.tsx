import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type {
  ClassOption,
  ReassignStudentPayload,
  SectionOption,
  StudentRecord,
} from '@/api/contracts/students';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Input, PasswordInput } from '@/components/ui/Input';
import { Checkbox, Select } from '@/components/ui/SelectionControls';
import { useStudentMutations } from '@/features/admin/students/useStudentQueries';

const reassignSchema = z.object({
  name: z.string().trim().min(1, 'Student name is required.'),
  adm_id: z.string().optional(),
  class_id: z.string().min(1, 'Target class is required.'),
  section_id: z.string().min(1, 'Target section is required.'),
  password: z.string().optional(),
  keep_old_class_folder: z.boolean(),
});

type ReassignFormValues = z.infer<typeof reassignSchema>;

export interface StudentReassignDialogProps {
  student: StudentRecord | null;
  schoolId: number | null;
  classes: readonly ClassOption[];
  sections: readonly SectionOption[];
  onClose: () => void;
}

export function StudentReassignDialog({
  student,
  schoolId,
  classes,
  sections,
  onClose,
}: StudentReassignDialogProps) {
  const { addToast } = useToast();
  const { reassignMutation } = useStudentMutations();
  const [confirming, setConfirming] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReassignFormValues>({
    resolver: zodResolver(reassignSchema),
    defaultValues: {
      name: '',
      adm_id: '',
      class_id: '',
      section_id: '',
      password: '',
      keep_old_class_folder: false,
    },
  });

  useEffect(() => {
    if (student) {
      reset({
        name: student.name,
        adm_id: student.admId ?? '',
        class_id: student.classId !== null ? String(student.classId) : '',
        section_id: student.sectionId !== null ? String(student.sectionId) : '',
        password: '',
        keep_old_class_folder: false,
      });
      setConfirming(false);
      reassignMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student]);

  const watchedClassId = useWatch({ control, name: 'class_id' });
  const watchedSectionId = useWatch({ control, name: 'section_id' });
  const watchedKeepOld = useWatch({ control, name: 'keep_old_class_folder' });
  const selectedClassIdNum = watchedClassId ? Number(watchedClassId) : null;

  const availableSections = useMemo(() => {
    if (!selectedClassIdNum) return sections;
    const hasClassIds = sections.some((s) => s.classId !== null);
    if (!hasClassIds) return sections;
    return sections.filter((s) => s.classId === null || s.classId === selectedClassIdNum);
  }, [sections, selectedClassIdNum]);

  useEffect(() => {
    if (!watchedSectionId) return;
    const stillValid = availableSections.some((s) => String(s.id) === watchedSectionId);
    if (!stillValid) {
      setValue('section_id', '');
    }
  }, [availableSections, watchedSectionId, setValue]);

  const handleClose = () => {
    reset();
    setConfirming(false);
    reassignMutation.reset();
    onClose();
  };

  const onSubmit = async (values: ReassignFormValues) => {
    if (!student || schoolId === null || reassignMutation.isPending) return;

    const targetClassId = Number(values.class_id);
    const targetSectionId = Number(values.section_id);
    const trimmedName = values.name.trim();
    const trimmedAdmId = values.adm_id?.trim() ?? '';
    const hasPasswordChange = Boolean(values.password && values.password.length > 0);
    const isNoOp =
      trimmedName === student.name &&
      trimmedAdmId === (student.admId ?? '') &&
      targetClassId === student.classId &&
      targetSectionId === student.sectionId &&
      !hasPasswordChange;

    if (isNoOp) {
      return;
    }

    if (!confirming) {
      setConfirming(true);
      return;
    }

    const payload: ReassignStudentPayload = {
      student_id: student.id,
      school_id: schoolId,
      class_id: targetClassId,
      section_id: targetSectionId,
      name: trimmedName,
      keep_old_class_folder: values.keep_old_class_folder,
    };
    if (trimmedAdmId.length > 0) {
      payload.adm_id = trimmedAdmId;
    }
    if (values.password && values.password.length > 0) {
      payload.password = values.password;
    }

    try {
      await reassignMutation.mutateAsync(payload);
      addToast({
        title: 'Student reassigned',
        description: `${trimmedName} has been updated.`,
        variant: 'success',
      });
      handleClose();
    } catch {
      setConfirming(false);
    }
  };

  const mutationError = reassignMutation.error
    ? normalizeApiError(reassignMutation.error).message
    : null;

  const targetClassLabel =
    classes.find((c) => String(c.id) === watchedClassId)?.name ?? 'Selected class';
  const targetSectionLabel =
    availableSections.find((s) => String(s.id) === watchedSectionId)?.name ?? 'Selected section';

  return (
    <Dialog
      open={Boolean(student)}
      onClose={handleClose}
      title="Reassign Student"
      description="Correct student onboarding details, class, or section within your school."
    >
      {student ? (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {mutationError ? (
            <Alert variant="destructive" title="Reassignment failed">
              {mutationError}
            </Alert>
          ) : null}

          <div className="rounded-lg border border-border bg-surface-muted p-3 text-xs text-muted-foreground">
            <div className="font-semibold text-foreground">Current Assignment</div>
            <div className="mt-1">
              {student.name} ({student.admId ?? 'No Adm ID'}) — {student.className ?? 'Unassigned'}{' '}
              / {student.sectionName ?? 'Unassigned'}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Student Name"
              htmlFor="reassign-student-name"
              required
              error={errors.name?.message}
            >
              <Input
                id="reassign-student-name"
                hasError={Boolean(errors.name)}
                {...register('name')}
              />
            </FormField>

            <FormField
              label="Admission ID"
              htmlFor="reassign-student-adm-id"
              error={errors.adm_id?.message}
            >
              <Input id="reassign-student-adm-id" {...register('adm_id')} />
            </FormField>

            <FormField
              label="Target Class"
              htmlFor="reassign-student-class"
              required
              error={errors.class_id?.message}
            >
              <Select
                id="reassign-student-class"
                hasError={Boolean(errors.class_id)}
                {...register('class_id')}
              >
                <option value="">Select class</option>
                {classes.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label="Target Section"
              htmlFor="reassign-student-section"
              required
              error={errors.section_id?.message}
            >
              <Select
                id="reassign-student-section"
                hasError={Boolean(errors.section_id)}
                disabled={availableSections.length === 0}
                {...register('section_id')}
              >
                <option value="">Select section</option>
                {availableSections.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <FormField
            label="Reset Password (Optional)"
            htmlFor="reassign-student-password"
            error={errors.password?.message}
          >
            <PasswordInput
              id="reassign-student-password"
              autoComplete="new-password"
              placeholder="Leave blank to keep current password"
              {...register('password')}
            />
          </FormField>

          <Checkbox
            id="reassign-keep-old-folder"
            label="Keep old class folder access"
            checked={watchedKeepOld}
            onChange={(e) => setValue('keep_old_class_folder', e.target.checked)}
          />

          {confirming ? (
            <Alert variant="warning" title="Confirm reassignment">
              Reassign {student.name} to {targetClassLabel} / {targetSectionLabel}? Click Confirm
              Reassignment to submit.
            </Alert>
          ) : null}

          <FormActions>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            {confirming ? (
              <Button
                type="submit"
                isLoading={isSubmitting || reassignMutation.isPending}
                disabled={isSubmitting || reassignMutation.isPending}
              >
                Confirm Reassignment
              </Button>
            ) : (
              <Button type="submit">Review Reassignment</Button>
            )}
          </FormActions>
        </form>
      ) : null}
    </Dialog>
  );
}
