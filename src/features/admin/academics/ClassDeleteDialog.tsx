import type { AcademicClassSummary, AcademicSectionSummary } from '@/api/contracts/academics';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert } from '@/components/ui/Feedback';

export interface ClassDeleteDialogProps {
  academicClass: AcademicClassSummary | null;
  sections?: readonly AcademicSectionSummary[];
  onClose: () => void;
}

export function ClassDeleteDialog({
  academicClass,
  sections = [],
  onClose,
}: ClassDeleteDialogProps) {
  const effectiveSections = sections.length > 0 ? sections : (academicClass?.sections ?? []);
  const sectionCount =
    academicClass?.sectionCount !== null && academicClass?.sectionCount !== undefined
      ? Math.max(academicClass.sectionCount, effectiveSections.length)
      : effectiveSections.length;
  const studentStrength = academicClass?.studentStrength ?? 0;
  const assignedTeacherCount = effectiveSections.filter((s) => Boolean(s.teacherId)).length;

  const blockingReasons: string[] = [];
  if (studentStrength > 0) {
    blockingReasons.push(`${studentStrength} enrolled student(s)`);
  }
  if (sectionCount > 0) {
    blockingReasons.push(`${sectionCount} section(s)`);
  }
  if (assignedTeacherCount > 0) {
    blockingReasons.push(`${assignedTeacherCount} section teacher assignment(s)`);
  }

  const hasKnownDependencies = blockingReasons.length > 0;

  return (
    <Dialog
      open={Boolean(academicClass)}
      onClose={onClose}
      title="Delete Class"
      description="Classes with students, sections, teacher assignments, timetable entries, or linked learning content cannot be deleted."
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled
            title="Backend support pending: DELETE /onboard_class.php"
          >
            Confirm Delete Class
          </Button>
        </div>
      }
    >
      {academicClass ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-surface-muted p-3 text-sm">
            <div>
              <span className="text-muted-foreground">Class:</span>{' '}
              <span className="font-semibold text-foreground">{academicClass.className}</span>
            </div>
            <div className="mt-1">
              <span className="text-muted-foreground">Sections:</span>{' '}
              <span className="font-medium text-foreground">{sectionCount}</span>
            </div>
            <div className="mt-1">
              <span className="text-muted-foreground">Enrolled Students:</span>{' '}
              <span className="font-medium text-foreground">
                {academicClass.studentStrength !== null
                  ? academicClass.studentStrength
                  : 'Unavailable'}
              </span>
            </div>
            <div className="mt-1">
              <span className="text-muted-foreground">Teacher Assignments:</span>{' '}
              <span className="font-medium text-foreground">{assignedTeacherCount}</span>
            </div>
            <div className="mt-1">
              <span className="text-muted-foreground">
                Timetable Entries &amp; Learning Content:
              </span>{' '}
              <span className="font-medium text-foreground">Verified by backend on delete</span>
            </div>
          </div>

          {hasKnownDependencies ? (
            <Alert variant="warning" title="Class has dependent records">
              Deletion is blocked because this class currently has {blockingReasons.join(', ')}.
              Remove or reassign all dependent records first.
            </Alert>
          ) : null}

          <Alert variant="warning" title="Backend support pending">
            Class deletion is currently disabled because the backend API does not yet support{' '}
            <code>DELETE /onboard_class.php</code>.
          </Alert>
        </div>
      ) : null}
    </Dialog>
  );
}
