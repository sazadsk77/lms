import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { OnboardTeacherPayload } from '@/api/contracts/teachers';
import { teacherService } from '@/api/services/teacherService';
import { queryKeys } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';

export function useTeacherManagementQueries(service = teacherService) {
  const { isAuthenticated, role, userId, schoolId } = useAuth();
  const enabled = isAuthenticated && role === 'admin' && schoolId !== null;
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  const teachersQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'admin-teacher-manage'),
    queryFn: ({ signal }) => service.getTeacherOnboardingData(schoolId!, signal),
    enabled,
  });

  return {
    schoolId,
    scope,
    teachersQuery,
  };
}

export function useTeacherMutations(service = teacherService) {
  const queryClient = useQueryClient();
  const { role, userId, schoolId } = useAuth();
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  const onboardTeacherMutation = useMutation({
    retry: false,
    mutationFn: (payload: OnboardTeacherPayload) => service.onboardTeacher(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.scoped(scope, 'admin-teacher-manage').slice(0, 5),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.scoped(scope, 'admin-teachers').slice(0, 5),
        }),
      ]);
    },
  });

  return {
    onboardTeacherMutation,
  };
}
