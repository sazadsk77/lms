import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { AcademicMedium, CreateClassPayload } from '@/api/contracts/academics';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField, FormSection } from '@/components/ui/Form';
import { Input } from '@/components/ui/Input';
import { Checkbox, Select } from '@/components/ui/SelectionControls';
import { useAcademicMutations } from '@/features/admin/academics/useAcademicQueries';

const createClassSchema = z
  .object({
    class_name: z.string().trim().min(1, 'Class name is required.'),
    medium: z.enum(['', 'english', 'telugu']),
    create_sections: z.boolean(),
    num_sections: z.string().optional(),
    section_names_input: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.create_sections && values.num_sections && values.num_sections.trim().length > 0) {
      const n = Number(values.num_sections);
      if (!Number.isInteger(n) || n < 1 || n > 26) {
        ctx.addIssue({
          code: 'custom',
          path: ['num_sections'],
          message: 'Number of sections must be a whole number between 1 and 26.',
        });
      }
    }
  });

type CreateClassFormValues = z.infer<typeof createClassSchema>;

const DEFAULT_VALUES: CreateClassFormValues = {
  class_name: '',
  medium: '',
  create_sections: false,
  num_sections: '',
  section_names_input: '',
};

export interface ClassCreationDialogProps {
  open: boolean;
  schoolId: number | null;
  onClose: () => void;
}

export function ClassCreationDialog({ open, schoolId, onClose }: ClassCreationDialogProps) {
  const { addToast } = useToast();
  const { createClassMutation } = useAcademicMutations();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateClassFormValues>({
    resolver: zodResolver(createClassSchema),
    defaultValues: DEFAULT_VALUES,
  });

  const watchedCreateSections = useWatch({ control, name: 'create_sections' });

  const handleClose = () => {
    reset(DEFAULT_VALUES);
    createClassMutation.reset();
    onClose();
  };

  const onSubmit = async (values: CreateClassFormValues) => {
    if (schoolId === null || createClassMutation.isPending) return;

    const payload: CreateClassPayload = {
      school_id: schoolId,
      class_name: values.class_name.trim(),
      create_sections: values.create_sections ? 1 : 0,
    };

    if (values.medium === 'english' || values.medium === 'telugu') {
      payload.medium = values.medium as AcademicMedium;
    }

    if (values.create_sections) {
      const names = (values.section_names_input ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      if (names.length > 0) {
        payload.section_names = names;
      }
      if (values.num_sections && values.num_sections.trim().length > 0) {
        payload.num_sections = Number(values.num_sections.trim());
      }
    }

    try {
      await createClassMutation.mutateAsync(payload);
      addToast({
        title: 'Class created',
        description: `${payload.class_name} has been created successfully.`,
        variant: 'success',
      });
      handleClose();
    } catch {
      // Surfaced in Alert below.
    }
  };

  const mutationError = createClassMutation.error
    ? normalizeApiError(createClassMutation.error).message
    : null;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Create Class"
      description="Create a new class and optionally auto-create initial sections in one request."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {mutationError ? (
          <Alert variant="destructive" title="Class creation failed">
            {mutationError}
          </Alert>
        ) : null}

        <FormSection title="Class Information">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Class Name"
              htmlFor="create-class-name"
              required
              error={errors.class_name?.message}
            >
              <Input
                id="create-class-name"
                placeholder="e.g., Grade 6"
                hasError={Boolean(errors.class_name)}
                {...register('class_name')}
              />
            </FormField>

            <FormField label="Medium" htmlFor="create-class-medium" error={errors.medium?.message}>
              <Select id="create-class-medium" {...register('medium')}>
                <option value="">Not specified</option>
                <option value="english">English</option>
                <option value="telugu">Telugu</option>
              </Select>
            </FormField>
          </div>
        </FormSection>

        <FormSection title="Initial Sections (Optional)">
          <Checkbox
            id="create-class-auto-sections"
            label="Auto-create sections for this class"
            checked={watchedCreateSections}
            onChange={(e) => setValue('create_sections', e.target.checked)}
          />

          {watchedCreateSections ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Number of Sections"
                htmlFor="create-class-num-sections"
                description="Optional count (1–26)"
                error={errors.num_sections?.message}
              >
                <Input
                  id="create-class-num-sections"
                  type="number"
                  min={1}
                  max={26}
                  placeholder="e.g., 2"
                  hasError={Boolean(errors.num_sections)}
                  {...register('num_sections')}
                />
              </FormField>

              <FormField
                label="Section Names"
                htmlFor="create-class-section-names"
                description="Optional comma-separated names (e.g., A, B)"
                error={errors.section_names_input?.message}
              >
                <Input
                  id="create-class-section-names"
                  placeholder="A, B"
                  {...register('section_names_input')}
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
            isLoading={isSubmitting || createClassMutation.isPending}
            disabled={isSubmitting || createClassMutation.isPending}
          >
            Create Class
          </Button>
        </FormActions>
      </form>
    </Dialog>
  );
}
