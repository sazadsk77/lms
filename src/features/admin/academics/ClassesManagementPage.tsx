import {
  ChevronRight,
  FolderKanban,
  Layers,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { DropdownMenu, DropdownMenuItem } from '@/components/ui/DropdownMenu';
import { Alert, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/SelectionControls';
import { PageTitle } from '@/components/ui/Typography';
import { ClassCreationDialog } from '@/features/admin/academics/ClassCreationDialog';
import { useAcademicClassesQuery } from '@/features/admin/academics/useAcademicQueries';

export function ClassesManagementPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mediumFilter, setMediumFilter] = useState<string>('');
  const [createOpen, setCreateOpen] = useState(false);

  const { schoolId, classesQuery } = useAcademicClassesQuery();
  const classes = useMemo(() => classesQuery.data?.classes ?? [], [classesQuery.data?.classes]);

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return classes.filter((c) => {
      if (mediumFilter && (c.medium ?? '').toLowerCase() !== mediumFilter) {
        return false;
      }
      if (q && !c.className.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [classes, mediumFilter, searchQuery]);

  if (schoolId === null) {
    return (
      <div className="space-y-6">
        <PageTitle>Classes</PageTitle>
        <Alert variant="destructive" title="School context missing">
          Your administrator account does not have an assigned school identifier. Academic
          management operations are disabled for safety.
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageTitle>Classes</PageTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void classesQuery.refetch()}
            disabled={classesQuery.isFetching}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setCreateOpen(true)}
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Add Class
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="classes-search"
              className="mb-1 block text-xs font-medium text-muted-foreground"
            >
              Search Classes
            </label>
            <Input
              id="classes-search"
              type="search"
              placeholder="Search by class name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-52">
            <label
              htmlFor="classes-filter-medium"
              className="mb-1 block text-xs font-medium text-muted-foreground"
            >
              Medium
            </label>
            <Select
              id="classes-filter-medium"
              value={mediumFilter}
              onChange={(e) => setMediumFilter(e.target.value)}
            >
              <option value="">All mediums</option>
              <option value="english">English</option>
              <option value="telugu">Telugu</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {classesQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : classesQuery.isError ? (
        <ErrorState
          message={normalizeApiError(classesQuery.error).message}
          onRetry={() => void classesQuery.refetch()}
        />
      ) : filteredClasses.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-8 w-8 text-muted-foreground" aria-hidden="true" />}
          title="No classes found"
          description={
            searchQuery.trim() || mediumFilter
              ? 'No classes match the active search or medium filter.'
              : 'Create a class to start structuring sections and student enrollments.'
          }
          action={
            searchQuery.trim() || mediumFilter ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setMediumFilter('');
                }}
              >
                Clear Filters
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => setCreateOpen(true)}
                leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Add Class
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredClasses.map((cls) => (
            <article
              key={cls.id}
              className="group relative flex w-full flex-col justify-between gap-4 rounded-xl border border-border bg-surface p-5 text-left shadow-xs transition-all hover:border-border-interactive hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/admin/classes/${cls.id}`)}
                  aria-label={`Open ${cls.className}`}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Layers className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-foreground">
                      {cls.className}
                    </h2>
                    {cls.medium ? (
                      <Badge variant="outline" className="mt-1 capitalize">
                        {cls.medium}
                      </Badge>
                    ) : null}
                  </div>
                </button>

                <DropdownMenu
                  trigger={
                    <IconButton
                      aria-label={`Actions for ${cls.className}`}
                      icon={<MoreVertical className="h-4 w-4" aria-hidden="true" />}
                      size="sm"
                    />
                  }
                >
                  <DropdownMenuItem onClick={() => navigate(`/admin/classes/${cls.id}`)}>
                    <FolderKanban className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <span>View Sections</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled>
                    <Pencil className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <span className="flex-1">Edit Class</span>
                    <span className="text-[11px] text-muted-foreground">Backend pending</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem destructive disabled>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span className="flex-1">Delete Class</span>
                    <span className="text-[11px] text-muted-foreground">Backend pending</span>
                  </DropdownMenuItem>
                </DropdownMenu>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/admin/classes/${cls.id}`)}
                className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-4 border-t border-border pt-3 text-left text-xs text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="inline-flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <FolderKanban className="h-3.5 w-3.5 text-primary/80" aria-hidden="true" />
                    {cls.sectionCount !== null
                      ? `${cls.sectionCount} ${cls.sectionCount === 1 ? 'section' : 'sections'}`
                      : 'Sections unavailable'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-primary/80" aria-hidden="true" />
                    {cls.studentStrength !== null
                      ? `${cls.studentStrength} ${cls.studentStrength === 1 ? 'student' : 'students'}`
                      : 'Strength unavailable'}
                  </span>
                </span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                  aria-hidden="true"
                />
              </button>
            </article>
          ))}
        </div>
      )}

      <ClassCreationDialog
        open={createOpen}
        schoolId={schoolId}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  );
}
