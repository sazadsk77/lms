import { ArrowRight, CalendarDays, Layers, School, Video } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { getTodayTimetableDay } from '@/api/contracts/timetable';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import {
  useTeacherCatalogTreeQuery,
  useTeacherIdentity,
  useTeacherProfileQuery,
  useTeacherTimetableQuery,
} from '@/features/teacher/hooks/useTeacherQueries';

export function TeacherDashboardPage() {
  const identity = useTeacherIdentity();
  useTeacherProfileQuery(Boolean(identity));
  const timetableQuery = useTeacherTimetableQuery(Boolean(identity));
  const rootCatalogQuery = useTeacherCatalogTreeQuery(0, null, Boolean(identity));

  const today = getTodayTimetableDay();

  const todayPeriods = useMemo(() => {
    const entries = timetableQuery.data?.entries ?? [];
    return entries
      .filter((entry) => entry.dayOfWeek === today)
      .sort((a, b) => a.periodNo - b.periodNo);
  }, [timetableQuery.data?.entries, today]);

  const classLookup = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of timetableQuery.data?.classes ?? []) map.set(c.id, c.className);
    for (const c of identity?.assignedClasses ?? []) map.set(c.classId, c.className);
    return map;
  }, [identity?.assignedClasses, timetableQuery.data?.classes]);

  const sectionLookup = useMemo(() => {
    const map = new Map<number, string>();
    for (const s of timetableQuery.data?.sections ?? []) map.set(s.id, s.name);
    for (const c of identity?.assignedClasses ?? []) {
      if (c.sectionId && c.sectionName) map.set(c.sectionId, c.sectionName);
    }
    return map;
  }, [identity?.assignedClasses, timetableQuery.data?.sections]);

  const mergedClasses = useMemo(() => {
    const map = new Map<
      string,
      { classId: number; className: string; sectionName: string | null }
    >();
    for (const cls of identity?.assignedClasses ?? []) {
      map.set(`${cls.classId}:${cls.sectionName ?? ''}`, {
        classId: cls.classId,
        className: cls.className,
        sectionName: cls.sectionName,
      });
    }
    for (const entry of timetableQuery.data?.entries ?? []) {
      const cName = entry.classId ? classLookup.get(entry.classId) : undefined;
      if (entry.classId && cName) {
        const sName = entry.sectionId ? (sectionLookup.get(entry.sectionId) ?? null) : null;
        map.set(`${entry.classId}:${sName ?? ''}`, {
          classId: entry.classId,
          className: cName,
          sectionName: sName,
        });
      }
    }
    return Array.from(map.values());
  }, [classLookup, identity?.assignedClasses, sectionLookup, timetableQuery.data?.entries]);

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
      <section className="rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Welcome, {identity.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {identity.schoolName ? (
                <Badge variant="outline" className="gap-1.5">
                  <School className="h-3.5 w-3.5" aria-hidden="true" />
                  {identity.schoolName}
                </Badge>
              ) : null}
              {identity.staffCode ? (
                <Badge variant="secondary">Staff Code: {identity.staffCode}</Badge>
              ) : null}
              {identity.qualification ? (
                <Badge variant="outline">{identity.qualification}</Badge>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/teacher/content?action=add-video"
              className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Video className="h-4 w-4" aria-hidden="true" />
              Add Video
            </Link>
            <Link
              to="/teacher/timetable"
              className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              My Timetable
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Assigned Classes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {timetableQuery.isLoading && mergedClasses.length === 0 ? (
              <Skeleton className="h-7 w-16" />
            ) : mergedClasses.length > 0 ? (
              <div className="text-2xl font-bold text-foreground">{mergedClasses.length}</div>
            ) : (
              <div className="text-sm text-muted-foreground">Not assigned yet</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Today&apos;s Periods ({today})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {timetableQuery.isLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : timetableQuery.isError ? (
              <div className="text-sm text-muted-foreground">Unavailable</div>
            ) : (
              <div className="text-2xl font-bold text-foreground">{todayPeriods.length}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Content Folders
            </CardTitle>
          </CardHeader>
          <CardContent>
            {rootCatalogQuery.isLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : rootCatalogQuery.isError ? (
              <div className="text-sm text-muted-foreground">Unavailable</div>
            ) : (
              <div className="text-2xl font-bold text-foreground">
                {rootCatalogQuery.data?.folders.length ?? 0}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">Today&apos;s Schedule ({today})</CardTitle>
            <Link
              to="/teacher/timetable"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Full Timetable
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            {timetableQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : timetableQuery.isError ? (
              <ErrorState
                title="Timetable Unavailable"
                message={normalizeApiError(timetableQuery.error).message}
                onRetry={() => void timetableQuery.refetch()}
              />
            ) : todayPeriods.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-6 w-6 text-muted-foreground" />}
                title="No Scheduled Periods Today"
                description="You have no periods assigned for today."
              />
            ) : (
              <ul className="space-y-2">
                {todayPeriods.map((slot) => (
                  <li
                    key={`${slot.dayOfWeek}-${slot.periodNo}-${slot.classId ?? 'c'}-${slot.sectionId ?? 's'}`}
                    className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/50 px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <div className="font-medium text-foreground">
                        Period {slot.periodNo}
                        {slot.classId && classLookup.get(slot.classId)
                          ? ` — ${classLookup.get(slot.classId)}${slot.sectionId && sectionLookup.get(slot.sectionId) ? ` (${sectionLookup.get(slot.sectionId)})` : ''}`
                          : ''}
                      </div>
                      {slot.subjectName ? (
                        <div className="text-xs text-muted-foreground">{slot.subjectName}</div>
                      ) : null}
                    </div>
                    {slot.startTime ? (
                      <span className="text-xs text-muted-foreground">
                        {slot.startTime}
                        {slot.endTime ? ` – ${slot.endTime}` : ''}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">Quick Shortcuts</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Link
              to="/teacher/classes"
              className="flex items-center justify-between rounded-lg border border-border bg-surface p-3.5 transition-colors hover:border-border-interactive hover:bg-surface-muted"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
                My Classes
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </Link>
            <Link
              to="/teacher/timetable"
              className="flex items-center justify-between rounded-lg border border-border bg-surface p-3.5 transition-colors hover:border-border-interactive hover:bg-surface-muted"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                My Timetable
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </Link>
            <Link
              to="/teacher/content"
              className="flex items-center justify-between rounded-lg border border-border bg-surface p-3.5 transition-colors hover:border-border-interactive hover:bg-surface-muted"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                <Video className="h-4 w-4 text-primary" aria-hidden="true" />
                My Content
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </Link>
            <Link
              to="/teacher/content?action=add-video"
              className="flex items-center justify-between rounded-lg border border-border bg-surface p-3.5 transition-colors hover:border-border-interactive hover:bg-surface-muted"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium text-foreground">
                <Video className="h-4 w-4 text-primary" aria-hidden="true" />
                Add Video
              </span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
