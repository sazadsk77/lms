import { ArrowLeft, CalendarDays, Lock, Video } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import {
  useTeacherIdentity,
  useTeacherTimetableQuery,
} from '@/features/teacher/hooks/useTeacherQueries';

export function TeacherClassDetailsPage() {
  const { classId } = useParams<{ classId: string }>();
  const numericClassId = Number(classId);
  const identity = useTeacherIdentity();
  const timetableQuery = useTeacherTimetableQuery(Boolean(identity));

  const classInfo = useMemo(() => {
    if (!Number.isInteger(numericClassId) || numericClassId <= 0) return null;

    const assignedMatches = (identity?.assignedClasses ?? []).filter(
      (c) => c.classId === numericClassId,
    );
    const timetableMatches = (timetableQuery.data?.entries ?? []).filter(
      (e) => e.classId === numericClassId,
    );

    if (assignedMatches.length === 0 && timetableMatches.length === 0) {
      return null;
    }

    const className =
      assignedMatches[0]?.className ??
      timetableQuery.data?.classes.find((c) => c.id === numericClassId)?.className ??
      null;
    if (!className) return null;

    const sectionLookup = new Map<number, string>();
    for (const s of timetableQuery.data?.sections ?? []) sectionLookup.set(s.id, s.name);

    const sections = Array.from(
      new Set(
        [
          ...assignedMatches.map((m) => m.sectionName),
          ...timetableMatches.map((m) =>
            m.sectionId ? (sectionLookup.get(m.sectionId) ?? null) : null,
          ),
        ].filter((s): s is string => Boolean(s)),
      ),
    );

    return {
      classId: numericClassId,
      className,
      sections,
      sectionLookup,
      periods: timetableMatches,
    };
  }, [
    identity?.assignedClasses,
    numericClassId,
    timetableQuery.data?.classes,
    timetableQuery.data?.entries,
    timetableQuery.data?.sections,
  ]);

  if (!identity) {
    return (
      <ErrorState
        title="Teacher Identity Unavailable"
        message="Please sign in again with a valid Teacher account."
      />
    );
  }

  if (!classInfo) {
    return (
      <EmptyState
        icon={<Lock className="h-8 w-8 text-muted-foreground" />}
        title="Class Not Authorized"
        description="This class is not in your assigned teaching schedule."
        action={
          <Link
            to="/teacher/classes"
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-muted"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to My Classes
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/teacher/classes"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to My Classes
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
            {classInfo.className}
          </h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {classInfo.sections.map((sec) => (
              <Badge key={sec} variant="secondary">
                Section {sec}
              </Badge>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/teacher/timetable"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground hover:bg-surface-muted"
          >
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Class Timetable
          </Link>
          <Link
            to="/teacher/content"
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Video className="h-4 w-4" aria-hidden="true" />
            Learning Content
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Scheduled Periods</CardTitle>
        </CardHeader>
        <CardContent>
          {classInfo.periods.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No timetable periods are currently scheduled for this class.
            </p>
          ) : (
            <ul className="space-y-2">
              {classInfo.periods.map((slot) => (
                <li
                  key={`${slot.dayOfWeek}-${slot.periodNo}-${slot.sectionId ?? 's'}`}
                  className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/50 px-3.5 py-2.5 text-sm"
                >
                  <span className="font-medium text-foreground">
                    {slot.dayOfWeek} · Period {slot.periodNo}
                    {slot.sectionId && classInfo.sectionLookup.get(slot.sectionId)
                      ? ` · Section ${classInfo.sectionLookup.get(slot.sectionId)}`
                      : ''}
                  </span>
                  {slot.subjectName ? (
                    <span className="text-xs text-muted-foreground">{slot.subjectName}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Student Directory</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Class-scoped student rosters are currently unavailable because the backend does not
            provide a teacher-scoped student listing endpoint.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
