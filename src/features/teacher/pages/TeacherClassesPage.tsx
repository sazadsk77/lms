import { ArrowRight, CalendarDays, Layers, Video } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import {
  useTeacherIdentity,
  useTeacherTimetableQuery,
} from '@/features/teacher/hooks/useTeacherQueries';

interface ClassSummary {
  classId: number;
  className: string;
  sections: string[];
  periodCount: number;
}

export function TeacherClassesPage() {
  const identity = useTeacherIdentity();
  const timetableQuery = useTeacherTimetableQuery(Boolean(identity));

  const classes = useMemo<ClassSummary[]>(() => {
    const byClass = new Map<number, ClassSummary>();

    for (const cls of identity?.assignedClasses ?? []) {
      const existing = byClass.get(cls.classId) ?? {
        classId: cls.classId,
        className: cls.className,
        sections: [],
        periodCount: 0,
      };
      if (cls.sectionName && !existing.sections.includes(cls.sectionName)) {
        existing.sections.push(cls.sectionName);
      }
      byClass.set(cls.classId, existing);
    }

    const classNameById = new Map<number, string>();
    for (const c of timetableQuery.data?.classes ?? []) classNameById.set(c.id, c.className);

    const sectionNameById = new Map<number, string>();
    for (const s of timetableQuery.data?.sections ?? []) sectionNameById.set(s.id, s.name);

    for (const entry of timetableQuery.data?.entries ?? []) {
      if (!entry.classId) continue;
      const cName = classNameById.get(entry.classId);
      if (!cName) continue;
      const existing = byClass.get(entry.classId) ?? {
        classId: entry.classId,
        className: cName,
        sections: [],
        periodCount: 0,
      };
      const secName = entry.sectionId ? sectionNameById.get(entry.sectionId) : undefined;
      if (secName && !existing.sections.includes(secName)) {
        existing.sections.push(secName);
      }
      existing.periodCount += 1;
      byClass.set(entry.classId, existing);
    }

    return Array.from(byClass.values()).sort((a, b) => a.className.localeCompare(b.className));
  }, [
    identity?.assignedClasses,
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">My Classes</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Classes and sections assigned to you by your school.
        </p>
      </div>

      {timetableQuery.isLoading && classes.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : timetableQuery.isError && classes.length === 0 ? (
        <ErrorState
          title="Unable to Load Assigned Classes"
          message={normalizeApiError(timetableQuery.error).message}
          onRetry={() => void timetableQuery.refetch()}
        />
      ) : classes.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-8 w-8 text-muted-foreground" />}
          title="No Assigned Classes"
          description="No classes or teaching periods are assigned to your account yet."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => (
            <Card key={cls.classId} className="flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="text-lg">{cls.className}</CardTitle>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {cls.sections.length > 0 ? (
                    cls.sections.map((sec) => (
                      <Badge key={sec} variant="secondary">
                        Section {sec}
                      </Badge>
                    ))
                  ) : (
                    <Badge variant="outline">Class Assigned</Badge>
                  )}
                  {cls.periodCount > 0 ? (
                    <Badge variant="outline">{cls.periodCount} periods/week</Badge>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Link
                  to={`/teacher/classes/${cls.classId}`}
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Open Class
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/teacher/timetable"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted"
                >
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  Timetable
                </Link>
                <Link
                  to="/teacher/content"
                  className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted"
                >
                  <Video className="h-3.5 w-3.5" aria-hidden="true" />
                  Content
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
