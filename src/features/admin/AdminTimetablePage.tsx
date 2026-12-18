import { CalendarDays, Printer, RefreshCw, Settings2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { TimetableDay, TimetableSlotEntry } from '@/api/contracts/timetable';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { useAuth } from '@/app/providers/AuthContext';
import { Button } from '@/components/ui/Button';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { Alert, EmptyState, ErrorState, Skeleton, useToast } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/SelectionControls';
import {
  useAcademicClassesQuery,
  useAcademicSectionsQuery,
} from '@/features/admin/academics/useAcademicQueries';
import { useTeacherManagementQueries } from '@/features/admin/teachers/useTeacherQueries';
import { evaluateTimetableCapabilities } from '@/features/timetable/capabilities';
import { AssignTimetableSlotDialog } from '@/features/timetable/components/AssignTimetableSlotDialog';
import { RemoveTimetableSlotDialog } from '@/features/timetable/components/RemoveTimetableSlotDialog';
import { TimetableConfigurationDialog } from '@/features/timetable/components/TimetableConfigurationDialog';
import {
  TimetableDailySchedule,
  TimetableWeeklyMatrix,
} from '@/features/timetable/components/TimetableScheduleViews';
import {
  useTimetableMutations,
  useTimetableQuery,
} from '@/features/timetable/hooks/useTimetableQueries';

type ViewMode = 'weekly' | 'daily';

export function AdminTimetablePage() {
  const { role, schoolId } = useAuth();
  const [searchParams] = useSearchParams();
  const { addToast } = useToast();

  const validSchoolId = role === 'admin' && schoolId && schoolId > 0 ? schoolId : null;

  const { classesQuery } = useAcademicClassesQuery();
  const classes = useMemo(() => classesQuery.data?.classes ?? [], [classesQuery.data]);

  const [selectedClassId, setSelectedClassId] = useState<number | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('weekly');
  const [selectedDay, setSelectedDay] = useState<TimetableDay>('Monday');
  const [configOpen, setConfigOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<{
    day: TimetableDay;
    periodNo: number;
  } | null>(null);
  const [removeTarget, setRemoveTarget] = useState<TimetableSlotEntry | null>(null);

  // Validate optional query params against authorized classes
  useEffect(() => {
    if (classes.length === 0) {
      setSelectedClassId(null);
      return;
    }
    const qpClass = Number(searchParams.get('class_id'));
    const validQpClass =
      Number.isInteger(qpClass) && qpClass > 0 && classes.some((c) => c.id === qpClass)
        ? qpClass
        : null;

    setSelectedClassId((prev) => {
      if (prev && classes.some((c) => c.id === prev)) return prev;
      return validQpClass ?? classes[0]?.id ?? null;
    });
  }, [classes, searchParams]);

  const { sectionsQuery } = useAcademicSectionsQuery(selectedClassId);
  const sections = useMemo(() => {
    const raw = sectionsQuery.data?.sections ?? [];
    if (!selectedClassId) return [];
    return raw.filter((s) => s.classId === null || s.classId === selectedClassId);
  }, [sectionsQuery.data, selectedClassId]);

  useEffect(() => {
    if (!selectedClassId || sections.length === 0) {
      setSelectedSectionId(null);
      return;
    }
    const qpSection = Number(searchParams.get('section_id'));
    const validQpSection =
      Number.isInteger(qpSection) && qpSection > 0 && sections.some((s) => s.id === qpSection)
        ? qpSection
        : null;

    setSelectedSectionId((prev) => {
      if (prev && sections.some((s) => s.id === prev)) return prev;
      return validQpSection ?? sections[0]?.id ?? null;
    });
  }, [selectedClassId, sections, searchParams]);

  const selectedClassObj = classes.find((c) => c.id === selectedClassId) ?? null;
  const selectedSectionObj = sections.find((s) => s.id === selectedSectionId) ?? null;
  const hasValidClassAndSection = Boolean(selectedClassObj && selectedSectionObj);

  const capabilities = evaluateTimetableCapabilities({
    role,
    schoolId: validSchoolId,
    hasValidClassAndSection,
  });

  const timetableQuery = useTimetableQuery({
    schoolId: validSchoolId,
    classId: selectedClassId,
    sectionId: selectedSectionId,
    enabled: Boolean(validSchoolId && hasValidClassAndSection),
  });

  const { teachersQuery } = useTeacherManagementQueries();
  const { assignSlot, removeSlot, saveConfig } = useTimetableMutations(validSchoolId);

  if (!validSchoolId || !capabilities.canReadTimetable) {
    return (
      <ErrorState
        title="School Context Required"
        message="Timetable management is locked to an authenticated School Admin with a valid school assignment."
      />
    );
  }

  const schoolLabel = `School #${validSchoolId}`;
  const timetable = timetableQuery.data;
  const effectiveSubjects =
    timetable && timetable.subjects.length > 0
      ? timetable.subjects
      : (teachersQuery.data?.subjects ?? []).map((s) => ({ id: s.id, name: s.name }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Timetable</h1>
            <Badge variant="secondary">{schoolLabel}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure daily periods, inspect teacher availability, and manage class-section period
            assignments.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            disabled={
              !hasValidClassAndSection || !timetable || timetable.config.periods.length === 0
            }
          >
            <Printer className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Print Timetable
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void timetableQuery.refetch()}
            disabled={!hasValidClassAndSection || timetableQuery.isFetching}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
          {capabilities.canSaveConfig && !timetableQuery.isError ? (
            <Button type="button" variant="primary" size="sm" onClick={() => setConfigOpen(true)}>
              <Settings2 className="mr-1.5 h-3.5 w-3.5" />
              Configure Timetable
            </Button>
          ) : null}
        </div>
      </div>

      {/* Class and Section Selector Bar */}
      <Card>
        <CardContent className="grid gap-4 p-4 md:grid-cols-3 md:items-end">
          <div className="space-y-1.5">
            <label htmlFor="timetable-class-select" className="text-xs font-medium text-foreground">
              Class
            </label>
            <Select
              id="timetable-class-select"
              value={selectedClassId ? String(selectedClassId) : ''}
              disabled={classesQuery.isLoading || classes.length === 0}
              onChange={(e) => {
                const nextId = Number(e.target.value);
                setSelectedClassId(Number.isInteger(nextId) && nextId > 0 ? nextId : null);
                setSelectedSectionId(null);
              }}
            >
              <option value="">
                {classesQuery.isLoading
                  ? 'Loading classes…'
                  : classes.length === 0
                    ? 'No classes found'
                    : 'Select a class'}
              </option>
              {classes.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.className}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="timetable-section-select"
              className="text-xs font-medium text-foreground"
            >
              Section
            </label>
            <Select
              id="timetable-section-select"
              value={selectedSectionId ? String(selectedSectionId) : ''}
              disabled={!selectedClassId || sectionsQuery.isLoading || sections.length === 0}
              onChange={(e) => {
                const nextId = Number(e.target.value);
                setSelectedSectionId(Number.isInteger(nextId) && nextId > 0 ? nextId : null);
              }}
            >
              <option value="">
                {!selectedClassId
                  ? 'Select a class first'
                  : sectionsQuery.isLoading
                    ? 'Loading sections…'
                    : sections.length === 0
                      ? 'No sections for this class'
                      : 'Select a section'}
              </option>
              {sections.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center justify-start gap-2 md:justify-end">
            <div className="inline-flex rounded-md border border-border bg-surface-muted p-0.5">
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'weekly' ? 'primary' : 'ghost'}
                onClick={() => setViewMode('weekly')}
              >
                Weekly Matrix
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewMode === 'daily' ? 'primary' : 'ghost'}
                onClick={() => setViewMode('daily')}
              >
                Daily View
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Academic Empty / Error States */}
      {classesQuery.isError ? (
        <ErrorState
          title="Unable to Load Classes"
          message={normalizeApiError(classesQuery.error).message}
          onRetry={() => void classesQuery.refetch()}
        />
      ) : !classesQuery.isLoading && classes.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-8 w-8 text-muted-foreground" />}
          title="No Classes Configured"
          description="Create at least one class before configuring or viewing a timetable."
          action={
            <Link
              to="/admin/classes"
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Go to Classes
            </Link>
          }
        />
      ) : selectedClassId && !sectionsQuery.isLoading && sections.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-8 w-8 text-muted-foreground" />}
          title="No Sections in Selected Class"
          description="Add a section to this class before assigning timetable slots."
          action={
            <Link
              to={`/admin/classes/${selectedClassId}`}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Manage Sections
            </Link>
          }
        />
      ) : !hasValidClassAndSection ? (
        <EmptyState
          icon={<CalendarDays className="h-8 w-8 text-muted-foreground" />}
          title="Select Class and Section"
          description="Choose a class and section above to load the timetable."
        />
      ) : timetableQuery.isLoading ? (
        <div className="space-y-3" aria-label="Loading timetable">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : timetableQuery.isError ? (
        <ErrorState
          title="Unable to Load Timetable"
          message={normalizeApiError(timetableQuery.error).message}
          onRetry={() => void timetableQuery.refetch()}
        />
      ) : timetable ? (
        <div className="space-y-4">
          {timetable.validationIssues.length > 0 ? (
            <Alert variant="warning" title="Timetable Data Warnings">
              <ul className="list-disc space-y-1 pl-4 text-xs">
                {timetable.validationIssues.map((issue, i) => (
                  <li key={`${issue}-${i}`}>{issue}</li>
                ))}
              </ul>
            </Alert>
          ) : null}

          {!timetable.config.isConfigured ? (
            <EmptyState
              icon={<Settings2 className="h-8 w-8 text-muted-foreground" />}
              title="Timetable Not Configured"
              description="Save the number of periods per day (1–12) before assigning slots."
              action={
                capabilities.canSaveConfig ? (
                  <Button type="button" variant="primary" onClick={() => setConfigOpen(true)}>
                    Configure Timetable
                  </Button>
                ) : null
              }
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>
                  Periods/day:{' '}
                  <strong className="text-foreground">{timetable.config.numPeriods}</strong>
                </span>
                <span>•</span>
                <span>
                  Repeat mode:{' '}
                  <strong className="text-foreground">
                    {timetable.config.sameForAllDays ? 'Same for all 6 weekdays' : 'Per-day'}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Assigned slots:{' '}
                  <strong className="text-foreground">{timetable.entries.length}</strong>
                </span>
              </div>

              {viewMode === 'weekly' ? (
                <TimetableWeeklyMatrix
                  timetable={timetable}
                  canAssignSlots={capabilities.canAssignSlots}
                  canRemoveSlots={capabilities.canRemoveSlots}
                  onAssignCell={(day, periodNo) => setAssignTarget({ day, periodNo })}
                  onRemoveEntry={(entry) => setRemoveTarget(entry)}
                />
              ) : (
                <TimetableDailySchedule
                  timetable={timetable}
                  selectedDay={selectedDay}
                  onSelectDay={setSelectedDay}
                  canAssignSlots={capabilities.canAssignSlots}
                  canRemoveSlots={capabilities.canRemoveSlots}
                  onAssignCell={(day, periodNo) => setAssignTarget({ day, periodNo })}
                  onRemoveEntry={(entry) => setRemoveTarget(entry)}
                />
              )}
            </>
          )}
        </div>
      ) : null}

      {validSchoolId ? (
        <TimetableConfigurationDialog
          open={configOpen}
          onOpenChange={setConfigOpen}
          schoolId={validSchoolId}
          currentConfig={
            timetable?.config ?? {
              schoolId: validSchoolId,
              isConfigured: false,
              numPeriods: 6,
              sameForAllDays: false,
              days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
              periods: [],
            }
          }
          isSubmitting={saveConfig.isPending}
          onRefreshState={() => void timetableQuery.refetch()}
          onSaveConfig={async (payload) => {
            const res = await saveConfig.mutateAsync(payload);
            addToast({
              variant: 'success',
              title: 'Configuration Saved',
              description: res.message,
            });
          }}
        />
      ) : null}

      {timetable && validSchoolId && selectedClassObj && selectedSectionObj && assignTarget ? (
        <AssignTimetableSlotDialog
          open={Boolean(assignTarget)}
          onOpenChange={(open) => {
            if (!open) setAssignTarget(null);
          }}
          schoolId={validSchoolId}
          classId={selectedClassObj.id}
          className={selectedClassObj.className}
          sectionId={selectedSectionObj.id}
          sectionName={selectedSectionObj.name}
          day={assignTarget.day}
          periodNo={assignTarget.periodNo}
          numPeriods={timetable.config.numPeriods}
          defaultSameForAllDays={timetable.config.sameForAllDays ?? false}
          subjects={effectiveSubjects}
          isSubmitting={assignSlot.isPending}
          onAssignSlot={async (payload) => {
            const res = await assignSlot.mutateAsync(payload);
            addToast({ variant: 'success', title: 'Slot Assigned', description: res.message });
          }}
        />
      ) : null}

      {validSchoolId && selectedClassObj && selectedSectionObj && removeTarget ? (
        <RemoveTimetableSlotDialog
          open={Boolean(removeTarget)}
          onOpenChange={(open) => {
            if (!open) setRemoveTarget(null);
          }}
          schoolId={validSchoolId}
          className={selectedClassObj.className}
          sectionName={selectedSectionObj.name}
          entry={removeTarget}
          isSubmitting={removeSlot.isPending}
          onRefreshState={() => void timetableQuery.refetch()}
          onConfirmRemove={async (params) => {
            const res = await removeSlot.mutateAsync(params);
            addToast({ variant: 'success', title: 'Slot Removed', description: res.message });
          }}
        />
      ) : null}
    </div>
  );
}
