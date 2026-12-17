import type { BackendRole } from '@/types/roles';

export interface CatalogCapabilities {
  canBrowse: boolean;
  canCreate: boolean;
  canRename: boolean;
  canMove: boolean;
  canDelete: boolean;
  canRequestDelete?: boolean;
  canManageDeleteRequests: boolean;
  canAddVideo: boolean;
  canEditVideo: boolean;
  canMoveVideo: boolean;
  canDeleteVideo: boolean;
  canViewMcqs: boolean;
  canManageMcqs: boolean;
  canBulkDeleteMcqs: boolean;
  isReadOnlyReason: string | null;
}

export interface EvaluateCatalogCapabilityInput {
  role: BackendRole | null;
  authenticatedSchoolId: number | null;
  activeSchoolContextId: number | null;
  activeOwner: string | null;
  activeFolderId?: number;
}

/**
 * Centralized ownership & role capability matrix for catalog folder and video actions.
 * Frontend capability checks improve UI safety but never replace backend authorization.
 */
export function evaluateCatalogCapabilities(
  input: EvaluateCatalogCapabilityInput,
): CatalogCapabilities {
  const {
    role,
    authenticatedSchoolId,
    activeSchoolContextId,
    activeOwner,
    activeFolderId = 0,
  } = input;
  const inFolder = activeFolderId > 0;

  if (role === 'Superadmin') {
    const isMasterLibrary = activeOwner === 'Superadmin';
    if (isMasterLibrary) {
      return {
        canBrowse: true,
        canCreate: true,
        canRename: true,
        canMove: true,
        canDelete: true,
        canManageDeleteRequests: true,
        canAddVideo: inFolder,
        canEditVideo: true,
        canMoveVideo: true,
        canDeleteVideo: true,
        canViewMcqs: true,
        canManageMcqs: true,
        canBulkDeleteMcqs: true,
        isReadOnlyReason: null,
      };
    }

    return {
      canBrowse: true,
      canCreate: false,
      canRename: false,
      canMove: false,
      canDelete: false,
      canManageDeleteRequests: activeSchoolContextId !== null,
      canAddVideo: false,
      canEditVideo: false,
      canMoveVideo: false,
      canDeleteVideo: false,
      canViewMcqs: true,
      canManageMcqs: false,
      canBulkDeleteMcqs: false,
      isReadOnlyReason:
        'Viewing school-owned content from Superadmin context. Folder and video mutations are restricted to Superadmin Master Library.',
    };
  }

  if (role === 'admin') {
    if (authenticatedSchoolId === null) {
      return {
        canBrowse: false,
        canCreate: false,
        canRename: false,
        canMove: false,
        canDelete: false,
        canManageDeleteRequests: false,
        canAddVideo: false,
        canEditVideo: false,
        canMoveVideo: false,
        canDeleteVideo: false,
        canViewMcqs: false,
        canManageMcqs: false,
        canBulkDeleteMcqs: false,
        isReadOnlyReason: 'Missing authenticated school identifier.',
      };
    }

    if (activeOwner === 'Superadmin') {
      return {
        canBrowse: true,
        canCreate: false,
        canRename: false,
        canMove: false,
        canDelete: false,
        canManageDeleteRequests: false,
        canAddVideo: false,
        canEditVideo: false,
        canMoveVideo: false,
        canDeleteVideo: false,
        canViewMcqs: false,
        canManageMcqs: false,
        canBulkDeleteMcqs: false,
        isReadOnlyReason: 'Shared Superadmin content is read-only for School Admins.',
      };
    }

    return {
      canBrowse: true,
      canCreate: true,
      canRename: true,
      canMove: true,
      canDelete: true,
      canManageDeleteRequests: true,
      canAddVideo: inFolder,
      canEditVideo: true,
      canMoveVideo: true,
      canDeleteVideo: true,
      canViewMcqs: true,
      canManageMcqs: true,
      canBulkDeleteMcqs: true,
      isReadOnlyReason: null,
    };
  }

  if (role === 'teacher') {
    if (authenticatedSchoolId === null) {
      return {
        canBrowse: false,
        canCreate: false,
        canRename: false,
        canMove: false,
        canDelete: false,
        canRequestDelete: false,
        canManageDeleteRequests: false,
        canAddVideo: false,
        canEditVideo: false,
        canMoveVideo: false,
        canDeleteVideo: false,
        canViewMcqs: false,
        canManageMcqs: false,
        canBulkDeleteMcqs: false,
        isReadOnlyReason: 'Missing authenticated school identifier.',
      };
    }

    if (activeOwner === 'Superadmin') {
      return {
        canBrowse: true,
        canCreate: false,
        canRename: false,
        canMove: false,
        canDelete: false,
        canRequestDelete: false,
        canManageDeleteRequests: false,
        canAddVideo: false,
        canEditVideo: false,
        canMoveVideo: false,
        canDeleteVideo: false,
        canViewMcqs: true,
        canManageMcqs: false,
        canBulkDeleteMcqs: false,
        isReadOnlyReason: 'Shared Superadmin content is read-only for teachers.',
      };
    }

    return {
      canBrowse: true,
      canCreate: true,
      canRename: true,
      canMove: true,
      canDelete: false,
      canRequestDelete: true,
      canManageDeleteRequests: false,
      canAddVideo: inFolder,
      canEditVideo: true,
      canMoveVideo: true,
      canDeleteVideo: false,
      canViewMcqs: true,
      canManageMcqs: true,
      canBulkDeleteMcqs: false,
      isReadOnlyReason: null,
    };
  }

  return {
    canBrowse: false,
    canCreate: false,
    canRename: false,
    canMove: false,
    canDelete: false,
    canManageDeleteRequests: false,
    canAddVideo: false,
    canEditVideo: false,
    canMoveVideo: false,
    canDeleteVideo: false,
    canViewMcqs: false,
    canManageMcqs: false,
    canBulkDeleteMcqs: false,
    isReadOnlyReason: 'Unauthorized role.',
  };
}
