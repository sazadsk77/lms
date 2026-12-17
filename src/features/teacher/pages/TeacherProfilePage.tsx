import { LogOut, School, UserCircle } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { Button } from '@/components/ui/Button';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { ErrorState, Skeleton } from '@/components/ui/Feedback';
import {
  useTeacherIdentity,
  useTeacherProfileQuery,
} from '@/features/teacher/hooks/useTeacherQueries';

export function TeacherProfilePage() {
  const { logout } = useAuth();
  const identity = useTeacherIdentity();
  const profileQuery = useTeacherProfileQuery(Boolean(identity));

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
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Teacher Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your verified faculty and school details.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={logout}
          leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
        >
          Log Out
        </Button>
      </div>

      {profileQuery.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UserCircle className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <CardTitle>{identity.name}</CardTitle>
                {identity.schoolName ? (
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <School className="h-3.5 w-3.5" aria-hidden="true" />
                    {identity.schoolName}
                  </div>
                ) : null}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Full Name</dt>
                <dd className="mt-1 font-semibold text-foreground">{identity.name}</dd>
              </div>
              {identity.schoolName ? (
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">School</dt>
                  <dd className="mt-1 font-semibold text-foreground">{identity.schoolName}</dd>
                </div>
              ) : null}
              {identity.staffCode ? (
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Staff Code</dt>
                  <dd className="mt-1 font-semibold text-foreground">{identity.staffCode}</dd>
                </div>
              ) : null}
              {identity.staffNo ? (
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Staff Number</dt>
                  <dd className="mt-1 font-semibold text-foreground">{identity.staffNo}</dd>
                </div>
              ) : null}
              {identity.qualification ? (
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Qualification</dt>
                  <dd className="mt-1 font-semibold text-foreground">{identity.qualification}</dd>
                </div>
              ) : null}
              {identity.mobile ? (
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Contact Number</dt>
                  <dd className="mt-1 font-semibold text-foreground">{identity.mobile}</dd>
                </div>
              ) : null}
            </dl>

            {identity.assignedClasses.length > 0 ? (
              <div>
                <div className="text-xs font-medium text-muted-foreground">
                  Assigned Classes &amp; Sections
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {identity.assignedClasses.map((cls) => (
                    <Badge key={`${cls.classId}-${cls.sectionId ?? 'all'}`} variant="secondary">
                      {cls.className}
                      {cls.sectionName ? ` — ${cls.sectionName}` : ''}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
