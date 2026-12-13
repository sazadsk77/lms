import type { AcademicClassSummary } from '@/api/contracts/academics';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/DataDisplay';
import { Dialog } from '@/components/ui/Dialog';

export interface ClassDetailsDialogProps {
  academicClass: AcademicClassSummary | null;
  onClose: () => void;
  onViewSections?: (classId: number) => void;
}

export function ClassDetailsDialog({
  academicClass,
  onClose,
  onViewSections,
}: ClassDetailsDialogProps) {
  return (
    <Dialog
      open={Boolean(academicClass)}
      onClose={onClose}
      title={academicClass ? academicClass.className : 'Class Details'}
      description="Read-only class structure and associated sections."
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          {academicClass && onViewSections ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onViewSections(academicClass.id);
                onClose();
              }}
            >
              View Sections
            </Button>
          ) : null}
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      {academicClass ? (
        <div className="space-y-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Class ID</dt>
              <dd className="mt-0.5 font-medium text-foreground">{academicClass.id}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Medium</dt>
              <dd className="mt-0.5 font-medium capitalize text-foreground">
                {academicClass.medium ?? 'Not specified'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Section Count</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {academicClass.sectionCount !== null ? academicClass.sectionCount : 'Unavailable'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Student Strength</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {academicClass.studentStrength !== null
                  ? academicClass.studentStrength
                  : 'Unavailable'}
              </dd>
            </div>
          </dl>

          {academicClass.sections.length > 0 ? (
            <div>
              <div className="mb-2 text-xs font-medium text-muted-foreground">
                Associated Sections
              </div>
              <div className="flex flex-wrap gap-2">
                {academicClass.sections.map((sec) => (
                  <Badge key={sec.id} variant="outline">
                    {sec.name}
                    {sec.studentStrength !== null ? ` (${sec.studentStrength})` : ''}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
