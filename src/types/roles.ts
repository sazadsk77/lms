export const BACKEND_ROLES = ['Superadmin', 'admin', 'teacher', 'parent', 'student'] as const;

export type BackendRole = (typeof BACKEND_ROLES)[number];

export const SUPPORTED_PORTAL_ROLES = ['Superadmin', 'admin', 'teacher', 'student'] as const;

export type SupportedPortalRole = (typeof SUPPORTED_PORTAL_ROLES)[number];

export type UnsupportedPortalRole = Exclude<BackendRole, SupportedPortalRole>;

export interface SchoolContextState {
  activeSchoolId: number | null;
  isImpersonating: boolean;
}

export interface AuthSessionSnapshot {
  isAuthenticated: boolean;
  role: BackendRole | null;
  userId: number | null;
  schoolId: number | null;
}
