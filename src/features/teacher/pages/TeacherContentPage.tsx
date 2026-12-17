import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { CatalogFolderItem } from '@/api/contracts/catalog';
import type { FolderBreadcrumbSegment } from '@/components/learning/CatalogComponents';
import { Button } from '@/components/ui/Button';
import { Alert, ErrorState } from '@/components/ui/Feedback';
import { evaluateCatalogCapabilities } from '@/features/catalog/capabilities';
import { FolderExplorer } from '@/features/catalog/components/FolderExplorer';
import {
  filterTeacherAuthorizedFolders,
  useTeacherCatalogTreeQuery,
  useTeacherIdentity,
  useTeacherProfileQuery,
} from '@/features/teacher/hooks/useTeacherQueries';

type ContentSourceMode = 'school' | 'shared';

export function TeacherContentPage() {
  const [searchParams] = useSearchParams();
  const identity = useTeacherIdentity();
  useTeacherProfileQuery(Boolean(identity));
  const [sourceMode, setSourceMode] = useState<ContentSourceMode>('school');
  const [activeFolderId, setActiveFolderId] = useState<number>(0);
  const [breadcrumbs, setBreadcrumbs] = useState<FolderBreadcrumbSegment[]>([
    { id: 0, name: 'My Content' },
  ]);

  const activeOwner = sourceMode === 'shared' ? 'Superadmin' : null;
  const treeQuery = useTeacherCatalogTreeQuery(activeFolderId, activeOwner, Boolean(identity));
  const rootTreeQuery = useTeacherCatalogTreeQuery(0, null, Boolean(identity));

  if (!identity) {
    return (
      <ErrorState
        title="Teacher Identity Unavailable"
        message="Please sign in again with a valid Teacher account."
      />
    );
  }

  const authorizedRootFolders = filterTeacherAuthorizedFolders(
    rootTreeQuery.data?.folders ?? [],
    identity,
  );
  const isInsideAuthorizedFolder =
    activeFolderId > 0 && breadcrumbs.some((b) => authorizedRootFolders.some((f) => f.id === b.id));

  const scopedTree =
    treeQuery.data && sourceMode === 'school' && activeFolderId === 0
      ? { ...treeQuery.data, folders: authorizedRootFolders }
      : treeQuery.data;

  const capabilities = evaluateCatalogCapabilities({
    role: 'teacher',
    authenticatedSchoolId: identity.schoolId,
    activeSchoolContextId: identity.schoolId,
    activeOwner:
      sourceMode === 'shared'
        ? 'Superadmin'
        : activeFolderId > 0 && !isInsideAuthorizedFolder
          ? 'Superadmin'
          : null,
    activeFolderId,
  });

  const handleSourceChange = (mode: ContentSourceMode) => {
    setSourceMode(mode);
    setActiveFolderId(0);
    setBreadcrumbs([{ id: 0, name: mode === 'shared' ? 'Shared Library' : 'My Content' }]);
  };

  const handleOpenFolder = (folder: CatalogFolderItem) => {
    setActiveFolderId(folder.id);
    setBreadcrumbs((prev) => {
      if (prev.some((s) => s.id === folder.id)) return prev;
      return [...prev, { id: folder.id, name: folder.name }];
    });
  };

  const handleNavigateBreadcrumb = (folderId: number) => {
    setActiveFolderId(folderId);
    setBreadcrumbs((prev) => {
      const idx = prev.findIndex((s) => s.id === folderId);
      return idx >= 0 ? prev.slice(0, idx + 1) : [{ id: 0, name: 'My Content' }];
    });
  };

  const wantsAddVideo = searchParams.get('action') === 'add-video';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">My Content</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse authorized class folders, add video lectures, and author topic MCQs.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-border bg-surface-muted p-0.5">
          <Button
            type="button"
            size="sm"
            variant={sourceMode === 'school' ? 'primary' : 'ghost'}
            onClick={() => handleSourceChange('school')}
          >
            School Content
          </Button>
          <Button
            type="button"
            size="sm"
            variant={sourceMode === 'shared' ? 'primary' : 'ghost'}
            onClick={() => handleSourceChange('shared')}
          >
            Shared Library
          </Button>
        </div>
      </div>

      {wantsAddVideo && activeFolderId === 0 ? (
        <Alert variant="info" title="Select a Destination Folder">
          Open an authorized class or chapter folder below, then click Add Video.
        </Alert>
      ) : null}

      <FolderExplorer
        tree={scopedTree}
        isLoading={treeQuery.isLoading}
        error={treeQuery.error}
        onRetry={() => void treeQuery.refetch()}
        activeFolderId={activeFolderId}
        breadcrumbHistory={breadcrumbs}
        onOpenFolder={handleOpenFolder}
        onNavigateBreadcrumb={handleNavigateBreadcrumb}
        schoolId={identity.schoolId}
        owner={activeOwner}
        capabilities={capabilities}
        hideFolderSubtitle
      />
    </div>
  );
}
