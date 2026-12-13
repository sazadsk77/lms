import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/api/services/adminService';
import { queryKeys } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';

export function useAdminDashboardQueries(service = adminService) {
  const { isAuthenticated, role, userId, schoolId } = useAuth();
  const enabled = isAuthenticated && role === 'admin' && schoolId !== null;
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  const studentsQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'admin-students'),
    queryFn: ({ signal }) => service.getStudents(schoolId!, signal),
    enabled,
  });

  const teachersQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'admin-teachers'),
    queryFn: ({ signal }) => service.getTeachers(schoolId!, signal),
    enabled,
  });

  const classesQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'admin-classes'),
    queryFn: ({ signal }) => service.getClasses(schoolId!, signal),
    enabled,
  });

  const sectionsQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'admin-sections'),
    queryFn: ({ signal }) => service.getSections(schoolId!, signal),
    enabled,
  });

  const contentGroupsQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'admin-content-groups'),
    queryFn: ({ signal }) => service.getContentGroups(schoolId!, signal),
    enabled,
  });

  const deleteRequestsQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'admin-delete-requests'),
    queryFn: ({ signal }) => service.getDeleteRequests(schoolId!, signal),
    enabled,
  });

  return {
    schoolId,
    studentsQuery,
    teachersQuery,
    classesQuery,
    sectionsQuery,
    contentGroupsQuery,
    deleteRequestsQuery,
  };
}
