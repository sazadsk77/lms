import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { SaveTimetableConfigPayload, TimetableConfig } from '@/api/contracts/timetable';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Input } from '@/components/ui/Input';
import { Checkbox } from '@/components/ui/SelectionControls';

const ConfigFormSchema = z.object({
  num_periods: z
    .string()
    .trim()
    .min(1, 'Enter a valid number of periods between 1 and 12.')
    .refine((val) => {
      const n = Number(val);
      return Number.isInteger(n) && n >= 1 && n <= 12;
    }, 'Number of periods must be a whole number between 1 and 12.'),
  same_for_all_days: z.boolean(),
});

type ConfigFormValues = z.infer<typeof ConfigFormSchema>;

export interface TimetableConfigurationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schoolId: number;
  currentConfig: TimetableConfig;
  isSubmitting: boolean;
  onSaveConfig: (payload: SaveTimetableConfigPayload) => Promise<void>;
  onRefreshState: () => void;
}

export function TimetableConfigurationDialog({
  open,
  onOpenChange,
  schoolId,
  currentConfig,
  isSubmitting,
  onSaveConfig,
  onRefreshState,
}: TimetableConfigurationDialogProps) {
  const [pendingValues, setPendingValues] = useState<{
    num_periods: number;
    same_for_all_days: boolean;
  } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isAmbiguousError, setIsAmbiguousError] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ConfigFormValues>({
    resolver: zodResolver(ConfigFormSchema),
    defaultValues: {
      num_periods: currentConfig.numPeriods !== null ? String(currentConfig.numPeriods) : '',
      same_for_all_days: currentConfig.sameForAllDays ?? false,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        num_periods: currentConfig.numPeriods !== null ? String(currentConfig.numPeriods) : '',
        same_for_all_days: currentConfig.sameForAllDays ?? false,
      });
      setPendingValues(null);
      setSubmitError(null);
      setIsAmbiguousError(false);
    }
  }, [open, currentConfig.numPeriods, currentConfig.sameForAllDays, reset]);

  const sameForAllDays = watch('same_for_all_days');

  const executeSave = async (values: { num_periods: number; same_for_all_days: boolean }) => {
    setSubmitError(null);
    setIsAmbiguousError(false);
    try {
      await onSaveConfig({
        school_id: schoolId,
        num_periods: values.num_periods,
        same_for_all_days: values.same_for_all_days,
      });
      onOpenChange(false);
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (normalized.code === 'TIMEOUT' || normalized.code === 'NETWORK_ERROR') {
        setIsAmbiguousError(true);
        setSubmitError(
          'The configuration request timed out or lost connection. Refresh the timetable before retrying to verify whether the change took effect.',
        );
      } else {
        setSubmitError(normalized.message);
      }
    }
  };

  const onFormSubmit = async (values: ConfigFormValues) => {
    const parsedPeriods = Number(values.num_periods);
    const hasExistingConfig = currentConfig.isConfigured;
    const isChangingPeriods =
      hasExistingConfig &&
      currentConfig.numPeriods !== null &&
      parsedPeriods !== currentConfig.numPeriods;
    const isChangingRepeatMode =
      hasExistingConfig &&
      currentConfig.sameForAllDays !== null &&
      values.same_for_all_days !== currentConfig.sameForAllDays;

    const proposed = {
      num_periods: parsedPeriods,
      same_for_all_days: values.same_for_all_days,
    };

    if ((isChangingPeriods || isChangingRepeatMode) && !pendingValues) {
      setPendingValues(proposed);
      return;
    }

    await executeSave(proposed);
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isSubmitting) onOpenChange(false);
      }}
      title="Timetable Configuration"
      description="Configure documented periods per day (1–12) and repeat mode for this school."
    >
      <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
        {!currentConfig.isConfigured ? (
          <Alert variant="info" title="No active configuration detected">
            Enter the number of periods per day (1–12) and repeat mode to initialize school
            timetable settings.
          </Alert>
        ) : null}

        {submitError ? (
          <Alert variant="destructive" title="Configuration Error">
            <div className="space-y-2">
              <p>{submitError}</p>
              {isAmbiguousError ? (
                <Button type="button" variant="outline" size="sm" onClick={onRefreshState}>
                  Refresh Authoritative State
                </Button>
              ) : null}
            </div>
          </Alert>
        ) : null}

        {pendingValues ? (
          <div className="space-y-3 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
            <p className="font-semibold text-foreground">Confirm Configuration Change</p>
            <p className="text-xs text-muted-foreground">
              The backend specification does not guarantee preservation of slots outside the new
              period count or across repeat-mode changes. Review before confirming:
            </p>
            <div className="grid grid-cols-2 gap-2 rounded bg-surface p-2 text-xs">
              <div>
                <div className="font-semibold text-muted-foreground">Current</div>
                <div>Periods/day: {currentConfig.numPeriods ?? 'Not set'}</div>
                <div>
                  Repeat mode: {currentConfig.sameForAllDays ? 'All 6 weekdays' : 'Per-day'}
                </div>
              </div>
              <div>
                <div className="font-semibold text-muted-foreground">Proposed</div>
                <div>Periods/day: {pendingValues.num_periods}</div>
                <div>
                  Repeat mode: {pendingValues.same_for_all_days ? 'All 6 weekdays' : 'Per-day'}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSubmitting}
                onClick={() => setPendingValues(null)}
              >
                Back to Edit
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                isLoading={isSubmitting}
                onClick={() => executeSave(pendingValues)}
              >
                Confirm & Save Config
              </Button>
            </div>
          </div>
        ) : (
          <>
            <FormField
              label="Periods Per Day (1–12)"
              htmlFor="timetable-num-periods"
              required
              error={errors.num_periods?.message}
            >
              <Input
                id="timetable-num-periods"
                type="number"
                min={1}
                max={12}
                placeholder="e.g. 6"
                disabled={isSubmitting}
                {...register('num_periods')}
              />
            </FormField>

            <Checkbox
              id="timetable-same-all-days"
              checked={sameForAllDays}
              disabled={isSubmitting}
              onChange={(e) => setValue('same_for_all_days', e.target.checked)}
              label="Same schedule for all 6 weekdays (Monday–Saturday)"
            />

            <FormActions>
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={isSubmitting}>
                Save Configuration
              </Button>
            </FormActions>
          </>
        )}
      </form>
    </Dialog>
  );
}
