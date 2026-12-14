import { LogOut, UserCircle } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { Button } from '@/components/ui/Button';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { ErrorState } from '@/components/ui/Feedback';
import { useStudentIdentity } from '@/features/student/hooks/useStudentLearningQueries';

export function StudentProfilePage() {
  const { logout } = useAuth();
  const identity = useStudentIdentity();

  if (!identity) {
    return (
      <ErrorState
        title="Profile Unavailable"
        message="Unable to load your student profile. Please sign in again."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Student Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Read-only account details from your authenticated LMS session.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
          onClick={logout}
        >
          Log Out
        </Button>
      </div>

      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UserCircle className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <div className="text-lg font-semibold text-foreground">{identity.name}</div>
              <Badge variant="secondary">Role: student</Badge>
            </div>
          </div>

          <dl className="grid gap-4 border-t border-border pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Admission ID</dt>
              <dd className="mt-1 font-medium text-foreground">
                {identity.admId ?? 'Not available'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Student ID</dt>
              <dd className="mt-1 font-medium text-foreground">{identity.studentId}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">School</dt>
              <dd className="mt-1 font-medium text-foreground">
                {identity.schoolName ??
                  (identity.schoolId ? `School #${identity.schoolId}` : 'Not available')}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Class & Section</dt>
              <dd className="mt-1 font-medium text-foreground">
                {identity.className || identity.sectionName
                  ? [identity.className, identity.sectionName].filter(Boolean).join(' — ')
                  : 'Not available'}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
