import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clock,
  FolderCheck,
  Layers,
  Lock,
  School,
  Video,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { getTodayTimetableDay } from '@/api/contracts/timetable';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { ErrorState, Skeleton } from '@/components/ui/Feedback';
import {
  filterTeacherAuthorizedFolders,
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
  const formattedDate = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date()),
    [],
  );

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

  const authorizedFolders = useMemo(() => {
    if (!identity || !rootCatalogQuery.data) return [];
    return filterTeacherAuthorizedFolders(rootCatalogQuery.data.folders, identity);
  }, [identity, rootCatalogQuery.data]);

  const canAddVideo =
    !rootCatalogQuery.isLoading && !rootCatalogQuery.isError && authorizedFolders.length > 0;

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
      <section className="relative overflow-hidden rounded-xl border border-indigo-950/20 bg-[#172B4D] p-5 text-white shadow-sm dark:border-slate-800 dark:bg-[#131C31] sm:p-6">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 -right-8 h-44 w-44 text-indigo-400/15"
          viewBox="0 0 200 200"
          fill="none"
        >
          <circle cx="120" cy="80" r="72" stroke="currentColor" strokeWidth="18" />
          <circle cx="70" cy="130" r="38" stroke="currentColor" strokeWidth="12" />
        </svg>

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-medium tracking-wide text-indigo-200 uppercase">
              {formattedDate}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[30px]">
              Welcome, {identity.name}
            </h1>
            {identity.schoolName ? (
              <p className="flex items-center gap-1.5 text-sm text-slate-300">
                <School className="h-4 w-4 shrink-0 text-indigo-300" aria-hidden="true" />
                <span>{identity.schoolName}</span>
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/teacher/timetable"
              className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              View Timetable
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Teaching overview" className="grid gap-4 sm:grid-cols-3">
        <Card className="border-border bg-surface shadow-xs">
          <CardContent className="flex items-center gap-4 p-4 sm:p-5">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-400">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-medium text-muted-foreground">Assigned Classes</div>
              {timetableQuery.isLoading && mergedClasses.length === 0 ? (
                <Skeleton className="mt-1 h-7 w-14" />
              ) : timetableQuery.isError && mergedClasses.length === 0 ? (
                <div className="mt-1 text-sm font-medium text-muted-foreground">Unavailable</div>
              ) : (
                <div className="mt-0.5 text-2xl font-semibold tracking-tight text-foreground sm:text-[30px]">
                  {mergedClasses.length}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-xs">
          <CardContent className="flex items-center gap-4 p-4 sm:p-5">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-400">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-medium text-muted-foreground">
                Today&apos;s Periods ({today})
              </div>
              {timetableQuery.isLoading ? (
                <Skeleton className="mt-1 h-7 w-14" />
              ) : timetableQuery.isError ? (
                <div className="mt-1 text-sm font-medium text-muted-foreground">Unavailable</div>
              ) : (
                <div className="mt-0.5 text-2xl font-semibold tracking-tight text-foreground sm:text-[30px]">
                  {todayPeriods.length}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-xs">
          <CardContent className="flex items-center gap-4 p-4 sm:p-5">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-700 dark:bg-amber-400/15 dark:text-amber-400">
              <FolderCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-medium text-muted-foreground">Content Folders</div>
              {rootCatalogQuery.isLoading ? (
                <Skeleton className="mt-1 h-7 w-14" />
              ) : rootCatalogQuery.isError ? (
                <div className="mt-1 text-sm font-medium text-muted-foreground">Unavailable</div>
              ) : (
                <div className="mt-0.5 text-2xl font-semibold tracking-tight text-foreground sm:text-[30px]">
                  {authorizedFolders.length}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="border-border bg-surface shadow-xs lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <CardTitle className="text-base font-semibold text-foreground">
              Today&apos;s Schedule
            </CardTitle>
            <Link
              to="/teacher/timetable"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--primary-accent)] hover:underline"
            >
              View Full Timetable
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            {timetableQuery.isLoading ? (
              <div className="space-y-2.5">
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
              <div className="flex items-center gap-3 rounded-lg border border-dashed border-border bg-surface-muted px-4 py-5 text-sm text-muted-foreground">
                <CalendarDays className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>No periods scheduled today</span>
              </div>
            ) : (
              <ol className="space-y-2.5">
                {todayPeriods.map((slot) => (
                  <li
                    key={`${slot.dayOfWeek}-${slot.periodNo}-${slot.classId ?? 'c'}-${slot.sectionId ?? 's'}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-muted px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex h-7 min-w-[2rem] items-center justify-center rounded-md bg-indigo-500/10 px-2 text-xs font-semibold text-[var(--primary-accent)]">
                        P{slot.periodNo}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-foreground">
                          {slot.classId && classLookup.get(slot.classId)
                            ? `${classLookup.get(slot.classId)}${slot.sectionId && sectionLookup.get(slot.sectionId) ? ` · Section ${sectionLookup.get(slot.sectionId)}` : ''}`
                            : `Period ${slot.periodNo}`}
                        </div>
                        {slot.subjectName ? (
                          <div className="truncate text-xs text-muted-foreground">
                            {slot.subjectName}
                          </div>
                        ) : null}
                      </div>
                    </div>
                    {slot.startTime ? (
                      <span className="text-xs font-medium text-muted-foreground">
                        {slot.startTime}
                        {slot.endTime ? ` – ${slot.endTime}` : ''}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-surface shadow-xs lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-foreground">
              Teaching Workspace
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2.5">
            <Link
              to="/teacher/classes"
              className="group flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-3 transition-colors hover:border-border-interactive hover:bg-surface-muted"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-sm font-medium text-foreground">My Classes</div>
                  <div className="text-xs text-muted-foreground">Assigned classes and sections</div>
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>

            <Link
              to="/teacher/timetable"
              className="group flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-3 transition-colors hover:border-border-interactive hover:bg-surface-muted"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-sm font-medium text-foreground">My Timetable</div>
                  <div className="text-xs text-muted-foreground">Daily and weekly schedule</div>
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>

            <Link
              to="/teacher/content"
              className="group flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-3 transition-colors hover:border-border-interactive hover:bg-surface-muted"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-sm font-medium text-foreground">My Content</div>
                  <div className="text-xs text-muted-foreground">Folders, videos, and MCQs</div>
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>

            {canAddVideo ? (
              <Link
                to="/teacher/content?action=add-video"
                className="group flex items-center justify-between rounded-lg border border-border bg-surface px-3.5 py-3 transition-colors hover:border-border-interactive hover:bg-surface-muted"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                    <Video className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-sm font-medium text-foreground">Add Video</div>
                    <div className="text-xs text-muted-foreground">
                      Publish to an authorized folder
                    </div>
                  </div>
                </div>
                <ArrowRight
                  className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <div
                aria-disabled="true"
                className="flex items-center justify-between rounded-lg border border-dashed border-border bg-surface-muted px-3.5 py-3 opacity-80"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-surface text-muted-foreground">
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-sm font-medium text-foreground">Add Video Unavailable</div>
                    <div className="text-xs text-muted-foreground">
                      Requires an authorized writable folder
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
