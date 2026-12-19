import { ArrowRight, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AdminTeacherPreview as AdminTeacherRow } from '@/api/contracts/admin';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';

interface AdminTeacherPreviewProps {
  teachers: readonly AdminTeacherRow[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
}

export function AdminTeacherPreview({
  teachers,
  isLoading,
  errorMessage,
  onRetry,
}: AdminTeacherPreviewProps) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <div>
          <CardTitle>Teaching Staff</CardTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Registered faculty members in your school.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline">{isLoading ? 'Loading...' : `${teachers.length} listed`}</Badge>
          <Link
            to="/admin/teachers"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <span>Manage</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : errorMessage ? (
          <ErrorState
            title="Unable to load teaching staff"
            message={errorMessage}
            onRetry={onRetry}
          />
        ) : teachers.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" aria-hidden="true" />}
            title="No teachers registered"
            description="No teaching staff records were returned for this school."
          />
        ) : (
          <ul className="divide-y divide-border">
            {teachers.slice(0, 6).map((teacher) => (
              <li
                key={teacher.id}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-foreground">{teacher.name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {teacher.qualification ?? 'Qualification not listed'}
                  </div>
                </div>
                {teacher.sctId ? (
                  <code className="shrink-0 rounded bg-surface-muted px-1.5 py-0.5 text-xs">
                    {teacher.sctId}
                  </code>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
