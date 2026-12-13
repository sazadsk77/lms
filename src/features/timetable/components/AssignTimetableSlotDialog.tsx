import { useEffect, useMemo, useState } from 'react';
import type {
  AssignTimetableSlotPayload,
  TimetableDay,
  TimetableSubjectOption,
} from '@/api/contracts/timetable';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Checkbox, Select } from '@/components/ui/SelectionControls';
import { useAvailableTeachersQuery } from '@/features/timetable/hooks/useTimetableQueries';

export interface AssignTimetableSlotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schoolId: number;
  classId: number;
  className: string;
  sectionId: number;
  sectionName: string;
  day: TimetableDay;
  periodNo: number;
  numPeriods: number | null;
  defaultSameForAllDays: boolean;
  subjects: TimetableSubjectOption[];
  isSubmitting: boolean;
  onAssignSlot: (payload: AssignTimetableSlotPayload) => Promise<void>;
}

export function AssignTimetableSlotDialog({
  open,
  onOpenChange,
  schoolId,
  classId,
  className,
  sectionId,
  sectionName,
  day,
  periodNo,
  numPeriods,
  defaultSameForAllDays,
  subjects,
  isSubmitting,
  onAssignSlot,
}: AssignTimetableSlotDialogProps) {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [sameForAllDays, setSameForAllDays] = useState<boolean>(defaultSameForAllDays);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedSubjectId('');
      setSelectedTeacherId('');
      setSameForAllDays(defaultSameForAllDays);
      setSubmitError(null);
    }
  }, [open, day, periodNo, classId, sectionId, defaultSameForAllDays]);

  const parsedSubjectId = Number(selectedSubjectId);
  const hasValidSubject = Number.isInteger(parsedSubjectId) && parsedSubjectId > 0;

  const availabilityParams = useMemo(() => {
    if (!open || !hasValidSubject || !schoolId || !periodNo) return null;
    return {
      school_id: schoolId,
      period_no: periodNo,
      subject_id: parsedSubjectId,
      same_for_all_days: (sameForAllDays ? 1 : 0) as 0 | 1,
      day_of_week: day,
    };
  }, [open, hasValidSubject, schoolId, periodNo, parsedSubjectId, sameForAllDays, day]);

  const availabilityQuery = useAvailableTeachersQuery({
    params: availabilityParams,
    enabled: Boolean(availabilityParams),
  });

  const availableTeachers = useMemo(
    () => availabilityQuery.data?.availableTeachers ?? [],
    [availabilityQuery.data],
  );

  // Clear selected teacher if availability list changes and no longer contains them
  useEffect(() => {
    if (!selectedTeacherId) return;
    const stillAvailable = availableTeachers.some((t) => String(t.id) === selectedTeacherId);
    if (!stillAvailable) {
      setSelectedTeacherId('');
    }
  }, [availableTeachers, selectedTeacherId]);

  const parsedTeacherId = Number(selectedTeacherId);
  const isTeacherAvailable =
    Number.isInteger(parsedTeacherId) &&
    parsedTeacherId > 0 &&
    availableTeachers.some((t) => t.id === parsedTeacherId);

  const canSubmit =
    open &&
    schoolId > 0 &&
    classId > 0 &&
    sectionId > 0 &&
    hasValidSubject &&
    !availabilityQuery.isFetching &&
    !availabilityQuery.isError &&
    isTeacherAvailable &&
    !isSubmitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitError(null);

    try {
      await onAssignSlot({
        school_id: schoolId,
        class_id: classId,
        section_id: sectionId,
        day_of_week: day,
        period_no: periodNo,
        subject_id: parsedSubjectId,
        teacher_id: parsedTeacherId,
        same_for_all_days: sameForAllDays,
        ...(numPeriods ? { num_periods: numPeriods } : {}),
      });
      onOpenChange(false);
    } catch (err) {
      const normalized = normalizeApiError(err);
      setSubmitError(normalized.message);
      // On conflict or availability race condition, refresh availability and clear teacher selection
      setSelectedTeacherId('');
      void availabilityQuery.refetch();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isSubmitting) onOpenChange(false);
      }}
      title="Assign Timetable Slot"
      description="Select a subject first to load free subject-specialized teachers from the backend."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface-muted/50 p-3 text-xs">
          <div>
            <span className="text-muted-foreground">Class & Section:</span>{' '}
            <span className="font-semibold text-foreground">
              {className} — {sectionName}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Schedule Slot:</span>{' '}
            <span className="font-semibold text-foreground">
              {day} • Period {periodNo}
            </span>
          </div>
        </div>

        {submitError ? (
          <Alert variant="destructive" title="Scheduling Conflict or Assignment Error">
            {submitError}
          </Alert>
        ) : null}

        <Checkbox
          id="assign-same-all-days"
          checked={sameForAllDays}
          disabled={isSubmitting}
          onChange={(e) => {
            setSameForAllDays(e.target.checked);
            setSelectedTeacherId('');
          }}
          label="Apply to all 6 weekdays (Monday–Saturday)"
        />

        <FormField label="Subject" htmlFor="assign-subject-select" required>
          <Select
            id="assign-subject-select"
            value={selectedSubjectId}
            disabled={isSubmitting || subjects.length === 0}
            onChange={(e) => {
              setSelectedSubjectId(e.target.value);
              setSelectedTeacherId('');
              setSubmitError(null);
            }}
          >
            <option value="">
              {subjects.length === 0 ? 'No subjects available from backend' : 'Select a subject'}
            </option>
            {subjects.map((subj) => (
              <option key={subj.id} value={String(subj.id)}>
                {subj.name}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Available Teacher" htmlFor="assign-teacher-select" required>
          {!hasValidSubject ? (
            <p className="text-xs text-muted-foreground">
              Choose a subject above to check backend teacher availability.
            </p>
          ) : availabilityQuery.isFetching ? (
            <p className="text-xs text-muted-foreground" role="status">
              Checking available subject-specialized teachers…
            </p>
          ) : availabilityQuery.isError ? (
            <Alert variant="destructive" title="Availability Lookup Failed">
              <div className="space-y-2">
                <p>{normalizeApiError(availabilityQuery.error).message}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void availabilityQuery.refetch()}
                >
                  Retry Availability Check
                </Button>
              </div>
            </Alert>
          ) : availableTeachers.length === 0 ? (
            <Alert variant="warning" title="No Available Teachers">
              No free subject-specialized teachers are available for this slot
              {availabilityQuery.data?.bookedCount !== null &&
              availabilityQuery.data?.bookedCount !== undefined
                ? ` (${availabilityQuery.data.bookedCount} already booked).`
                : '.'}
            </Alert>
          ) : (
            <Select
              id="assign-teacher-select"
              value={selectedTeacherId}
              disabled={isSubmitting}
              onChange={(e) => {
                setSelectedTeacherId(e.target.value);
                setSubmitError(null);
              }}
            >
              <option value="">Select an available teacher</option>
              {availableTeachers.map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.name}
                  {t.sctId ? ` (${t.sctId})` : ''}
                </option>
              ))}
            </Select>
          )}
        </FormField>

        <FormActions>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!canSubmit} isLoading={isSubmitting}>
            Assign Slot
          </Button>
        </FormActions>
      </form>
    </Dialog>
  );
}
