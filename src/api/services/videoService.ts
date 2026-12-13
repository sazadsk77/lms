import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';
import type {
  AddVideoPayload,
  DeleteVideoParams,
  MoveVideoPayload,
  UpdateVideoPayload,
} from '@/api/contracts/videos';

export function createVideoService(client: AxiosInstance = apiClient) {
  async function addVideo(payload: AddVideoPayload): Promise<unknown> {
    const response = await client.post<unknown>(API_ENDPOINTS.videosAndAccess.addVideo, payload);
    return response.data;
  }

  async function updateVideo(payload: UpdateVideoPayload): Promise<unknown> {
    const { folder_id, ...body } = payload;
    const response = await client.put<unknown>(API_ENDPOINTS.videosAndAccess.updateVideo, body, {
      ...(folder_id !== undefined ? { params: { folder_id } } : {}),
    });
    return response.data;
  }

  async function moveVideo(payload: MoveVideoPayload): Promise<unknown> {
    const response = await client.put<unknown>(API_ENDPOINTS.videosAndAccess.moveVideo, payload, {
      params: { target_folder_id: payload.target_folder_id },
    });
    return response.data;
  }

  async function deleteVideo(params: DeleteVideoParams): Promise<unknown> {
    const query: Record<string, number> = { vid: params.vid };
    if (params.folder_id !== undefined) query.folder_id = params.folder_id;
    const response = await client.delete<unknown>(API_ENDPOINTS.videosAndAccess.deleteVideo, {
      params: query,
    });
    return response.data;
  }

  return {
    addVideo,
    updateVideo,
    moveVideo,
    deleteVideo,
  };
}

export const videoService = createVideoService();
