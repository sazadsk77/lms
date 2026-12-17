import type { BackendRole } from '@/types/roles';

export interface TeacherCapabilities {
  canViewPortal: boolean;
  canViewTimetable: boolean;
  canEditTimetable: boolean;
  canViewStudents: boolean;
  canBrowseContent: boolean;
  canManageContent: boolean;
  canAddVideo: boolean;
  canEditVideo: boolean;
  canMoveVideo: boolean;
  canDeleteVideo: boolean;
  canRequestFolderDelete: boolean;
  canDeleteFolderDirect: boolean;
  canManageMcqs: boolean;
  canBulkDeleteMcqs: boolean;
  restrictionReason: string | null;
}

export interface EvaluateTeacherCapabilitiesInput {
  role: BackendRole | null;
  userId: number | null;
  schoolId: number | null;
  isSharedContent?: boolean;
  isAuthorizedFolder?: boolean;
}

/**
 * Centralized fail-closed capability evaluator for the Teacher Portal.
 * Frontend capability checks improve UI safety but never replace backend authorization.
 */
export function evaluateTeacherCapabilities(
  input: EvaluateTeacherCapabilitiesInput,
): TeacherCapabilities {
  const { role, userId, schoolId, isSharedContent = false, isAuthorizedFolder = false } = input;
  const hasTeacherIdentity = role === 'teacher' && userId !== null && schoolId !== null;

  if (!hasTeacherIdentity) {
    return {
      canViewPortal: false,
      canViewTimetable: false,
      canEditTimetable: false,
      canViewStudents: false,
      canBrowseContent: false,
      canManageContent: false,
      canAddVideo: false,
      canEditVideo: false,
      canMoveVideo: false,
      canDeleteVideo: false,
      canRequestFolderDelete: false,
      canDeleteFolderDirect: false,
      canManageMcqs: false,
      canBulkDeleteMcqs: false,
      restrictionReason: 'Missing verified teacher identity or school scope.',
    };
  }

  const canManageFolder = !isSharedContent && isAuthorizedFolder;

  return {
    canViewPortal: true,
    canViewTimetable: true,
    canEditTimetable: false,
    canViewStudents: false,
    canBrowseContent: true,
    canManageContent: canManageFolder,
    canAddVideo: canManageFolder,
    canEditVideo: canManageFolder,
    canMoveVideo: canManageFolder,
    canDeleteVideo: false,
    canRequestFolderDelete: canManageFolder,
    canDeleteFolderDirect: false,
    canManageMcqs: canManageFolder,
    canBulkDeleteMcqs: false,
    restrictionReason: isSharedContent
      ? 'Shared Superadmin content is read-only for teachers.'
      : isAuthorizedFolder
        ? null
        : 'Select an authorized class or subject folder to manage content.',
  };
}
