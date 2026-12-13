import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type {
  AcademicClassSummary,
  AcademicMedium,
  AcademicTeacherOption,
  CreateSectionPayload,
} from '@/api/contracts/academics';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, EmptyState, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/SelectionControls';
import { useAcademicMutations } from '@/features/admin/academics/useAcademicQueries';

const createSectionSchema = z.object({
  class_id: z.string().min(1, 'Class is required.'),
  name: z.string().trim().min(1, 'Section name is required.'),
  teacher_id: z.string().optional(),
  medium: z.enum(['', 'english', 'telugu']),
});

type CreateSectionFormValues = z.infer<typeof createSectionSchema>;

export interface SectionCreationDialogProps {
  open: boolean;
  schoolId: number | null;
  classes: readonly AcademicClassSummary[];
  teachers: readonly AcademicTeacherOption[];
  defaultClassId?: number | null;
  onClose: () => void;
}

export function SectionCreationDialog({
  open,
  schoolId,
  classes,
  teachers,
  defaultClassId = null,
  onClose,
}: SectionCreationDialogProps) {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { createSectionMutation } = useAcademicMutations();

  const validDefaultClassId =
    defaultClassId && classes.some((c) => c.id === defaultClassId) ? String(defaultClassId) : '';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateSectionFormValues>({
    resolver: zodResolver(createSectionSchema),
    defaultValues: {
      class_id: validDefaultClassId,
      name: '',
      teacher_id: '',
      medium: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        class_id: validDefaultClassId,
        name: '',
        teacher_id: '',
        medium: '',
      });
      createSectionMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, validDefaultClassId]);

  const handleClose = () => {
    reset();
    createSectionMutation.reset();
    onClose();
  };

  const onSubmit = async (values: CreateSectionFormValues) => {
    if (schoolId === null || createSectionMutation.isPending) return;
    const classIdNum = Number(values.class_id);
    if (!classes.some((c) => c.id === classIdNum)) return;

    const payload: CreateSectionPayload = {
      school_id: schoolId,
      class_id: classIdNum,
      name: values.name.trim(),
    };

    if (values.teacher_id && values.teacher_id.trim().length > 0) {
      payload.teacher_id = values.teacher_id.trim();
    }
    if (values.medium === 'english' || values.medium === 'telugu') {
      payload.medium = values.medium as AcademicMedium;
    }

    try {
      await createSectionMutation.mutateAsync(payload);
      addToast({
        title: 'Section created',
        description: `Section ${payload.name} has been created successfully.`,
        variant: 'success',
      });
      handleClose();
    } catch {
      // Surfaced in Alert below.
    }
  };

  const mutationError = createSectionMutation.error
    ? normalizeApiError(createSectionMutation.error).message
    : null;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Create Section"
      description="Add a new section to an existing class in your school."
    >
      {classes.length === 0 ? (
        <EmptyState
          title="No classes available"
          description="Create at least one class before adding sections."
          action={
            <Button
              type="button"
              onClick={() => {
                handleClose();
                navigate('/admin/classes');
              }}
            >
              Go to Classes
            </Button>
          }
        />
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {mutationError ? (
            <Alert variant="destructive" title="Section creation failed">
              {mutationError}
            </Alert>
          ) : null}

          <FormField
            label="Class"
            htmlFor="create-section-class"
            required
            error={errors.class_id?.message}
          >
            <Select
              id="create-section-class"
              hasError={Boolean(errors.class_id)}
              {...register('class_id')}
            >
              <option value="">Select class</option>
              {classes.map((cls) => (
                <option key={cls.id} value={String(cls.id)}>
                  {cls.className}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Section Name"
            htmlFor="create-section-name"
            required
            error={errors.name?.message}
          >
            <Input
              id="create-section-name"
              placeholder="e.g., A"
              hasError={Boolean(errors.name)}
              {...register('name')}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Class Teacher (Optional)" htmlFor="create-section-teacher">
              <Select id="create-section-teacher" {...register('teacher_id')}>
                <option value="">Unassigned</option>
                {teachers.map((t) => (
                  <option key={t.sctId} value={t.sctId}>
                    {t.name} ({t.sctId})
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label="Medium (Optional)" htmlFor="create-section-medium">
              <Select id="create-section-medium" {...register('medium')}>
                <option value="">Not specified</option>
                <option value="english">English</option>
                <option value="telugu">Telugu</option>
              </Select>
            </FormField>
          </div>

          <FormActions>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting || createSectionMutation.isPending}
              disabled={isSubmitting || createSectionMutation.isPending}
            >
              Create Section
            </Button>
          </FormActions>
        </form>
      )}
    </Dialog>
  );
}
