import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateMcqPayload,
  DeleteVideoMcqsPayload,
  UpdateMcqPayload,
} from '@/api/contracts/mcqs';
import { mcqService } from '@/api/services/mcqService';
import { queryKeys } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';

export function useMcqBankQuery(
  videoId: number | null,
  schoolId: number | null,
  enabledDialog: boolean,
  service = mcqService,
) {
  const { isAuthenticated, role, userId } = useAuth();
  const scope = {
    role: role ?? 'anonymous',
    userId,
    schoolId,
  } as const;
  const enabled =
    isAuthenticated &&
    enabledDialog &&
    videoId !== null &&
    (role === 'Superadmin' || ((role === 'admin' || role === 'teacher') && schoolId !== null));

  return useQuery({
    queryKey: queryKeys.scoped(scope, 'mcq-bank', { videoId }),
    queryFn: ({ signal }) => service.getMcqBank(videoId!, schoolId, signal),
    enabled,
  });
}

export function useMcqMutations(
  videoId: number | null,
  schoolId: number | null,
  service = mcqService,
) {
  const queryClient = useQueryClient();
  const { role, userId } = useAuth();
  const scope = {
    role: role ?? 'anonymous',
    userId,
    schoolId,
  } as const;

  const invalidateMcqsAndCatalog = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'mcq-bank', { videoId }).slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'catalog-tree').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'catalog-content-groups').slice(0, 5),
      }),
    ]);
  };

  const createMcqMutation = useMutation({
    retry: false,
    mutationFn: (payload: CreateMcqPayload) => service.createMcq(payload),
    onSuccess: invalidateMcqsAndCatalog,
  });

  const updateMcqMutation = useMutation({
    retry: false,
    mutationFn: (payload: UpdateMcqPayload) => service.updateMcq(payload),
    onSuccess: invalidateMcqsAndCatalog,
  });

  const deleteSingleMcqMutation = useMutation({
    retry: false,
    mutationFn: (mcqId: number) => service.deleteSingleMcq(mcqId, schoolId),
    onSuccess: invalidateMcqsAndCatalog,
  });

  const deleteVideoMcqsMutation = useMutation({
    retry: false,
    mutationFn: (payload: DeleteVideoMcqsPayload) => service.deleteVideoMcqs(payload),
    onSuccess: invalidateMcqsAndCatalog,
  });

  return {
    createMcqMutation,
    updateMcqMutation,
    deleteSingleMcqMutation,
    deleteVideoMcqsMutation,
    invalidateMcqsAndCatalog,
  };
}
