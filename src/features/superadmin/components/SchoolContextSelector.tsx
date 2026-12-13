import { Building2, Globe } from 'lucide-react';
import type { SchoolSummary } from '@/api/contracts/superadmin';
import { useAuth } from '@/app/providers/AuthContext';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { FormField } from '@/components/ui/Form';
import { Select } from '@/components/ui/SelectionControls';

interface SchoolContextSelectorProps {
  schools: readonly SchoolSummary[];
  isLoading?: boolean;
}

export function SchoolContextSelector({ schools, isLoading = false }: SchoolContextSelectorProps) {
  const { schoolContext, setSuperadminSchoolContext } = useAuth();

  const activeSchool =
    schoolContext.activeSchoolId !== null
      ? (schools.find((s) => s.id === schoolContext.activeSchoolId) ?? null)
      : null;

  const handleChange = (rawValue: string) => {
    if (!rawValue) {
      setSuperadminSchoolContext(null);
      return;
    }
    const parsedId = Number(rawValue);
    const matched = schools.find((s) => s.id === parsedId);
    if (!matched) {
      return;
    }
    setSuperadminSchoolContext(matched.id);
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {activeSchool ? (
              <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
            ) : (
              <Globe className="h-4 w-4 text-primary" aria-hidden="true" />
            )}
            <span className="text-sm font-semibold text-foreground">Active Scope Context</span>
            <Badge variant={activeSchool ? 'primary' : 'default'}>
              {activeSchool ? activeSchool.schoolName : 'Platform-wide'}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Filters Superadmin-supported read endpoints via documented{' '}
            <code className="rounded bg-surface-muted px-1">school_id</code> scoping. Superadmin
            role and Admin Only restrictions remain enforced by the backend.
          </p>
        </div>

        <div className="w-full sm:w-72">
          <FormField label="School Context" htmlFor="superadmin-school-context">
            <Select
              id="superadmin-school-context"
              disabled={isLoading}
              value={
                schoolContext.activeSchoolId !== null ? String(schoolContext.activeSchoolId) : ''
              }
              onChange={(e) => handleChange(e.target.value)}
              options={[
                { value: '', label: 'Platform-wide (All Schools)' },
                ...schools.map((school) => ({
                  value: String(school.id),
                  label: school.shortcode
                    ? `${school.schoolName} (${school.shortcode})`
                    : school.schoolName,
                })),
              ]}
            />
          </FormField>
        </div>
      </CardContent>
    </Card>
  );
}
