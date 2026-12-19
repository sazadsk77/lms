import { Building2, Globe, RotateCcw } from 'lucide-react';
import type { SchoolSummary } from '@/api/contracts/superadmin';
import { useAuth } from '@/app/providers/AuthContext';
import { Button } from '@/components/ui/Button';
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
      <CardContent className="flex flex-col gap-4 pt-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {activeSchool ? (
              <Building2 className="h-4 w-4 text-[var(--sa-teal)]" aria-hidden="true" />
            ) : (
              <Globe className="h-4 w-4 text-primary" aria-hidden="true" />
            )}
            <span className="text-sm font-semibold text-foreground">Workspace Scope</span>
            <Badge variant={activeSchool ? 'primary' : 'default'}>
              {activeSchool ? activeSchool.schoolName : 'Platform-wide'}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {activeSchool
              ? `Viewing content and directory metrics scoped to ${activeSchool.schoolName}.`
              : 'Viewing platform-wide schools and shared content across your LMS.'}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end">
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
          {activeSchool ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSuperadminSchoolContext(null)}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Reset
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
