import { ChevronRight, FolderOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CatalogFolderItem } from '@/api/contracts/catalog';
import { useStudentTheme } from '@/features/student/themes/studentThemeContext';
import { cn } from '@/utils/cn';

export interface StudentChapterCardProps {
  folder: CatalogFolderItem;
  index: number;
}

export function StudentChapterCard({ folder, index }: StudentChapterCardProps) {
  const { theme } = useStudentTheme();
  const paletteClass = theme.subjectPalette[index % theme.subjectPalette.length]!;

  return (
    <Link
      to={`/student/learning/folders/${folder.id}`}
      state={{ folderName: folder.name }}
      className={cn(
        'group flex items-center justify-between gap-3 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        theme.cardSurfaceClass,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white',
            paletteClass,
          )}
        >
          <FolderOpen className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="truncate font-semibold text-foreground">{folder.name}</div>
        </div>
      </div>

      <ChevronRight
        className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
        aria-hidden="true"
      />
    </Link>
  );
}
