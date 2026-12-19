import { FolderTree, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { CatalogFolderItem } from '@/api/contracts/catalog';
import { useAuth } from '@/app/providers/AuthContext';
import type { FolderBreadcrumbSegment } from '@/components/learning/CatalogComponents';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/NavigationPrimitives';
import { Select } from '@/components/ui/SelectionControls';
import { PageTitle } from '@/components/ui/Typography';
import { evaluateCatalogCapabilities } from '@/features/catalog/capabilities';
import { DeleteRequestsPanel } from '@/features/catalog/components/DeleteRequestsPanel';
import { FolderExplorer } from '@/features/catalog/components/FolderExplorer';
import { useCatalogQueries } from '@/features/catalog/hooks/useCatalogQueries';
import { SchoolContextSelector } from '@/features/superadmin/components/SchoolContextSelector';
import { useSuperadminSchoolsQuery } from '@/features/superadmin/useSuperadminQueries';

export function MasterLibraryPage() {
  const { role, schoolContext } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSchoolId = schoolContext.activeSchoolId;

  const initialFolderParam = Number(searchParams.get('folder_id') ?? '0');
  const [activeFolderId, setActiveFolderId] = useState<number>(
    Number.isInteger(initialFolderParam) && initialFolderParam >= 0 ? initialFolderParam : 0,
  );
  const [breadcrumbs, setBreadcrumbs] = useState<FolderBreadcrumbSegment[]>([
    { id: 0, name: 'Root' },
  ]);
  const [selectedOwner, setSelectedOwner] = useState<string>('Superadmin');
  const [activeTab, setActiveTab] = useState<string>('explorer');

  const schoolsQuery = useSuperadminSchoolsQuery();
  const schools = useMemo(() => schoolsQuery.data?.schools ?? [], [schoolsQuery.data?.schools]);

  const { contentGroupsQuery, treeQuery, deleteRequestsQuery } = useCatalogQueries({
    schoolId: activeSchoolId,
    owner: selectedOwner || null,
    folderId: activeFolderId,
  });

  const groups = useMemo(
    () => contentGroupsQuery.data?.groups ?? [],
    [contentGroupsQuery.data?.groups],
  );

  const prevSchoolIdRef = useRef<number | null>(activeSchoolId);

  // Reset folder selection only when Superadmin school context actually changes
  useEffect(() => {
    if (prevSchoolIdRef.current === activeSchoolId) return;
    prevSchoolIdRef.current = activeSchoolId;
    setActiveFolderId(0);
    setBreadcrumbs([{ id: 0, name: 'Root' }]);
    setSearchParams({}, { replace: true });
    if (activeSchoolId !== null) {
      const matchedSchool = schools.find((s) => s.id === activeSchoolId);
      if (matchedSchool) {
        setSelectedOwner(matchedSchool.schoolName);
      }
    } else {
      setSelectedOwner('Superadmin');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSchoolId]);

  const capabilities = evaluateCatalogCapabilities({
    role,
    authenticatedSchoolId: null,
    activeSchoolContextId: activeSchoolId,
    activeOwner: selectedOwner || null,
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

  const ownerOptions = useMemo(() => {
    const set = new Set<string>(['Superadmin']);
    groups.forEach((g) => {
      if (g.owner) set.add(g.owner);
      else if (g.schoolId !== null) {
        const matched = schools.find((s) => s.id === g.schoolId);
        if (matched) set.add(matched.schoolName);
      } else if (g.name && !/^content group \d+$/i.test(g.name)) {
        set.add(g.name);
      }
    });
    return Array.from(set);
  }, [groups, schools]);

  const pendingDeleteCount = (deleteRequestsQuery.data ?? []).filter(
    (r) => r.status.toLowerCase() === 'pending',
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <PageTitle>Master Library</PageTitle>
        <p className="mt-1 text-sm text-muted-foreground">
          Organize shared curriculum folders, video lessons, MCQs, and deletion requests.
        </p>
      </div>

      <SchoolContextSelector schools={schools} isLoading={schoolsQuery.isLoading} />

      <Card>
        <CardContent className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-xs">
            <label
              htmlFor="superadmin-library-owner"
              className="mb-1 block text-xs font-medium text-muted-foreground"
            >
              Content Repository
            </label>
            <Select
              id="superadmin-library-owner"
              value={selectedOwner}
              onChange={(e) => {
                setSelectedOwner(e.target.value);
                handleNavigateBreadcrumb(0);
              }}
            >
              {ownerOptions.map((ownerOpt) => (
                <option key={ownerOpt} value={ownerOpt}>
                  {ownerOpt === 'Superadmin' ? 'Master Library (Shared)' : ownerOpt}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Selected Repository:</span>
            <Badge variant={selectedOwner === 'Superadmin' ? 'primary' : 'outline'}>
              {selectedOwner === 'Superadmin' ? 'Master Library' : selectedOwner}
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
            schoolId={activeSchoolId}
            owner={selectedOwner}
            capabilities={capabilities}
            hideFolderSubtitle
          />
        </TabsContent>

        <TabsContent value="requests">
          <DeleteRequestsPanel
            requests={deleteRequestsQuery.data ?? []}
            isLoading={deleteRequestsQuery.isLoading}
            error={deleteRequestsQuery.error}
            onRetry={() => void deleteRequestsQuery.refetch()}
            schoolId={activeSchoolId}
            canManage={capabilities.canManageDeleteRequests}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
