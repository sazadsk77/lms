import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';
import {
  parseStudentLearningResponse,
  type StudentLearningHomeResult,
} from '@/api/contracts/studentLearning';

export function createStudentLearningService(client: AxiosInstance = apiClient) {
  async function getStudentLearningHome(
    stuId: number,
    owner?: string | null,
    signal?: AbortSignal,
  ): Promise<StudentLearningHomeResult> {
    const params: Record<string, string | number> = { stu_id: stuId };
    if (owner) params.owner = owner;

    const response = await client.get<unknown>(API_ENDPOINTS.catalog.studentLogin, {
      params,
      ...(signal ? { signal } : {}),
    });
    return parseStudentLearningResponse(response.data);
  }

  return {
    getStudentLearningHome,
  };
}

export const studentLearningService = createStudentLearningService();
