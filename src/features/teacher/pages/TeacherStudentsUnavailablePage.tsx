import { Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/ui/Feedback';

export function TeacherStudentsUnavailablePage() {
  return (
    <EmptyState
      icon={<Lock className="h-8 w-8 text-muted-foreground" />}
      title="My Students Unavailable"
      description="The backend API does not currently provide a teacher-scoped student directory restricted to assigned classes and sections."
      action={
        <Link
          to="/teacher/dashboard"
          className="inline-flex items-center rounded-md border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground hover:bg-surface-muted"
        >
          Back to Dashboard
        </Link>
      }
    />
  );
}
