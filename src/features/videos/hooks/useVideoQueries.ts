import { useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  AddVideoPayload,
  DeleteVideoParams,
  MoveVideoPayload,
  UpdateVideoPayload,
} from '@/api/contracts/videos';
import { videoService } from '@/api/services/videoService';
import { queryKeys } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';

export function useVideoMutations(schoolId: number | null, service = videoService) {
  const queryClient = useQueryClient();
  const { role, userId } = useAuth();
  const scope = {
    role: role ?? 'anonymous',
    userId,
    schoolId,
  } as const;

  const invalidateCatalogAndVideos = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'catalog-tree').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'catalog-all-folders').slice(0, 5),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.scoped(scope, 'catalog-content-groups').slice(0, 5),
      }),
    ]);
  };

  const addVideoMutation = useMutation({
    retry: false,
    mutationFn: (payload: AddVideoPayload) => service.addVideo(payload),
    onSuccess: invalidateCatalogAndVideos,
  });

  const updateVideoMutation = useMutation({
    retry: false,
    mutationFn: (payload: UpdateVideoPayload) => service.updateVideo(payload),
    onSuccess: invalidateCatalogAndVideos,
  });

  const moveVideoMutation = useMutation({
    retry: false,
    mutationFn: (payload: MoveVideoPayload) => service.moveVideo(payload),
    onSuccess: invalidateCatalogAndVideos,
  });

  const deleteVideoMutation = useMutation({
    retry: false,
    mutationFn: (params: DeleteVideoParams) => service.deleteVideo(params),
    onSuccess: invalidateCatalogAndVideos,
  });

  return {
    addVideoMutation,
    updateVideoMutation,
    moveVideoMutation,
    deleteVideoMutation,
    invalidateCatalogAndVideos,
  };
}
