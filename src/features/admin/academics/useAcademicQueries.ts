import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateClassPayload, CreateSectionPayload } from '@/api/contracts/academics';
import { academicService } from '@/api/services/academicService';
import { queryKeys } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';

export function useAcademicClassesQuery(service = academicService) {
  const { isAuthenticated, role, userId, schoolId } = useAuth();
  const enabled = isAuthenticated && role === 'admin' && schoolId !== null;
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  const classesQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'admin-academics-classes'),
    queryFn: ({ signal }) => service.getClasses(schoolId!, signal),
    enabled,
  });

  return { schoolId, scope, classesQuery };
}

export function useAcademicSectionsQuery(classId: number | null = null, service = academicService) {
  const { isAuthenticated, role, userId, schoolId } = useAuth();
  const enabled = isAuthenticated && role === 'admin' && schoolId !== null;
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  const sectionsQuery = useQuery({
    queryKey: queryKeys.scoped(scope, 'admin-academics-sections', { classId }),
    queryFn: ({ signal }) => service.getSections(schoolId!, classId, signal),
    enabled,
  });

  return { schoolId, scope, sectionsQuery };
}

export function useAcademicMutations(service = academicService) {
  const queryClient = useQueryClient();
  const { role, userId, schoolId } = useAuth();
  const scope = {
    role: role ?? 'admin',
    userId,
    schoolId,
  } as const;

  const invalidateAcademicAndDependentQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'admin-academics-classes').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'admin-academics-sections').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'admin-classes').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'admin-sections').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'admin-student-manage').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'admin-student-onboard-meta').slice(0, 5),
      }),
    ]);
  };

  const createClassMutation = useMutation({
    retry: false,
    mutationFn: (payload: CreateClassPayload) => service.createClass(payload),
    onSuccess: invalidateAcademicAndDependentQueries,
  });

  const createSectionMutation = useMutation({
    retry: false,
    mutationFn: (payload: CreateSectionPayload) => service.createSection(payload),
    onSuccess: invalidateAcademicAndDependentQueries,
  });

  const deleteSectionMutation = useMutation({
    retry: false,
    mutationFn: (sectionId: number) => service.deleteSection(sectionId),
    onSuccess: invalidateAcademicAndDependentQueries,
  });

  return {
    createClassMutation,
    createSectionMutation,
    deleteSectionMutation,
    invalidateAcademicAndDependentQueries,
  };
}
