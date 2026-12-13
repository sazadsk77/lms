import type { TeacherRecord } from '@/api/contracts/teachers';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

export interface TeacherDetailsDialogProps {
  teacher: TeacherRecord | null;
  onClose: () => void;
}

export function TeacherDetailsDialog({ teacher, onClose }: TeacherDetailsDialogProps) {
  return (
    <Dialog
      open={Boolean(teacher)}
      onClose={onClose}
      title={teacher ? teacher.name : 'Teacher Details'}
      description="Read-only teaching staff profile."
      footer={
        <Button type="button" variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      {teacher ? (
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Staff Code (SCT ID)</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {teacher.sctId ?? 'Not assigned'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Staff Number</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {teacher.sctNumber ?? 'Not assigned'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Subject</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {teacher.subjectName ?? 'Not specified'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Qualification</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {teacher.qualification ?? 'Not specified'}
            </dd>
          </div>
        </dl>
      ) : null}
    </Dialog>
  );
}
