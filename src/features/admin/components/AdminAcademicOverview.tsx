import { ArrowRight, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AdminClassPreview, AdminSectionPreview } from '@/api/contracts/admin';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';

interface AdminAcademicOverviewProps {
  classes: readonly AdminClassPreview[];
  classesLoading: boolean;
  classesError: string | null;
  onRetryClasses: () => void;
  sections: readonly AdminSectionPreview[];
  sectionsLoading: boolean;
  sectionsError: string | null;
  onRetrySections: () => void;
}

export function AdminAcademicOverview({
  classes,
  classesLoading,
  classesError,
  onRetryClasses,
  sections,
  sectionsLoading,
  sectionsError,
  onRetrySections,
}: AdminAcademicOverviewProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Classes Overview</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Active classes and section counts.
            </p>
          </div>
          <Link
            to="/admin/classes"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <span>Manage</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          {classesLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : classesError ? (
            <ErrorState
              title="Unable to load classes"
              message={classesError}
              onRetry={onRetryClasses}
            />
          ) : classes.length === 0 ? (
            <EmptyState
              icon={<Layers className="h-5 w-5" aria-hidden="true" />}
              title="No classes found"
              description="No classes have been configured for this school."
            />
          ) : (
            <ul className="divide-y divide-border">
              {classes.slice(0, 8).map((cls) => (
                <li key={cls.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="font-medium text-foreground">{cls.className}</span>
                  <div className="flex items-center gap-2">
                    {cls.medium ? (
                      <Badge variant="outline" className="capitalize">
                        {cls.medium}
                      </Badge>
                    ) : null}
                    {cls.sectionCount !== null ? (
                      <span className="text-xs text-muted-foreground">
                        {cls.sectionCount} {cls.sectionCount === 1 ? 'section' : 'sections'}
                      </span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Sections Overview</CardTitle>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Sections and enrolled student strength.
            </p>
          </div>
          <Link
            to="/admin/classes"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <span>View Classes</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          {sectionsLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : sectionsError ? (
            <ErrorState
              title="Unable to load sections"
              message={sectionsError}
              onRetry={onRetrySections}
            />
          ) : sections.length === 0 ? (
            <EmptyState
              icon={<Layers className="h-5 w-5" aria-hidden="true" />}
              title="No sections found"
              description="No sections were returned for this school."
            />
          ) : (
            <ul className="divide-y divide-border">
              {sections.slice(0, 8).map((sec) => (
                <li key={sec.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="min-w-0">
                    <span className="font-medium text-foreground">{sec.name}</span>
                    {sec.className ? (
                      <span className="ml-2 text-xs text-muted-foreground">({sec.className})</span>
                    ) : null}
                  </div>
                  {sec.studentStrength !== null ? (
                    <Badge variant="default">{sec.studentStrength} students</Badge>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
