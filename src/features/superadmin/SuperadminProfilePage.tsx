import { Building2, Globe, Phone, Shield, User } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { PageTitle } from '@/components/ui/Typography';
import { useSuperadminSchoolsQuery } from '@/features/superadmin/useSuperadminQueries';

export function SuperadminProfilePage() {
  const { user, schoolContext } = useAuth();
  const schoolsQuery = useSuperadminSchoolsQuery();
  const schools = schoolsQuery.data?.schools ?? [];

  const activeSchool =
    schoolContext.activeSchoolId !== null
      ? (schools.find((s) => s.id === schoolContext.activeSchoolId) ?? null)
      : null;

  const displayName = user?.name ?? user?.username ?? 'Superadmin';

  return (
    <div className="space-y-6">
      <div>
        <PageTitle>Account Profile</PageTitle>
        <p className="mt-1 text-sm text-muted-foreground">
          Your verified platform administrator identity and current workspace scope.
        </p>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>{displayName}</CardTitle>
              <p className="text-xs text-muted-foreground">Platform Administrator</p>
            </div>
          </div>
          <Badge variant={activeSchool ? 'primary' : 'success'}>
            {activeSchool ? activeSchool.schoolName : 'Platform-wide'}
          </Badge>
        </CardHeader>

        <CardContent className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg border border-border bg-surface-muted/40 p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <User className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Name</span>
            </div>
            <p className="mt-1 text-sm font-medium text-foreground">{displayName}</p>
          </div>

          <div className="rounded-lg border border-border bg-surface-muted/40 p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Phone className="h-3.5 w-3.5 text-[var(--sa-teal)]" aria-hidden="true" />
              <span>Registered Mobile / Username</span>
            </div>
            <p className="mt-1 text-sm font-medium text-foreground">
              {user?.username ?? 'Not provided'}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-surface-muted/40 p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              {activeSchool ? (
                <Building2 className="h-3.5 w-3.5 text-[var(--sa-teal)]" aria-hidden="true" />
              ) : (
                <Globe className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              )}
              <span>Selected School Context</span>
            </div>
            <p className="mt-1 text-sm font-medium text-foreground">
              {activeSchool ? activeSchool.schoolName : 'Platform-wide (All Schools)'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
