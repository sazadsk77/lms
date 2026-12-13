import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  OnboardStudentPayload,
  PromoteStudentsPayload,
  ReassignStudentPayload,
} from '@/api/contracts/students';
import { studentService } from '@/api/services/studentService';
import { queryKeys } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';

export function useStudentManagementQueries(
  filters: { classId?: number | null; sectionId?: number | null } = {},
  service = studentService,
) {
  const { isAuthenticated, role, userId, schoolId } = useAuth();
  const enabled = isAuthenticated && role === 'admin' && schoolId !== null;
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  const manageQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'admin-student-manage', {
      classId: filters.classId ?? null,
      sectionId: filters.sectionId ?? null,
    }),
    queryFn: ({ signal }) =>
      service.getStudentManageData(
        {
          schoolId: schoolId!,
          classId: filters.classId ?? null,
          sectionId: filters.sectionId ?? null,
        },
        signal,
      ),
    enabled,
  });

  return {
    schoolId,
    scope,
    manageQuery,
  };
}

export function useStudentOnboardingMetadataQuery(
  classId: number | null,
  enabledDialog: boolean,
  service = studentService,
) {
  const { isAuthenticated, role, userId, schoolId } = useAuth();
  const enabled = isAuthenticated && role === 'admin' && schoolId !== null && enabledDialog;
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  return useQuery({
    queryKey: queryKeys.scoped(scope, 'admin-student-onboard-meta', {
      classId: classId ?? null,
    }),
    queryFn: ({ signal }) =>
      service.getOnboardingMetadata({ schoolId: schoolId!, classId }, signal),
    enabled,
  });
}

export function useStudentMutations(service = studentService) {
  const queryClient = useQueryClient();
  const { role, userId, schoolId } = useAuth();
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  const invalidateStudentAndDashboardQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'admin-student-manage').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'admin-student-onboard-meta').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'admin-students').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'admin-classes').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'admin-sections').slice(0, 5),
      }),
    ]);
  };

  const onboardMutation = useMutation({
    retry: false,
    mutationFn: (payload: OnboardStudentPayload) => service.onboardStudent(payload),
    onSuccess: invalidateStudentAndDashboardQueries,
  });

  const reassignMutation = useMutation({
    retry: false,
    mutationFn: (payload: ReassignStudentPayload) => service.reassignStudent(payload),
    onSuccess: invalidateStudentAndDashboardQueries,
  });

  const promoteMutation = useMutation({
    retry: false,
    mutationFn: (payload: PromoteStudentsPayload) => service.promoteStudents(payload),
    onSuccess: invalidateStudentAndDashboardQueries,
  });

  return {
    onboardMutation,
    reassignMutation,
    promoteMutation,
    invalidateStudentAndDashboardQueries,
  };
}
