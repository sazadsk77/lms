import { useQuery } from '@tanstack/react-query';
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
