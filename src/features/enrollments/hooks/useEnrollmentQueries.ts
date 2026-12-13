import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FolderAccessAssignPayload, StudentAccessPayload } from '@/api/contracts/access';
import { accessService } from '@/api/services/accessService';
import { enrollmentService } from '@/api/services/enrollmentService';
import { queryKeys } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';

export function useEnrollmentQueries(service = enrollmentService) {
  const { isAuthenticated, role, userId, schoolId } = useAuth();
  const enabled = isAuthenticated && role === 'admin' && schoolId !== null;
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  const studentsQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'enrollment-students'),
    queryFn: ({ signal }) => service.listStudents(schoolId, signal),
    enabled,
  });

  const enrollmentsQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'enrollments-list'),
    queryFn: ({ signal }) => service.listEnrollments(schoolId, signal),
    enabled,
  });

  const folderAccessQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'folder-access-list'),
    queryFn: ({ signal }) => service.getFolderAccess(schoolId, signal),
    enabled,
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

  return {
    grantStudentAccessMutation,
    assignFolderAccessMutation,
    invalidateEnrollmentQueries,
  };
}
