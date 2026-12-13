import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ApproveDeleteFolderPayload,
  CreateFolderPayload,
  MoveFolderPayload,
  RejectDeleteFolderPayload,
  UpdateFolderPayload,
} from '@/api/contracts/catalog';
import { catalogService } from '@/api/services/catalogService';
import { queryKeys } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';

export interface CatalogScopeOptions {
  schoolId: number | null;
  owner: string | null;
  folderId: number;
}

export function useCatalogQueries(options: CatalogScopeOptions, service = catalogService) {
  const { isAuthenticated, role, userId } = useAuth();
  const scope = {
    role: role ?? 'anonymous',
    userId,
    schoolId: options.schoolId,
  } as const;
  const enabled =
    isAuthenticated && (role === 'Superadmin' || (role === 'admin' && options.schoolId !== null));

  const contentGroupsQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'catalog-content-groups', {
      schoolId: options.schoolId,
    }),
    queryFn: ({ signal }) => service.getContentGroups({ schoolId: options.schoolId }, signal),
    enabled,
  });

  const treeQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'catalog-tree', {
      owner: options.owner,
      folderId: options.folderId,
    }),
    queryFn: ({ signal }) =>
      service.getTree(
        {
          folderId: options.folderId,
          schoolId: options.schoolId,
          owner: options.owner,
        },
        signal,
      ),
    enabled,
  });

  const deleteRequestsQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'catalog-delete-requests'),
    queryFn: ({ signal }) => service.listDeleteRequests(options.schoolId, signal),
    enabled,
  });

  return {
    scope,
    contentGroupsQuery,
    treeQuery,
    deleteRequestsQuery,
  };
}

export function useCatalogMetadataQueries(
  schoolId: number | null,
  owner: string | null,
  enabledDialog: boolean,
  service = catalogService,
) {
  const { isAuthenticated, role, userId } = useAuth();
  const scope = {
    role: role ?? 'anonymous',
    userId,
    schoolId,
  } as const;
  const enabled =
    isAuthenticated &&
    enabledDialog &&
    (role === 'Superadmin' || (role === 'admin' && schoolId !== null));

  const createMetaQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'catalog-create-meta'),
    queryFn: ({ signal }) => service.getCreateFolderMeta(schoolId, signal),
    enabled,
  });

  const allFoldersQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'catalog-all-folders', { owner }),
    queryFn: ({ signal }) => service.listAllFolders({ schoolId, owner }, signal),
    enabled,
  });

  return { createMetaQuery, allFoldersQuery };
}

export function useCatalogMutations(schoolId: number | null, service = catalogService) {
  const queryClient = useQueryClient();
  const { role, userId } = useAuth();
  const scope = {
    role: role ?? 'anonymous',
    userId,
    schoolId,
  } as const;

  const invalidateCatalog = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'catalog-tree').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'catalog-all-folders').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'catalog-content-groups').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'catalog-delete-requests').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'admin-delete-requests').slice(0, 5),
      }),
    ]);
  };

  const createFolderMutation = useMutation({
    retry: false,
    mutationFn: (payload: CreateFolderPayload) => service.createFolder(payload),
    onSuccess: invalidateCatalog,
  });

  const updateFolderMutation = useMutation({
    retry: false,
    mutationFn: (payload: UpdateFolderPayload) => service.updateFolder(payload),
    onSuccess: invalidateCatalog,
  });

  const moveFolderMutation = useMutation({
    retry: false,
    mutationFn: (payload: MoveFolderPayload) => service.moveFolder(payload),
    onSuccess: invalidateCatalog,
  });

  const deleteFolderMutation = useMutation({
    retry: false,
    mutationFn: (folderId: number) => service.deleteFolder(folderId),
    onSuccess: invalidateCatalog,
  });

  const approveDeleteMutation = useMutation({
    retry: false,
    mutationFn: (payload: ApproveDeleteFolderPayload) => service.approveDeleteFolder(payload),
    onSuccess: invalidateCatalog,
  });

  const rejectDeleteMutation = useMutation({
    retry: false,
    mutationFn: (payload: RejectDeleteFolderPayload) => service.rejectDeleteFolder(payload),
    onSuccess: invalidateCatalog,
  });

  return {
    createFolderMutation,
    updateFolderMutation,
    moveFolderMutation,
    deleteFolderMutation,
    approveDeleteMutation,
    rejectDeleteMutation,
    invalidateCatalog,
  };
}
