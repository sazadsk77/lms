import { BookOpen, CalendarDays, GraduationCap, UserCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { Alert, ErrorState, Skeleton } from '@/components/ui/Feedback';
import {
  useStudentIdentity,
  useStudentLearningHomeQuery,
} from '@/features/student/hooks/useStudentLearningQueries';
import { StudentSubjectCard } from '@/features/student/themes/StudentSubjectCard';
import { useStudentTheme } from '@/features/student/themes/studentThemeContext';
import { StudentWelcomeBanner } from '@/features/student/themes/StudentWelcomeBanner';
import { useStudentTimetableQuery } from '@/features/timetable/hooks/useTimetableQueries';
import { cn } from '@/utils/cn';

export function StudentDashboardPage() {
  const identity = useStudentIdentity();
  const { theme } = useStudentTheme();
  const learningQuery = useStudentLearningHomeQuery(Boolean(identity));
  const timetableQuery = useStudentTimetableQuery({ enabled: Boolean(identity) });

  if (!identity) {
    return (
      <ErrorState
        title="Student Identity Unavailable"
        message="Your student session is incomplete. Please sign in again to continue."
      />
    );
  }

  const assignedCount = learningQuery.data ? learningQuery.data.assignedClassFolders.length : null;
  const enrolledCount = learningQuery.data ? learningQuery.data.enrolledFolders.length : null;
  const timetableSlotsCount = timetableQuery.data ? timetableQuery.data.entries.length : null;
  const previewFolders = learningQuery.data ? learningQuery.data.allFolders.slice(0, 6) : [];
  const classSectionLabel = [identity.className, identity.sectionName].filter(Boolean).join(' — ');

  return (
    <div className="space-y-6">
      <StudentWelcomeBanner identity={identity} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className={cn('flex flex-col justify-between gap-4 p-5', theme.cardSurfaceClass)}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-foreground">My Learning</div>
              <p className="mt-1 text-xs text-muted-foreground">Subjects and enrolled folders</p>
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
                Subjects:{' '}
                <strong className="text-foreground">
                  {assignedCount !== null ? assignedCount : '—'}
                </strong>
              </span>
              <span>•</span>
              <span>
                Enrolled:{' '}
                <strong className="text-foreground">
                  {enrolledCount !== null ? enrolledCount : '—'}
                </strong>
              </span>
            </div>
          )}

          <Link
            to="/student/learning"
            className={cn(
              'inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              theme.touchTargetClass,
              theme.primaryButtonClass,
            )}
          >
            Open My Learning
          </Link>
        </div>

        <div className={cn('flex flex-col justify-between gap-4 p-5', theme.cardSurfaceClass)}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-foreground">My Timetable</div>
              <p className="mt-1 text-xs text-muted-foreground">Weekly and daily schedule</p>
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
              {timetableQuery.data?.config.isConfigured ? (
                <span>
                  Scheduled classes:{' '}
                  <strong className="text-foreground">{timetableSlotsCount ?? 0}</strong>
                </span>
              ) : (
                <span>No timetable configured yet.</span>
              )}
            </div>
          )}

          <Link
            to="/student/timetable"
            className={cn(
              'inline-flex items-center justify-center border border-border bg-surface text-foreground font-medium hover:bg-surface-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              theme.cardRadiusClass,
              theme.touchTargetClass,
            )}
          >
            View Timetable
          </Link>
        </div>

        <div className={cn('flex flex-col justify-between gap-4 p-5', theme.cardSurfaceClass)}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-foreground">My Profile</div>
              <p className="mt-1 text-xs text-muted-foreground">Class and school details</p>
            </div>
            <UserCircle className="h-5 w-5 text-primary" aria-hidden="true" />
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <GraduationCap className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="truncate font-medium text-foreground">
              {classSectionLabel || identity.schoolName || identity.name}
            </span>
          </div>

          <Link
            to="/student/profile"
            className={cn(
              'inline-flex items-center justify-center border border-border bg-surface text-foreground font-medium hover:bg-surface-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              theme.cardRadiusClass,
              theme.touchTargetClass,
            )}
          >
            View Profile
          </Link>
        </div>
      </div>

      {previewFolders.length > 0 ? (
        <section aria-label="My subjects" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-foreground">My Subjects</h2>
            <Link
              to="/student/learning"
              className="text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {previewFolders.map((folder, index) => (
              <StudentSubjectCard key={folder.id} folder={folder} index={index} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
