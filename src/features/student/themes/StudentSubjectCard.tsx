import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { StudentLearningFolder } from '@/api/contracts/studentLearning';
import { Badge } from '@/components/ui/DataDisplay';
import { SubjectIconGlyph } from '@/features/student/themes/StudentIllustrations';
import { useStudentTheme } from '@/features/student/themes/studentThemeContext';
import { cn } from '@/utils/cn';

export interface StudentSubjectCardProps {
  folder: StudentLearningFolder;
  index: number;
}

export function StudentSubjectCard({ folder, index }: StudentSubjectCardProps) {
  const { theme } = useStudentTheme();
  const paletteClass = theme.subjectPalette[index % theme.subjectPalette.length]!;
  const showEnrolled =
    folder.sources.includes('enrolled') && !folder.sources.includes('assigned_class');

  return (
    <article
      className={cn(
        'group flex flex-col justify-between overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0',
        theme.cardSurfaceClass,
      )}
    >
      <div className={cn('h-1.5 w-full bg-gradient-to-r', paletteClass)} aria-hidden="true" />
      <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm',
              paletteClass,
            )}
          >
            <SubjectIconGlyph subjectName={folder.name} className="h-5 w-5" />
          </span>

          <div className="min-w-0 flex-1">
            <h3
              className={cn(
                'truncate font-semibold text-foreground',
                theme.id === 'little-explorers' ? 'text-base sm:text-lg' : 'text-base',
              )}
              title={folder.name}
            >
              {folder.name}
            </h3>
            {showEnrolled || folder.isShared ? (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {showEnrolled ? (
                  <Badge variant="secondary" className="text-[11px]">
                    Enrolled
                  </Badge>
                ) : null}
                {folder.isShared ? (
                  <Badge variant="outline" className="text-[11px]">
                    Shared
                  </Badge>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <Link
          to={`/student/learning/folders/${folder.id}`}
          state={{ folderName: folder.name }}
          className={cn(
            'inline-flex w-full items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
            theme.touchTargetClass,
            theme.primaryButtonClass,
          )}
        >
          <span>Open Folder</span>
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>
    </article>
  );
}
