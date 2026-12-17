import { CalendarDays, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { TimetableDay } from '@/api/contracts/timetable';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/DataDisplay';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { useStudentIdentity } from '@/features/student/hooks/useStudentLearningQueries';
import { useStudentTheme } from '@/features/student/themes/studentThemeContext';
import { cn } from '@/utils/cn';
import {
  TimetableDailySchedule,
  TimetableWeeklyMatrix,
} from '@/features/timetable/components/TimetableScheduleViews';
import { useStudentTimetableQuery } from '@/features/timetable/hooks/useTimetableQueries';

type ViewMode = 'weekly' | 'daily';

export function StudentTimetablePage() {
  const identity = useStudentIdentity();
  const { theme } = useStudentTheme();
  const timetableQuery = useStudentTimetableQuery({ enabled: Boolean(identity) });
  const [viewMode, setViewMode] = useState<ViewMode>('weekly');
  const [selectedDay, setSelectedDay] = useState<TimetableDay>('Monday');

  if (!identity) {
    return (
      <ErrorState
        title="Student Identity Unavailable"
        message="Please sign in again with a valid Student account to view your timetable."
      />
    );
  }

  const timetable = timetableQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className={cn('tracking-tight text-foreground', theme.headingScaleClass)}>
              My Timetable
            </h1>
            {identity.className || identity.sectionName ? (
              <Badge variant="outline" className={theme.badgeAccentClass}>
                {[identity.className, identity.sectionName].filter(Boolean).join(' — ')}
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Your weekly and daily class schedule.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void timetableQuery.refetch()}
            disabled={timetableQuery.isFetching}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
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
      </div>

      {timetableQuery.isLoading ? (
        <div className="space-y-3" aria-label="Loading student timetable">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : timetableQuery.isError ? (
        <ErrorState
          title="Unable to Load Timetable"
          message={normalizeApiError(timetableQuery.error).message}
          onRetry={() => void timetableQuery.refetch()}
        />
      ) : !timetable || !timetable.config.isConfigured ? (
        <EmptyState
          icon={<CalendarDays className="h-8 w-8 text-muted-foreground" />}
          title="Timetable Unavailable"
          description="Your school or class timetable has not been configured yet."
        />
      ) : timetable.entries.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-8 w-8 text-muted-foreground" />}
          title="No Classes Scheduled Yet"
          description="Your timetable is set up, and class periods will appear here once assigned."
        />
      ) : viewMode === 'weekly' ? (
        <TimetableWeeklyMatrix
          timetable={timetable}
          canAssignSlots={false}
          canRemoveSlots={false}
        />
      ) : (
        <TimetableDailySchedule
          timetable={timetable}
          selectedDay={selectedDay}
          onSelectDay={setSelectedDay}
          canAssignSlots={false}
          canRemoveSlots={false}
        />
      )}
    </div>
  );
}
