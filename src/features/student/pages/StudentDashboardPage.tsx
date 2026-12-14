import { BookOpen, CalendarDays, GraduationCap, UserCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { Alert, ErrorState, Skeleton } from '@/components/ui/Feedback';
import {
  useStudentIdentity,
  useStudentLearningHomeQuery,
} from '@/features/student/hooks/useStudentLearningQueries';
import { useStudentTimetableQuery } from '@/features/timetable/hooks/useTimetableQueries';

export function StudentDashboardPage() {
  const identity = useStudentIdentity();
  const learningQuery = useStudentLearningHomeQuery(Boolean(identity));
  const timetableQuery = useStudentTimetableQuery({ enabled: Boolean(identity) });

  if (!identity) {
    return (
      <ErrorState
        title="Student Identity Unavailable"
        message="Your authenticated student identity is incomplete. Please sign in again to continue."
      />
    );
  }

  const assignedCount = learningQuery.data ? learningQuery.data.assignedClassFolders.length : null;
  const enrolledCount = learningQuery.data ? learningQuery.data.enrolledFolders.length : null;
  const timetableSlotsCount = timetableQuery.data ? timetableQuery.data.entries.length : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Welcome, {identity.name}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {identity.admId ? <Badge variant="secondary">Adm ID: {identity.admId}</Badge> : null}
            {identity.schoolName ? (
              <Badge variant="outline">{identity.schoolName}</Badge>
            ) : identity.schoolId ? (
              <Badge variant="outline">School #{identity.schoolId}</Badge>
            ) : null}
            {identity.className || identity.sectionName ? (
              <Badge variant="outline">
                {[identity.className, identity.sectionName].filter(Boolean).join(' — ')}
              </Badge>
            ) : null}
          </div>
        </div>
      </div>

      {/* Quick Portal Navigation */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardContent className="flex flex-col justify-between gap-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-foreground">My Learning</div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Assigned class folders and enrolled courses
                </p>
              </div>
              <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>

            {learningQuery.isLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : learningQuery.isError ? (
              <Alert variant="warning" title="Learning Summary Unavailable">
                {normalizeApiError(learningQuery.error).message}
              </Alert>
            ) : (
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span>
                  Class folders:{' '}
                  <strong className="text-foreground">
                    {assignedCount !== null ? assignedCount : 'Unavailable'}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Enrolled:{' '}
                  <strong className="text-foreground">
                    {enrolledCount !== null ? enrolledCount : 'Unavailable'}
                  </strong>
                </span>
              </div>
            )}

            <Link
              to="/student/learning"
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Open My Learning
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col justify-between gap-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-foreground">Academic Timetable</div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Weekly and daily class schedule
                </p>
              </div>
              <CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>

            {timetableQuery.isLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : timetableQuery.isError ? (
              <Alert variant="warning" title="Timetable Unavailable">
                {normalizeApiError(timetableQuery.error).message}
              </Alert>
            ) : (
              <div className="text-xs text-muted-foreground">
                Scheduled slots:{' '}
                <strong className="text-foreground">
                  {timetableSlotsCount !== null ? timetableSlotsCount : 'Unavailable'}
                </strong>
              </div>
            )}

            <Link
              to="/student/timetable"
              className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-muted"
            >
              View Timetable
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col justify-between gap-4 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-foreground">Student Profile</div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Authenticated academic identity & account details
                </p>
              </div>
              <UserCircle className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <GraduationCap className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span>Role: student (Read-only)</span>
            </div>

            <Link
              to="/student/profile"
              className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-foreground hover:bg-surface-muted"
            >
              View Profile
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
