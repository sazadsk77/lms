import type { StudentRecord } from '@/api/contracts/students';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

export interface StudentDetailsDialogProps {
  student: StudentRecord | null;
  onClose: () => void;
}

export function StudentDetailsDialog({ student, onClose }: StudentDetailsDialogProps) {
  return (
    <Dialog
      open={Boolean(student)}
      onClose={onClose}
      title={student ? student.name : 'Student Details'}
      description="Read-only academic and parent summary."
      footer={
        <Button type="button" variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      {student ? (
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Admission ID</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {student.admId ?? 'Not assigned'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Admission Number</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {student.admNumber ?? 'Not assigned'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Class</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {student.className ?? 'Unassigned'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Section</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {student.sectionName ?? 'Unassigned'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Linked Parent</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {student.parentName ??
                (student.parentId !== null ? `Parent #${student.parentId}` : 'Not linked')}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Parent Contact</dt>
            <dd className="mt-0.5 font-medium text-foreground">
              {student.parentMobile ?? 'Not provided'}
            </dd>
          </div>
        </dl>
      ) : null}
    </Dialog>
  );
}
