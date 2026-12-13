import { Folder } from 'lucide-react';
import { useState } from 'react';
import {
  MCQCard,
  TimetableCell,
  TimetableGrid,
} from '@/components/learning/AssessmentAndTimetable';
import {
  DraftStatusBadge,
  FolderBreadcrumb,
  FolderCard,
  PublishedStatusBadge,
  VideoCard,
} from '@/components/learning/CatalogComponents';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { Button } from '@/components/ui/Button';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { ConfirmationDialog } from '@/components/ui/Dialog';
import { Alert, EmptyState, Skeleton, Spinner, useToast } from '@/components/ui/Feedback';
import { FormField } from '@/components/ui/Form';
import { Input, PasswordInput } from '@/components/ui/Input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/NavigationPrimitives';
import { Checkbox, Switch } from '@/components/ui/SelectionControls';
import { PageTitle, SectionHeading } from '@/components/ui/Typography';
import { RoleSelectionDialog } from '@/features/auth/RoleSelectionDialog';

interface ShowcaseRow {
  id: number;
  name: string;
  status: 'Active' | 'Draft';
}

const FIXTURE_ROWS: readonly ShowcaseRow[] = [
  { id: 1, name: 'Fixture Item Alpha', status: 'Active' },
  { id: 2, name: 'Fixture Item Beta', status: 'Draft' },
];

const FIXTURE_COLUMNS: readonly DataTableColumn<ShowcaseRow>[] = [
  { key: 'id', header: 'ID', sortable: true, sortValue: (r) => r.id, render: (r) => r.id },
  { key: 'name', header: 'Name', sortable: true, sortValue: (r) => r.name, render: (r) => r.name },
  {
    key: 'status',
    header: 'Status',
    render: (r) => (
      <Badge variant={r.status === 'Active' ? 'success' : 'warning'}>{r.status}</Badge>
    ),
  },
];

/**
 * Development-only visual verification showcase (strictly gated by import.meta.env.DEV).
 * Uses isolated presentation fixtures only; never bundled into production builds.
 */
export default function DesignSystemShowcase() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [switchChecked, setSwitchChecked] = useState(true);
  const [selectedOption, setSelectedOption] = useState<'A' | 'B' | 'C' | 'D' | null>('A');
  const { addToast } = useToast();

  return (
    <div className="min-h-screen bg-background p-4 text-foreground sm:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <Badge variant="warning">DEV-ONLY DESIGN SHOWCASE</Badge>
            <PageTitle className="mt-2">LMS v3 Design System Verification</PageTitle>
          </div>
          <ThemeToggle />
        </header>

        <Tabs defaultValue="primitives">
          <TabsList>
            <TabsTrigger value="primitives">Primitives & Forms</TabsTrigger>
            <TabsTrigger value="table">DataTable & Feedback</TabsTrigger>
            <TabsTrigger value="learning">Learning Components</TabsTrigger>
          </TabsList>

          <TabsContent value="primitives">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Buttons & Badges</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <Button>Primary</Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                    Confirm Dialog
                  </Button>
                  <Button variant="outline" onClick={() => setRoleDialogOpen(true)}>
                    Role Dialog
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      addToast({
                        title: 'Showcase Toast',
                        description: 'Non-blocking notification',
                      })
                    }
                  >
                    Trigger Toast
                  </Button>
                  <div className="mt-2 flex w-full flex-wrap gap-2">
                    <DraftStatusBadge />
                    <PublishedStatusBadge />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Form Controls</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField label="Sample Input" htmlFor="showcase-input" required>
                    <Input id="showcase-input" placeholder="Enter value..." />
                  </FormField>
                  <FormField
                    label="Password Input"
                    htmlFor="showcase-pass"
                    error="Sample validation message"
                  >
                    <PasswordInput id="showcase-pass" hasError defaultValue="Sample123" />
                  </FormField>
                  <div className="flex items-center gap-4">
                    <Checkbox id="showcase-check" label="Remember preference" defaultChecked />
                    <Switch
                      id="showcase-switch"
                      checked={switchChecked}
                      onCheckedChange={setSwitchChecked}
                      label="Enabled"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="table">
            <div className="space-y-4">
              <SectionHeading>Typed DataTable & Feedback</SectionHeading>
              <DataTable
                columns={FIXTURE_COLUMNS}
                data={FIXTURE_ROWS}
                getRowId={(r) => r.id}
                searchable
                filterRow={(r, q) => r.name.toLowerCase().includes(q)}
              />
              <div className="grid gap-4 md:grid-cols-2">
                <Alert variant="info" title="Informational Alert">
                  Consistent semantic alert presentation.
                </Alert>
                <EmptyState
                  icon={<Folder className="h-6 w-6" aria-hidden="true" />}
                  title="Empty State Foundation"
                  description="Clear empty state with contextual guidance."
                />
              </div>
              <div className="flex items-center gap-4">
                <Spinner />
                <Skeleton className="h-6 w-48" />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="learning">
            <div className="space-y-6">
              <FolderBreadcrumb
                segments={[
                  { id: 0, name: 'Root' },
                  { id: 1, name: 'Mathematics' },
                ]}
                onNavigate={() => undefined}
              />
              <div className="grid gap-4 md:grid-cols-2">
                <FolderCard
                  name="Sample Subject Folder"
                  subtitle="Presentation fixture"
                  itemCount={4}
                />
                <VideoCard title="Sample Video Lesson" status="published" />
              </div>
              <MCQCard
                index={1}
                question="Sample presentation question?"
                options={[
                  { label: 'A', text: 'Option A' },
                  { label: 'B', text: 'Option B' },
                ]}
                selectedOption={selectedOption}
                onSelectOption={setSelectedOption}
              />
              <TimetableGrid
                days={['Mon', 'Tue', 'Wed']}
                periods={[1, 2]}
                renderCell={(day, p) => (
                  <TimetableCell subject={p === 1 && day === 'Mon' ? 'Mathematics' : ''} />
                )}
              />
            </div>
          </TabsContent>
        </Tabs>

        <ConfirmationDialog
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onConfirm={() => setConfirmOpen(false)}
          title="Confirm Action"
          description="Sample confirmation dialog verification."
          variant="destructive"
        />

        <RoleSelectionDialog
          open={roleDialogOpen}
          onClose={() => setRoleDialogOpen(false)}
          roles={[
            { role: 'admin', label: 'School Admin' },
            { role: 'student', label: 'Student' },
          ]}
          onSelectRole={() => setRoleDialogOpen(false)}
        />
      </div>
    </div>
  );
}
