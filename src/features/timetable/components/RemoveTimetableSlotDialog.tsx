import { useEffect, useState } from 'react';
import type { DeleteTimetableSlotParams, TimetableSlotEntry } from '@/api/contracts/timetable';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert } from '@/components/ui/Feedback';
import { FormActions } from '@/components/ui/Form';
import { Checkbox } from '@/components/ui/SelectionControls';

export interface RemoveTimetableSlotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schoolId: number;
  className: string;
  sectionName: string;
  entry: TimetableSlotEntry | null;
  isSubmitting: boolean;
  onConfirmRemove: (params: DeleteTimetableSlotParams) => Promise<void>;
  onRefreshState: () => void;
}

export function RemoveTimetableSlotDialog({
  open,
  onOpenChange,
  schoolId,
  className,
  sectionName,
  entry,
  isSubmitting,
  onConfirmRemove,
  onRefreshState,
}: RemoveTimetableSlotDialogProps) {
  const [removeAllDays, setRemoveAllDays] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isAmbiguous, setIsAmbiguous] = useState(false);

  useEffect(() => {
    if (open) {
      setRemoveAllDays(false);
      setSubmitError(null);
      setIsAmbiguous(false);
    }
  }, [open, entry?.id]);

  if (!entry) return null;

  const handleConfirm = async () => {
    setSubmitError(null);
    setIsAmbiguous(false);
    try {
      await onConfirmRemove({
        id: entry.id,
        school_id: schoolId,
        all_days: removeAllDays ? 1 : 0,
      });
      onOpenChange(false);
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (normalized.code === 'TIMEOUT' || normalized.code === 'NETWORK_ERROR') {
        setIsAmbiguous(true);
        setSubmitError(
          'The removal request timed out or lost connection. Refresh the timetable to verify whether the slot was already removed before retrying.',
        );
      } else {
        setSubmitError(normalized.message);
      }
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isSubmitting) onOpenChange(false);
      }}
      title="Remove Timetable Slot"
      description="Confirm permanent removal of this scheduled period assignment."
    >
      <div className="space-y-4">
        <div className="space-y-1.5 rounded-lg border border-border bg-surface-muted/50 p-3 text-xs">
          <div>
            <span className="text-muted-foreground">Class & Section:</span>{' '}
            <span className="font-semibold text-foreground">
              {className} — {sectionName}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Day & Period:</span>{' '}
            <span className="font-semibold text-foreground">
              {entry.dayOfWeek} • Period {entry.periodNo}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Subject:</span>{' '}
            <span className="font-semibold text-foreground">{entry.subjectName}</span>
          </div>
          {entry.teacherName ? (
            <div>
              <span className="text-muted-foreground">Teacher:</span>{' '}
              <span className="font-semibold text-foreground">{entry.teacherName}</span>
            </div>
          ) : null}
        </div>

        {submitError ? (
          <Alert variant="destructive" title="Removal Error">
            <div className="space-y-2">
              <p>{submitError}</p>
              {isAmbiguous ? (
                <Button type="button" variant="outline" size="sm" onClick={onRefreshState}>
                  Refresh Timetable State
                </Button>
              ) : null}
            </div>
          </Alert>
        ) : null}

        <Checkbox
          id="remove-all-days-checkbox"
          checked={removeAllDays}
          disabled={isSubmitting}
          onChange={(e) => setRemoveAllDays(e.target.checked)}
          label="Remove matching slot across all 6 weekdays (all_days=1)"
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
          <Button
            type="button"
            variant="destructive"
            isLoading={isSubmitting}
            onClick={handleConfirm}
          >
            Remove Slot
          </Button>
        </FormActions>
      </div>
    </Dialog>
  );
}
