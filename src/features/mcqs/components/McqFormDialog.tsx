import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type {
  CreateMcqPayload,
  McqOptionKey,
  McqQuestionRecord,
  UpdateMcqPayload,
} from '@/api/contracts/mcqs';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/SelectionControls';
import { useMcqMutations } from '@/features/mcqs/hooks/useMcqQueries';

const mcqFormSchema = z
  .object({
    question: z.string().trim().min(1, 'Question text is required.'),
    option_a: z.string().trim().min(1, 'Option A is required.'),
    option_b: z.string().trim().min(1, 'Option B is required.'),
    option_c: z.string().optional(),
    option_d: z.string().optional(),
    correct_option: z.enum(['A', 'B', 'C', 'D']),
    explanation: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.correct_option === 'C' && !values.option_c?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['correct_option'],
        message: 'Option C must be filled before selecting C as the correct answer.',
      });
    }
    if (values.correct_option === 'D' && !values.option_d?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['correct_option'],
        message: 'Option D must be filled before selecting D as the correct answer.',
      });
    }
  });

type McqFormValues = z.infer<typeof mcqFormSchema>;

const EMPTY_VALUES: McqFormValues = {
  question: '',
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_option: 'A',
  explanation: '',
};

export interface McqFormDialogProps {
  open: boolean;
  videoId: number;
  schoolId: number | null;
  editingMcq: McqQuestionRecord | null;
  onClose: () => void;
}

export function McqFormDialog({
  open,
  videoId,
  schoolId,
  editingMcq,
  onClose,
}: McqFormDialogProps) {
  const { addToast } = useToast();
  const { createMcqMutation, updateMcqMutation } = useMcqMutations(videoId, schoolId);
  const isEditing = Boolean(editingMcq);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<McqFormValues>({
    resolver: zodResolver(mcqFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (open) {
      if (editingMcq) {
        reset({
          question: editingMcq.question,
          option_a: editingMcq.optionA,
          option_b: editingMcq.optionB,
          option_c: editingMcq.optionC ?? '',
          option_d: editingMcq.optionD ?? '',
          correct_option: editingMcq.correctOption ?? 'A',
          explanation: editingMcq.explanation ?? '',
        });
      } else {
        reset(EMPTY_VALUES);
      }
      createMcqMutation.reset();
      updateMcqMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingMcq]);

  const handleClose = () => {
    reset(EMPTY_VALUES);
    createMcqMutation.reset();
    updateMcqMutation.reset();
    onClose();
  };

  const onSubmit = async (values: McqFormValues) => {
    const activeMutation = isEditing ? updateMcqMutation : createMcqMutation;
    if (activeMutation.isPending) return;

    try {
      if (editingMcq) {
        const payload: UpdateMcqPayload = {
          mcq_id: editingMcq.id,
          question: values.question.trim(),
          option_a: values.option_a.trim(),
          option_b: values.option_b.trim(),
          correct_option: values.correct_option as McqOptionKey,
        };
        if (values.option_c?.trim()) payload.option_c = values.option_c.trim();
        if (values.option_d?.trim()) payload.option_d = values.option_d.trim();
        if (values.explanation?.trim()) payload.explanation = values.explanation.trim();

        await updateMcqMutation.mutateAsync(payload);
        addToast({
          title: 'Question updated',
          description: 'MCQ changes have been saved.',
          variant: 'success',
        });
      } else {
        const payload: CreateMcqPayload = {
          video_id: videoId,
          question: values.question.trim(),
          option_a: values.option_a.trim(),
          option_b: values.option_b.trim(),
          correct_option: values.correct_option as McqOptionKey,
        };
        if (values.option_c?.trim()) payload.option_c = values.option_c.trim();
        if (values.option_d?.trim()) payload.option_d = values.option_d.trim();
        if (values.explanation?.trim()) payload.explanation = values.explanation.trim();
        if (schoolId !== null) payload.school_id = schoolId;

        await createMcqMutation.mutateAsync(payload);
        addToast({
          title: 'Question added',
          description: 'MCQ created. Backend video publication status refreshed.',
          variant: 'success',
        });
      }
      handleClose();
    } catch {
      // Surfaced in Alert below.
    }
  };

  const activeError = isEditing ? updateMcqMutation.error : createMcqMutation.error;
  const mutationError = activeError ? normalizeApiError(activeError).message : null;
  const pending = isSubmitting || createMcqMutation.isPending || updateMcqMutation.isPending;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={isEditing ? 'Edit MCQ' : 'Add MCQ'}
      description={
        isEditing
          ? 'Update question text, answer options, or correct option.'
          : 'Adding at least one MCQ automatically publishes a draft video on the backend.'
      }
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {mutationError ? (
          <Alert variant="destructive" title="Could not save MCQ">
            {mutationError}
          </Alert>
        ) : null}

        <FormField
          label="Question"
          htmlFor="mcq-question-text"
          required
          error={errors.question?.message}
        >
          <Textarea
            id="mcq-question-text"
            placeholder="Enter question..."
            hasError={Boolean(errors.question)}
            {...register('question')}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Option A"
            htmlFor="mcq-option-a"
            required
            error={errors.option_a?.message}
          >
            <Input
              id="mcq-option-a"
              hasError={Boolean(errors.option_a)}
              {...register('option_a')}
            />
          </FormField>
          <FormField
            label="Option B"
            htmlFor="mcq-option-b"
            required
            error={errors.option_b?.message}
          >
            <Input
              id="mcq-option-b"
              hasError={Boolean(errors.option_b)}
              {...register('option_b')}
            />
          </FormField>
          <FormField label="Option C (Optional)" htmlFor="mcq-option-c">
            <Input id="mcq-option-c" {...register('option_c')} />
          </FormField>
          <FormField label="Option D (Optional)" htmlFor="mcq-option-d">
            <Input id="mcq-option-d" {...register('option_d')} />
          </FormField>
        </div>

        <FormField
          label="Correct Option"
          htmlFor="mcq-correct-option"
          required
          error={errors.correct_option?.message}
        >
          <Select
            id="mcq-correct-option"
            hasError={Boolean(errors.correct_option)}
            {...register('correct_option')}
          >
            <option value="A">Option A</option>
            <option value="B">Option B</option>
            <option value="C">Option C</option>
            <option value="D">Option D</option>
          </Select>
        </FormField>

        <FormField label="Explanation (Optional)" htmlFor="mcq-explanation">
          <Textarea
            id="mcq-explanation"
            placeholder="Optional answer explanation..."
            {...register('explanation')}
          />
        </FormField>

        <FormActions>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={pending} disabled={pending}>
            {isEditing ? 'Save Question' : 'Create Question'}
          </Button>
        </FormActions>
      </form>
    </Dialog>
  );
}
