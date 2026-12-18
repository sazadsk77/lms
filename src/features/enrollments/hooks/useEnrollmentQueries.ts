import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FolderAccessAssignPayload, StudentAccessPayload } from '@/api/contracts/access';
import type { MoveFolderPayload } from '@/api/contracts/catalog';
import { academicService } from '@/api/services/academicService';
import { accessService } from '@/api/services/accessService';
import { catalogService } from '@/api/services/catalogService';
import { enrollmentService } from '@/api/services/enrollmentService';
import { queryKeys } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';

export type EnrollmentPortalTab = 'class-content' | 'enrollments' | 'folder-access' | 'students';

export interface UseEnrollmentQueriesOptions {
  activeTab?: EnrollmentPortalTab;
  assignOpen?: boolean;
}

export function useEnrollmentQueries(
  service = enrollmentService,
  options: UseEnrollmentQueriesOptions = {},
) {
  const { isAuthenticated, role, userId, schoolId } = useAuth();
  const baseEnabled = isAuthenticated && role === 'admin' && schoolId !== null;
  const activeTab = options.activeTab;
  const assignOpen = options.assignOpen ?? false;
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  const studentsQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'enrollment-students'),
    queryFn: ({ signal }) => service.listStudents(schoolId, signal),
    enabled:
      baseEnabled &&
      (activeTab === undefined ||
        activeTab === 'enrollments' ||
        activeTab === 'students' ||
        assignOpen),
  });

  const enrollmentsQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'enrollments-list'),
    queryFn: ({ signal }) => service.listEnrollments(schoolId, signal),
    enabled:
      baseEnabled &&
      (activeTab === undefined ||
        activeTab === 'enrollments' ||
        activeTab === 'folder-access' ||
        assignOpen),
  });

  const folderAccessQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'folder-access-list'),
    queryFn: ({ signal }) => service.getFolderAccess(schoolId, signal),
    enabled: baseEnabled && (activeTab === undefined || activeTab === 'folder-access'),
  });

  return {
    schoolId,
    scope,
    studentsQuery,
    enrollmentsQuery,
    folderAccessQuery,
  };
}

export function useAccessMutations(service = accessService) {
  const queryClient = useQueryClient();
  const { role, userId, schoolId } = useAuth();
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  const invalidateEnrollmentQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'enrollments-list').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'folder-access-list').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'enrollment-students').slice(0, 5),
      }),
    ]);
  };

  const grantStudentAccessMutation = useMutation({
    retry: false,
    mutationFn: (payload: StudentAccessPayload) => service.grantStudentAccess(payload),
    onSuccess: invalidateEnrollmentQueries,
  });

  const assignFolderAccessMutation = useMutation({
    retry: false,
    mutationFn: (payload: FolderAccessAssignPayload) => service.assignFolderAccess(payload),
    onSuccess: invalidateEnrollmentQueries,
  });

  const moveFolderMutation = useMutation({
    retry: false,
    mutationFn: (payload: MoveFolderPayload) => catalogService.moveFolder(payload),
    onSuccess: async () => {
      await Promise.all([
        invalidateEnrollmentQueries(),
        queryClient.invalidateQueries({
          queryKey: queryKeys.scoped(scope, 'class-content-tree').slice(0, 5),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.scoped(scope, 'class-content-all-folders').slice(0, 5),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.scoped(scope, 'catalog-tree').slice(0, 5),
        }),
      ]);
    },
  });

  return {
    grantStudentAccessMutation,
    assignFolderAccessMutation,
    moveFolderMutation,
    invalidateEnrollmentQueries,
  };
}

export function useClassContentQueries(selectedClassFolderId: number | null, active = true) {
  const { isAuthenticated, role, userId, schoolId } = useAuth();
  const enabled = active && isAuthenticated && role === 'admin' && schoolId !== null;
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  const classesQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'class-content-classes'),
    queryFn: ({ signal }) => academicService.getClasses(schoolId!, signal),
    enabled,
  });

  const sectionsQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'class-content-sections'),
    queryFn: ({ signal }) => academicService.getSections(schoolId!, null, signal),
    enabled,
  });

  const catalogClassesQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'class-content-catalog-classes'),
    queryFn: ({ signal }) => catalogService.listClasses(schoolId, signal),
    enabled,
  });

  const rootTreeQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'class-content-tree', { folderId: 0 }),
    queryFn: ({ signal }) => catalogService.getTree({ folderId: 0, schoolId }, signal),
    enabled,
  });

  const classTreeQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'class-content-tree', {
      folderId: selectedClassFolderId ?? 'none',
    }),
    queryFn: ({ signal }) =>
      catalogService.getTree({ folderId: selectedClassFolderId!, schoolId }, signal),
    enabled: enabled && selectedClassFolderId !== null && selectedClassFolderId > 0,
  });

  const allFoldersQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'class-content-all-folders'),
    queryFn: ({ signal }) => catalogService.listAllFolders({ schoolId }, signal),
    enabled,
  });

  return {
    schoolId,
    classesQuery,
    sectionsQuery,
    catalogClassesQuery,
    rootTreeQuery,
    classTreeQuery,
    allFoldersQuery,
  };
}
