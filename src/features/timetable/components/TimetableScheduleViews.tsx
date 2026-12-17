import { AlertTriangle, Clock, Plus, Trash2 } from 'lucide-react';
import type {
  TimetableCellState,
  TimetableDataResult,
  TimetableDay,
  TimetablePeriodMeta,
  TimetableSlotEntry,
} from '@/api/contracts/timetable';
import { getTimetableCellKey } from '@/api/contracts/timetable';
import { TimetableCell, TimetableGrid } from '@/components/learning/AssessmentAndTimetable';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { Button } from '@/components/ui/Button';

export interface TimetableScheduleViewProps {
  timetable: TimetableDataResult;
  canAssignSlots: boolean;
  canRemoveSlots: boolean;
  emptySlotLabel?: string;
  onAssignCell?: (day: TimetableDay, periodNo: number) => void;
  onRemoveEntry?: (entry: TimetableSlotEntry) => void;
}

function formatPeriodTime(
  period: TimetablePeriodMeta,
  entry?: TimetableSlotEntry | null,
): string | null {
  const start = entry?.startTime ?? period.startTime;
  const end = entry?.endTime ?? period.endTime;
  if (start && end) return `${start} – ${end}`;
  if (start) return start;
  return null;
}

function TimetableSlotContent({
  cell,
  periodMeta,
  canAssignSlots,
  canRemoveSlots,
  emptySlotLabel = 'Empty slot',
  onAssignCell,
  onRemoveEntry,
}: {
  cell: TimetableCellState;
  periodMeta: TimetablePeriodMeta;
  canAssignSlots: boolean;
  canRemoveSlots: boolean;
  emptySlotLabel?: string;
  onAssignCell?: (day: TimetableDay, periodNo: number) => void;
  onRemoveEntry?: (entry: TimetableSlotEntry) => void;
}) {
  if (cell.status === 'conflict' || cell.status === 'invalid') {
    return (
      <div
        className="flex min-h-[76px] flex-col justify-between rounded border border-destructive/40 bg-destructive/5 p-2 text-left"
        role="status"
      >
        <div className="flex items-start gap-1.5 text-xs font-semibold text-destructive">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{cell.status === 'conflict' ? 'Conflicting Slots' : 'Invalid Slot'}</span>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          {cell.issueMessage ?? 'Slot metadata is incomplete or conflicting.'}
        </p>
      </div>
    );
  }

  if (cell.status === 'empty' || !cell.entry) {
    return (
      <div className="flex min-h-[76px] flex-col items-center justify-center gap-1 rounded border border-dashed border-border bg-surface-muted/40 p-2 text-center">
        <span className="text-[11px] text-muted-foreground">{emptySlotLabel}</span>
        {canAssignSlots && onAssignCell ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => onAssignCell(cell.day, cell.periodNo)}
            aria-label={`Assign ${cell.day} Period ${cell.periodNo}`}
          >
            <Plus className="mr-1 h-3 w-3" />
            Assign
          </Button>
        ) : null}
      </div>
    );
  }

  const entry = cell.entry;
  const timeLabel = formatPeriodTime(periodMeta, entry);

  return (
    <div className="flex min-h-[76px] flex-col justify-between gap-1.5 rounded border border-border bg-primary/5 p-2 text-left">
      <div className="min-w-0">
        {canRemoveSlots && onRemoveEntry ? (
          <TimetableCell
            subject={entry.subjectName}
            {...(entry.teacherName ? { teacher: entry.teacherName } : {})}
            {...(timeLabel ? { classLabel: timeLabel } : {})}
            onClick={() => onRemoveEntry(entry)}
          />
        ) : (
          <div>
            <div
              className="truncate text-xs font-semibold text-foreground"
              title={entry.subjectName}
            >
              {entry.subjectName}
            </div>
            {entry.teacherName ? (
              <div className="truncate text-[11px] text-muted-foreground" title={entry.teacherName}>
                {entry.teacherName}
              </div>
            ) : null}
            {timeLabel ? (
              <div className="truncate text-[11px] text-muted-foreground">{timeLabel}</div>
            ) : null}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-1">
        {entry.sameForAllDays ? (
          <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
            All Days
          </Badge>
        ) : (
          <span />
        )}
        {canRemoveSlots && onRemoveEntry ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 px-1.5 text-[11px] text-destructive hover:text-destructive"
            onClick={() => onRemoveEntry(entry)}
            aria-label={`Remove ${entry.subjectName} on ${cell.day} Period ${cell.periodNo}`}
          >
            <Trash2 className="mr-1 h-3 w-3" />
            Remove
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function TimetableWeeklyMatrix({
  timetable,
  canAssignSlots,
  canRemoveSlots,
  emptySlotLabel = 'Empty slot',
  onAssignCell,
  onRemoveEntry,
}: TimetableScheduleViewProps) {
  const { days, periods } = timetable.config;
  const periodNumbers = periods.map((p) => p.periodNo);
  const periodMap = new Map(periods.map((p) => [p.periodNo, p]));

  return (
    <TimetableGrid
      days={days}
      periods={periodNumbers}
      renderCell={(dayStr, periodNo) => {
        const day = dayStr as TimetableDay;
        const key = getTimetableCellKey(day, periodNo);
        const cell: TimetableCellState = timetable.cellsByKey[key] ?? {
          day,
          periodNo,
          status: 'empty',
          entry: null,
          conflictingEntries: [],
          issueMessage: null,
        };
        const meta = periodMap.get(periodNo) ?? {
          periodNo,
          label: `Period ${periodNo}`,
          startTime: null,
          endTime: null,
          isBreak: false,
        };
        return (
          <TimetableSlotContent
            cell={cell}
            periodMeta={meta}
            canAssignSlots={canAssignSlots}
            canRemoveSlots={canRemoveSlots}
            emptySlotLabel={emptySlotLabel}
            {...(onAssignCell ? { onAssignCell } : {})}
            {...(onRemoveEntry ? { onRemoveEntry } : {})}
          />
        );
      }}
    />
  );
}

export interface TimetableDailyScheduleProps extends TimetableScheduleViewProps {
  selectedDay: TimetableDay;
  onSelectDay: (day: TimetableDay) => void;
}

export function TimetableDailySchedule({
  timetable,
  selectedDay,
  onSelectDay,
  canAssignSlots,
  canRemoveSlots,
  emptySlotLabel = 'Empty slot',
  onAssignCell,
  onRemoveEntry,
}: TimetableDailyScheduleProps) {
  const { days, periods } = timetable.config;
  const activeDay = days.includes(selectedDay) ? selectedDay : (days[0] ?? 'Monday');

  return (
    <div className="space-y-3">
      <div
        className="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Select weekday for daily timetable"
      >
        {days.map((day) => {
          const isSelected = day === activeDay;
          return (
            <Button
              key={day}
              type="button"
              role="tab"
              aria-selected={isSelected}
              variant={isSelected ? 'primary' : 'outline'}
              size="sm"
              onClick={() => onSelectDay(day)}
            >
              {day}
            </Button>
          );
        })}
      </div>

      <div className="space-y-2">
        {periods.map((period) => {
          const key = getTimetableCellKey(activeDay, period.periodNo);
          const cell: TimetableCellState = timetable.cellsByKey[key] ?? {
            day: activeDay,
            periodNo: period.periodNo,
            status: 'empty',
            entry: null,
            conflictingEntries: [],
            issueMessage: null,
          };
          const timeLabel = formatPeriodTime(period, cell.entry);

          return (
            <Card key={`${activeDay}-${period.periodNo}`}>
              <CardContent className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {period.label}
                    </span>
                    {timeLabel ? (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {timeLabel}
                      </span>
                    ) : null}
                    {cell.entry?.sameForAllDays ? (
                      <Badge variant="secondary" className="text-[10px]">
                        All Days
                      </Badge>
                    ) : null}
                  </div>

                  {cell.status === 'conflict' || cell.status === 'invalid' ? (
                    <div className="flex items-start gap-1.5 text-xs text-destructive">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{cell.issueMessage ?? 'Conflicting or invalid slot'}</span>
                    </div>
                  ) : cell.status === 'assigned' && cell.entry ? (
                    <div>
                      <div className="text-sm font-semibold text-foreground">
                        {cell.entry.subjectName}
                      </div>
                      {cell.entry.teacherName ? (
                        <div className="text-xs text-muted-foreground">
                          Teacher: {cell.entry.teacherName}
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground">{emptySlotLabel}</div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {cell.status === 'empty' && canAssignSlots && onAssignCell ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onAssignCell(activeDay, period.periodNo)}
                      aria-label={`Assign ${activeDay} Period ${period.periodNo}`}
                    >
                      <Plus className="mr-1.5 h-3.5 w-3.5" />
                      Assign Slot
                    </Button>
                  ) : null}
                  {cell.status === 'assigned' && cell.entry && canRemoveSlots && onRemoveEntry ? (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => onRemoveEntry(cell.entry!)}
                      aria-label={`Remove ${cell.entry.subjectName} on ${activeDay} Period ${period.periodNo}`}
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                      Remove
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
