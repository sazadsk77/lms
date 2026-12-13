import type { BackendRole } from '@/types/roles';

export interface CatalogCapabilities {
  canBrowse: boolean;
  canCreate: boolean;
  canRename: boolean;
  canMove: boolean;
  canDelete: boolean;
  canManageDeleteRequests: boolean;
  isReadOnlyReason: string | null;
}

export interface EvaluateCatalogCapabilityInput {
  role: BackendRole | null;
  authenticatedSchoolId: number | null;
  activeSchoolContextId: number | null;
  activeOwner: string | null;
}

/**
 * Centralized ownership & role capability matrix for catalog folder actions.
 * Frontend capability checks improve UI safety but never replace backend authorization.
 */
export function evaluateCatalogCapabilities(
  input: EvaluateCatalogCapabilityInput,
): CatalogCapabilities {
  const { role, authenticatedSchoolId, activeSchoolContextId, activeOwner } = input;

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
      isReadOnlyReason:
        'Viewing school-owned content from Superadmin context. Folder mutations are restricted to Superadmin Master Library.',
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
    isReadOnlyReason: 'Unauthorized role.',
  };
}
