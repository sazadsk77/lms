import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type {
  ClassOption,
  PromoteStudentsPayload,
  SectionOption,
  StudentRecord,
} from '@/api/contracts/students';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Checkbox, Select } from '@/components/ui/SelectionControls';
import { useStudentMutations } from '@/features/admin/students/useStudentQueries';

export type PromoteMode =
  | { type: 'single'; student: StudentRecord }
  | { type: 'selected'; students: readonly StudentRecord[] }
  | { type: 'class' };

const promoteSchema = z.object({
  from_class_id: z.string().optional(),
  from_section_id: z.string().optional(),
  to_class_id: z.string().min(1, 'Target class is required.'),
  to_section_id: z.string().min(1, 'Target section is required.'),
  remove_old_class_folder: z.boolean(),
});

type PromoteFormValues = z.infer<typeof promoteSchema>;

export interface StudentPromoteDialogProps {
  mode: PromoteMode | null;
  schoolId: number | null;
  classes: readonly ClassOption[];
  sections: readonly SectionOption[];
  onClose: () => void;
  onSuccess?: () => void;
}

export function StudentPromoteDialog({
  mode,
  schoolId,
  classes,
  sections,
  onClose,
  onSuccess,
}: StudentPromoteDialogProps) {
  const { addToast } = useToast();
  const { promoteMutation } = useStudentMutations();
  const [confirming, setConfirming] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PromoteFormValues>({
    resolver: zodResolver(promoteSchema),
    defaultValues: {
      from_class_id: '',
      from_section_id: '',
      to_class_id: '',
      to_section_id: '',
      remove_old_class_folder: true,
    },
  });

  useEffect(() => {
    if (mode) {
      reset({
        from_class_id: '',
        from_section_id: '',
        to_class_id: '',
        to_section_id: '',
        remove_old_class_folder: true,
      });
      setConfirming(false);
      promoteMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const watchedFromClassId = useWatch({ control, name: 'from_class_id' });
  const watchedFromSectionId = useWatch({ control, name: 'from_section_id' });
  const watchedToClassId = useWatch({ control, name: 'to_class_id' });
  const watchedToSectionId = useWatch({ control, name: 'to_section_id' });
  const watchedRemoveOld = useWatch({ control, name: 'remove_old_class_folder' });

  const fromSections = useMemo(() => {
    const cid = watchedFromClassId ? Number(watchedFromClassId) : null;
    if (!cid) return sections;
    const hasClassIds = sections.some((s) => s.classId !== null);
    return hasClassIds ? sections.filter((s) => s.classId === null || s.classId === cid) : sections;
  }, [sections, watchedFromClassId]);

  const toSections = useMemo(() => {
    const cid = watchedToClassId ? Number(watchedToClassId) : null;
    if (!cid) return sections;
    const hasClassIds = sections.some((s) => s.classId !== null);
    return hasClassIds ? sections.filter((s) => s.classId === null || s.classId === cid) : sections;
  }, [sections, watchedToClassId]);

  useEffect(() => {
    if (!watchedToSectionId) return;
    if (!toSections.some((s) => String(s.id) === watchedToSectionId)) {
      setValue('to_section_id', '');
    }
  }, [toSections, watchedToSectionId, setValue]);

  useEffect(() => {
    if (!watchedFromSectionId) return;
    if (!fromSections.some((s) => String(s.id) === watchedFromSectionId)) {
      setValue('from_section_id', '');
    }
  }, [fromSections, watchedFromSectionId, setValue]);

  const handleClose = () => {
    reset();
    setConfirming(false);
    promoteMutation.reset();
    onClose();
  };

  const onSubmit = async (values: PromoteFormValues) => {
    if (!mode || schoolId === null || promoteMutation.isPending) return;
    if (mode.type === 'class' && !values.from_class_id) {
      return;
    }

    if (!confirming) {
      setConfirming(true);
      return;
    }

    const payload: PromoteStudentsPayload = {
      school_id: schoolId,
      to_class_id: Number(values.to_class_id),
      to_section_id: Number(values.to_section_id),
      remove_old_class_folder: values.remove_old_class_folder,
    };

    if (mode.type === 'single') {
      payload.student_id = mode.student.id;
    } else if (mode.type === 'selected') {
      payload.student_ids = mode.students.map((s) => s.id);
    } else if (mode.type === 'class') {
      payload.from_class_id = Number(values.from_class_id);
      if (values.from_section_id) {
        payload.from_section_id = Number(values.from_section_id);
      }
    }

    try {
      const result = await promoteMutation.mutateAsync(payload);
      const summary =
        result.promotedCount !== null
          ? `Promoted: ${result.promotedCount}${result.skippedCount !== null ? `, Skipped: ${result.skippedCount}` : ''}.`
          : (result.message ?? 'Promotion request processed. Directory refreshed.');
      addToast({
        title: 'Promotion completed',
        description: summary,
        variant: 'success',
      });
      onSuccess?.();
      handleClose();
    } catch {
      setConfirming(false);
    }
  };

  const mutationError = promoteMutation.error
    ? normalizeApiError(promoteMutation.error).message
    : null;

  const targetClassLabel =
    classes.find((c) => String(c.id) === watchedToClassId)?.name ?? 'Target class';
  const targetSectionLabel =
    toSections.find((s) => String(s.id) === watchedToSectionId)?.name ?? 'Target section';

  return (
    <Dialog
      open={Boolean(mode)}
      onClose={handleClose}
      title={
        mode?.type === 'single'
          ? 'Promote Student'
          : mode?.type === 'selected'
            ? 'Promote Selected Students'
            : 'Class-Level Student Promotion'
      }
      description="Promote students to a target class and section within your school."
    >
      {mode ? (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {mutationError ? (
            <Alert variant="destructive" title="Promotion failed">
              {mutationError}
            </Alert>
          ) : null}

          <div className="rounded-lg border border-border bg-surface-muted p-3 text-xs text-muted-foreground">
            <div className="font-semibold text-foreground">
              Mode:{' '}
              {mode.type === 'single'
                ? 'Individual Student Promotion'
                : mode.type === 'selected'
                  ? `Selected Students (${mode.students.length})`
                  : 'Entire Class / Section Promotion'}
            </div>
            {mode.type === 'single' ? (
              <div className="mt-1">
                {mode.student.name} — Current: {mode.student.className ?? 'Unassigned'} /{' '}
                {mode.student.sectionName ?? 'Unassigned'}
              </div>
            ) : null}
            {mode.type === 'selected' ? (
              <div className="mt-1">
                Only the {mode.students.length} explicitly selected student(s) will be promoted.
              </div>
            ) : null}
          </div>

          {mode.type === 'class' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Source Class"
                htmlFor="promote-from-class"
                required
                error={!watchedFromClassId && confirming ? 'Source class is required.' : undefined}
              >
                <Select id="promote-from-class" {...register('from_class_id')}>
                  <option value="">Select source class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Source Section (Optional)" htmlFor="promote-from-section">
                <Select id="promote-from-section" {...register('from_section_id')}>
                  <option value="">All sections in source class</option>
                  {fromSections.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Target Class"
              htmlFor="promote-to-class"
              required
              error={errors.to_class_id?.message}
            >
              <Select
                id="promote-to-class"
                hasError={Boolean(errors.to_class_id)}
                {...register('to_class_id')}
              >
                <option value="">Select target class</option>
                {classes.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label="Target Section"
              htmlFor="promote-to-section"
              required
              error={errors.to_section_id?.message}
            >
              <Select
                id="promote-to-section"
                hasError={Boolean(errors.to_section_id)}
                disabled={toSections.length === 0}
                {...register('to_section_id')}
              >
                <option value="">Select target section</option>
                {toSections.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <Checkbox
            id="promote-remove-old-folder"
            label="Remove old class folder access after promotion"
            checked={watchedRemoveOld}
            onChange={(e) => setValue('remove_old_class_folder', e.target.checked)}
          />

          {confirming ? (
            <Alert variant="warning" title="Confirm promotion">
              {mode.type === 'single'
                ? `Promote ${mode.student.name} to ${targetClassLabel} / ${targetSectionLabel}?`
                : mode.type === 'selected'
                  ? `Promote ${mode.students.length} selected student(s) to ${targetClassLabel} / ${targetSectionLabel}?`
                  : `Promote all students in the selected source class to ${targetClassLabel} / ${targetSectionLabel}?`}
            </Alert>
          ) : null}

          <FormActions>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            {confirming ? (
              <Button
                type="submit"
                isLoading={isSubmitting || promoteMutation.isPending}
                disabled={isSubmitting || promoteMutation.isPending}
              >
                Confirm Promotion
              </Button>
            ) : (
              <Button type="submit" disabled={mode.type === 'class' && !watchedFromClassId}>
                Review Promotion
              </Button>
            )}
          </FormActions>
        </form>
      ) : null}
    </Dialog>
  );
}
