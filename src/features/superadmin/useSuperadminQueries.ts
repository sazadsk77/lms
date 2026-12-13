import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  OnboardSchoolRequest,
  ResetSchoolAdminPasswordRequest,
  ToggleSharedContentRequest,
  UpdateSchoolRequest,
} from '@/api/contracts/superadmin';
import { superadminService } from '@/api/services/superadminService';
import { queryKeys } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';

export function useSuperadminSchoolsQuery(service = superadminService) {
  const { userId, isAuthenticated, role } = useAuth();
  return useQuery({
    queryKey: queryKeys.scoped(
      { role: role ?? 'Superadmin', userId, schoolId: null },
      'superadmin-schools',
    ),
    queryFn: ({ signal }) => service.getSchools(null, signal),
    enabled: isAuthenticated && role === 'Superadmin',
  });
}

export function useSuperadminSchoolDetailQuery(
  schoolId: number | null,
  service = superadminService,
) {
  const { userId, isAuthenticated, role } = useAuth();
  return useQuery({
    queryKey: queryKeys.scoped(
      { role: role ?? 'Superadmin', userId, schoolId },
      'superadmin-school-detail',
    ),
    queryFn: ({ signal }) => {
      if (schoolId === null) {
        return Promise.resolve(null);
      }
      return service.getSchoolById(schoolId, signal);
    },
    enabled: isAuthenticated && role === 'Superadmin' && schoolId !== null,
  });
}

export function useSuperadminContentGroupsQuery(
  schoolId: number | null,
  service = superadminService,
) {
  const { userId, isAuthenticated, role } = useAuth();
  return useQuery({
    queryKey: queryKeys.scoped(
      { role: role ?? 'Superadmin', userId, schoolId },
      'superadmin-content-groups',
      schoolId !== null ? { school_id: schoolId } : undefined,
    ),
    queryFn: ({ signal }) => service.getContentGroups({ schoolId }, signal),
    enabled: isAuthenticated && role === 'Superadmin',
  });
}

function useInvalidateSchoolQueries() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({
      predicate: (query) => {
        const key = query.queryKey;
        return (
          Array.isArray(key) &&
          (key.includes('superadmin-schools') ||
            key.includes('superadmin-school-detail') ||
            key.includes('superadmin-content-groups'))
        );
      },
    });
  };
}

export function useOnboardSchoolMutation(service = superadminService) {
  const invalidate = useInvalidateSchoolQueries();
  return useMutation({
    mutationFn: (payload: OnboardSchoolRequest) => service.onboardSchool(payload),
    retry: false,
    onSuccess: () => {
      invalidate();
    },
  });
}

export function useUpdateSchoolMutation(service = superadminService) {
  const invalidate = useInvalidateSchoolQueries();
  return useMutation({
    mutationFn: (payload: UpdateSchoolRequest) => service.updateSchool(payload),
    retry: false,
    onSuccess: () => {
      invalidate();
    },
  });
}

export function useResetSchoolAdminPasswordMutation(service = superadminService) {
  return useMutation({
    mutationFn: (payload: ResetSchoolAdminPasswordRequest) =>
      service.resetSchoolAdminPassword(payload),
    retry: false,
  });
}

export function useUpdateSharedContentMutation(service = superadminService) {
  const invalidate = useInvalidateSchoolQueries();
  return useMutation({
    mutationFn: (payload: ToggleSharedContentRequest) => service.updateSharedContent(payload),
    retry: false,
    onSuccess: () => {
      invalidate();
    },
  });
}
