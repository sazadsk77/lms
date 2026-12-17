import { Building2, GraduationCap, IdCard, LogOut, Palette } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { Button } from '@/components/ui/Button';
import { Avatar, Badge } from '@/components/ui/DataDisplay';
import { ErrorState } from '@/components/ui/Feedback';
import { useStudentIdentity } from '@/features/student/hooks/useStudentLearningQueries';
import { useStudentTheme } from '@/features/student/themes/studentThemeContext';
import { cn } from '@/utils/cn';

export function StudentProfilePage() {
  const { logout } = useAuth();
  const identity = useStudentIdentity();
  const { theme } = useStudentTheme();

  if (!identity) {
    return (
      <ErrorState
        title="Profile Unavailable"
        message="Unable to load your student profile. Please sign in again."
      />
    );
  }

  const classSectionLabel = [identity.className, identity.sectionName].filter(Boolean).join(' — ');

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className={cn('tracking-tight text-foreground', theme.headingScaleClass)}>
            My Profile
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Your student and school details.</p>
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

      <div className={cn('overflow-hidden', theme.cardSurfaceClass)}>
        <div className={cn('border-b p-6', theme.bannerGradientClass, theme.bannerBorderClass)}>
          <div className="flex flex-wrap items-center gap-4">
            <Avatar name={identity.name} size="lg" />
            <div className="min-w-0">
              <div
                className={cn(
                  'text-xl font-bold',
                  theme.id === 'academic-pro' ? 'text-white' : 'text-foreground',
                )}
              >
                {identity.name}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <Badge variant="outline" className={theme.badgeAccentClass}>
                  <Palette className="mr-1 h-3 w-3" aria-hidden="true" />
                  {theme.name}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        <dl className="grid gap-4 p-6 text-sm sm:grid-cols-3">
          <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <GraduationCap className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Class &amp; Section
            </dt>
            <dd className="mt-1.5 font-semibold text-foreground">
              {classSectionLabel || 'Not assigned'}
            </dd>
          </div>

          <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Building2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              School
            </dt>
            <dd className="mt-1.5 font-semibold text-foreground">
              {identity.schoolName ?? 'Not available'}
            </dd>
          </div>

          <div className="rounded-xl border border-border/70 bg-surface-muted/40 p-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <IdCard className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Admission ID
            </dt>
            <dd className="mt-1.5 font-semibold text-foreground">
              {identity.admId ?? 'Not available'}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
