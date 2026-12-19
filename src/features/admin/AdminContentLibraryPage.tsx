import { FolderTree, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { CatalogFolderItem } from '@/api/contracts/catalog';
import type { FolderBreadcrumbSegment } from '@/components/learning/CatalogComponents';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { Alert } from '@/components/ui/Feedback';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/NavigationPrimitives';
import { Select } from '@/components/ui/SelectionControls';
import { PageTitle } from '@/components/ui/Typography';
import { useAuth } from '@/app/providers/AuthContext';
import { evaluateCatalogCapabilities } from '@/features/catalog/capabilities';
import { DeleteRequestsPanel } from '@/features/catalog/components/DeleteRequestsPanel';
import { FolderExplorer } from '@/features/catalog/components/FolderExplorer';
import { useCatalogQueries } from '@/features/catalog/hooks/useCatalogQueries';

export function AdminContentLibraryPage() {
  const navigate = useNavigate();
  const { role, schoolId, user } = useAuth();
  const schoolName =
    user?.raw && typeof user.raw.school_name === 'string' && user.raw.school_name.trim().length > 0
      ? user.raw.school_name.trim()
      : 'School Content';
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFolderParam = Number(searchParams.get('folder_id') ?? '0');
  const [activeFolderId, setActiveFolderId] = useState<number>(
    Number.isInteger(initialFolderParam) && initialFolderParam >= 0 ? initialFolderParam : 0,
  );
  const [breadcrumbs, setBreadcrumbs] = useState<FolderBreadcrumbSegment[]>([
    { id: 0, name: 'Root' },
  ]);
  const [selectedOwner, setSelectedOwner] = useState<string>('school');
  const [activeTab, setActiveTab] = useState<string>('explorer');

  const { contentGroupsQuery, treeQuery, deleteRequestsQuery } = useCatalogQueries({
    schoolId,
    owner: selectedOwner === 'Superadmin' ? 'Superadmin' : null,
    folderId: activeFolderId,
  });

  const groups = useMemo(
    () => contentGroupsQuery.data?.groups ?? [],
    [contentGroupsQuery.data?.groups],
  );

  const hasSharedSuperadmin = groups.some((g) => g.owner === 'Superadmin');

  const capabilities = evaluateCatalogCapabilities({
    role,
    authenticatedSchoolId: schoolId,
    activeSchoolContextId: schoolId,
    activeOwner: selectedOwner === 'Superadmin' ? 'Superadmin' : null,
    activeFolderId,
  });

  const handleOpenFolder = (folder: CatalogFolderItem) => {
    setActiveFolderId(folder.id);
    setBreadcrumbs((prev) => {
      const existingIdx = prev.findIndex((s) => s.id === folder.id);
      if (existingIdx >= 0) return prev.slice(0, existingIdx + 1);
      return [...prev, { id: folder.id, name: folder.name }];
    });
    setSearchParams({ folder_id: String(folder.id) }, { replace: true });
  };

  const handleNavigateBreadcrumb = (folderId: number) => {
    setActiveFolderId(folderId);
    setBreadcrumbs((prev) => {
      if (folderId === 0) return [{ id: 0, name: 'Root' }];
      const idx = prev.findIndex((s) => s.id === folderId);
      return idx >= 0 ? prev.slice(0, idx + 1) : [{ id: 0, name: 'Root' }];
    });
    if (folderId === 0) {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ folder_id: String(folderId) }, { replace: true });
    }
  };

  if (schoolId === null) {
    return (
      <div className="space-y-6">
        <div>
          <PageTitle>Content Library</PageTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your school&apos;s folders and review deletion requests.
          </p>
        </div>
        <Alert variant="destructive" title="School context missing">
          Your administrator account does not have an assigned school identifier. Content library
          operations are disabled for safety.
        </Alert>
      </div>
    );
  }

  const pendingDeleteCount = (deleteRequestsQuery.data ?? []).filter(
    (r) => r.status.toLowerCase() === 'pending',
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <PageTitle>Content Library</PageTitle>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse and organize school-owned folders, view shared Master Library content, and manage
          teacher folder deletion requests.
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-xs">
            <label
              htmlFor="admin-content-source"
              className="mb-1 block text-xs font-medium text-muted-foreground"
            >
              Content Source
            </label>
            <Select
              id="admin-content-source"
              value={selectedOwner}
              onChange={(e) => {
                setSelectedOwner(e.target.value);
                handleNavigateBreadcrumb(0);
              }}
            >
              <option value="school">School Content (Editable)</option>
              {hasSharedSuperadmin ? (
                <option value="Superadmin">Superadmin Shared Content (Read-only)</option>
              ) : null}
            </Select>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Mode:</span>
            <Badge variant={selectedOwner === 'Superadmin' ? 'outline' : 'primary'}>
              {selectedOwner === 'Superadmin' ? 'Shared (Read-only)' : schoolName}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="explorer" value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="explorer">
            <span className="inline-flex items-center gap-1.5">
              <FolderTree className="h-4 w-4" aria-hidden="true" />
              Folders &amp; Content
            </span>
          </TabsTrigger>
          <TabsTrigger value="requests">
            <span className="inline-flex items-center gap-1.5">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Deletion Requests{pendingDeleteCount > 0 ? ` (${pendingDeleteCount})` : ''}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="explorer">
          <FolderExplorer
            tree={treeQuery.data}
            isLoading={treeQuery.isLoading}
            error={treeQuery.error}
            onRetry={() => void treeQuery.refetch()}
            activeFolderId={activeFolderId}
            breadcrumbHistory={breadcrumbs}
            onOpenFolder={handleOpenFolder}
            onNavigateBreadcrumb={handleNavigateBreadcrumb}
            schoolId={schoolId}
            owner={selectedOwner === 'Superadmin' ? 'Superadmin' : null}
            capabilities={capabilities}
            onManageFolderAccess={(folder) => navigate(`/admin/enrollments?folder_id=${folder.id}`)}
            hideFolderSubtitle
          />
        </TabsContent>

        <TabsContent value="requests">
          <DeleteRequestsPanel
            requests={deleteRequestsQuery.data ?? []}
            isLoading={deleteRequestsQuery.isLoading}
            error={deleteRequestsQuery.error}
            onRetry={() => void deleteRequestsQuery.refetch()}
            schoolId={schoolId}
            canManage={capabilities.canManageDeleteRequests}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
