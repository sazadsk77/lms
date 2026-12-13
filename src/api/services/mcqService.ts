import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';
import {
  parseMcqMutationStatusResponse,
  parseMcqsResponse,
  type CreateMcqPayload,
  type DeleteVideoMcqsPayload,
  type McqBankResult,
  type McqMutationStatusResult,
  type UpdateMcqPayload,
} from '@/api/contracts/mcqs';

export interface RandomQuizParams {
  videoId: number;
  limit?: number;
  excludeIds?: readonly number[];
  schoolId?: number | null;
}

export function createMcqService(client: AxiosInstance = apiClient) {
  async function getMcqBank(
    videoId: number,
    schoolId?: number | null,
    signal?: AbortSignal,
  ): Promise<McqBankResult> {
    const params: Record<string, number> = { video_id: videoId };
    if (schoolId !== null && schoolId !== undefined) params.school_id = schoolId;
    const response = await client.get<unknown>(API_ENDPOINTS.mcqs.base, {
      params,
      ...(signal ? { signal } : {}),
    });
    return parseMcqsResponse(response.data, videoId);
  }

  async function getRandomQuiz(
    options: RandomQuizParams,
    signal?: AbortSignal,
  ): Promise<McqBankResult> {
    const params: Record<string, string | number> = {
      video_id: options.videoId,
      mode: 'quiz',
      limit: options.limit ?? 5,
    };
    if (options.excludeIds && options.excludeIds.length > 0) {
      params.exclude_ids = Array.from(new Set(options.excludeIds)).join(',');
    }
    if (options.schoolId !== null && options.schoolId !== undefined) {
      params.school_id = options.schoolId;
    }
    const response = await client.get<unknown>(API_ENDPOINTS.mcqs.base, {
      params,
      ...(signal ? { signal } : {}),
    });
    return parseMcqsResponse(response.data, options.videoId);
  }

  async function createMcq(payload: CreateMcqPayload): Promise<unknown> {
    const response = await client.post<unknown>(API_ENDPOINTS.mcqs.base, payload);
    return response.data;
  }

  async function updateMcq(payload: UpdateMcqPayload): Promise<unknown> {
    const response = await client.put<unknown>(API_ENDPOINTS.mcqs.base, payload);
    return response.data;
  }

  async function deleteSingleMcq(
    mcqId: number,
    schoolId?: number | null,
  ): Promise<McqMutationStatusResult> {
    const params: Record<string, number> = { mcq_id: mcqId };
    if (schoolId !== null && schoolId !== undefined) params.school_id = schoolId;
    const response = await client.delete<unknown>(API_ENDPOINTS.mcqs.base, { params });
    return parseMcqMutationStatusResponse(response.data);
  }

  async function deleteVideoMcqs(
    payload: DeleteVideoMcqsPayload,
  ): Promise<McqMutationStatusResult> {
    const response = await client.post<unknown>(API_ENDPOINTS.mcqs.deleteVideoMcqs, payload);
    return parseMcqMutationStatusResponse(response.data);
  }

  return {
    getMcqBank,
    getRandomQuiz,
    createMcq,
    updateMcq,
    deleteSingleMcq,
    deleteVideoMcqs,
  };
}

export const mcqService = createMcqService();
