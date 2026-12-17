import type { StudentIdentity } from '@/api/contracts/studentLearning';
import { Badge } from '@/components/ui/DataDisplay';
import { StudentHeroIllustration } from '@/features/student/themes/StudentIllustrations';
import { useStudentTheme } from '@/features/student/themes/studentThemeContext';
import { cn } from '@/utils/cn';

export interface StudentWelcomeBannerProps {
  identity: StudentIdentity;
}

export function StudentWelcomeBanner({ identity }: StudentWelcomeBannerProps) {
  const { theme } = useStudentTheme();
  const classSectionLabel = [identity.className, identity.sectionName].filter(Boolean).join(' — ');

  return (
    <section
      aria-label="Student welcome banner"
      className={cn(
        'relative overflow-hidden border p-5 sm:p-6',
        theme.cardRadiusClass,
        theme.bannerGradientClass,
        theme.bannerBorderClass,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className={theme.badgeAccentClass}>
              {theme.name}
            </Badge>
            {classSectionLabel ? (
              <Badge
                variant="outline"
                className={
                  theme.id === 'academic-pro'
                    ? 'border-indigo-400/40 bg-white/10 text-white'
                    : undefined
                }
              >
                {classSectionLabel}
              </Badge>
            ) : null}
            {identity.schoolName ? (
              <Badge
                variant="outline"
                className={
                  theme.id === 'academic-pro'
                    ? 'border-indigo-400/40 bg-white/10 text-slate-100'
                    : undefined
                }
              >
                {identity.schoolName}
              </Badge>
            ) : null}
          </div>

          <h1 className={theme.bannerTitleClass}>Welcome, {identity.name}</h1>
          <p className={theme.bannerSubtitleClass}>{theme.tagline}</p>
        </div>

        <div className="flex justify-end sm:shrink-0">
          <StudentHeroIllustration themeId={theme.id} className="h-24 w-36 sm:h-28 sm:w-44" />
        </div>
      </div>
    </section>
  );
}
