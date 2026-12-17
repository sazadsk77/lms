import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { getTodayTimetableDay, TIMETABLE_DAYS, type TimetableDay } from '@/api/contracts/timetable';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import {
  useTeacherIdentity,
  useTeacherTimetableQuery,
} from '@/features/teacher/hooks/useTeacherQueries';
import {
  TimetableDailySchedule,
  TimetableWeeklyMatrix,
} from '@/features/timetable/components/TimetableScheduleViews';

type ScheduleViewMode = 'today' | 'weekly';

export function TeacherTimetablePage() {
  const identity = useTeacherIdentity();
  const timetableQuery = useTeacherTimetableQuery(Boolean(identity));
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('today');
  const [selectedDay, setSelectedDay] = useState<TimetableDay>(() => getTodayTimetableDay());

  if (!identity) {
    return (
      <ErrorState
        title="Teacher Identity Unavailable"
        message="Please sign in again with a valid Teacher account."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">My Timetable</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Read-only personal teaching schedule.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-border bg-surface-muted p-0.5">
          <Button
            type="button"
            size="sm"
            variant={viewMode === 'today' ? 'primary' : 'ghost'}
            onClick={() => setViewMode('today')}
          >
            Daily View
          </Button>
          <Button
            type="button"
            size="sm"
            variant={viewMode === 'weekly' ? 'primary' : 'ghost'}
            onClick={() => setViewMode('weekly')}
          >
            Weekly View
          </Button>
        </div>
      </div>

      {viewMode === 'today' ? (
        <div className="flex flex-wrap gap-1.5">
          {TIMETABLE_DAYS.map((day) => (
            <Button
              key={day}
              type="button"
              size="sm"
              variant={selectedDay === day ? 'primary' : 'outline'}
              onClick={() => setSelectedDay(day)}
            >
              {day}
            </Button>
          ))}
        </div>
      ) : null}

      {timetableQuery.isLoading ? (
        <div className="space-y-3" aria-label="Loading timetable">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : timetableQuery.isError ? (
        <ErrorState
          title="Unable to Load Timetable"
          message={normalizeApiError(timetableQuery.error).message}
          onRetry={() => void timetableQuery.refetch()}
        />
      ) : !timetableQuery.data || timetableQuery.data.config.periods.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-8 w-8 text-muted-foreground" />}
          title="Timetable Not Configured"
          description="Your school has not configured timetable periods yet."
        />
      ) : viewMode === 'today' ? (
        <TimetableDailySchedule
          timetable={timetableQuery.data}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
          canAssignSlots={false}
          canRemoveSlots={false}
        />
      ) : (
        <TimetableWeeklyMatrix
          timetable={timetableQuery.data}
          canAssignSlots={false}
          canRemoveSlots={false}
        />
      )}
    </div>
  );
}
