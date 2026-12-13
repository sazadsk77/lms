import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';
import {
  parseTeacherOnboardingResponse,
  type OnboardTeacherPayload,
  type TeacherOnboardingData,
} from '@/api/contracts/teachers';

export function createTeacherService(client: AxiosInstance = apiClient) {
  async function getTeacherOnboardingData(
    schoolId: number,
    signal?: AbortSignal,
  ): Promise<TeacherOnboardingData> {
    const response = await client.get<unknown>(API_ENDPOINTS.users.onboardTeacher, {
      params: { school_id: schoolId },
      ...(signal ? { signal } : {}),
    });
    return parseTeacherOnboardingResponse(response.data);
  }

  async function onboardTeacher(payload: OnboardTeacherPayload): Promise<unknown> {
    const response = await client.post<unknown>(API_ENDPOINTS.users.onboardTeacher, payload);
    return response.data;
  }

  return {
    getTeacherOnboardingData,
    onboardTeacher,
  };
}

export const teacherService = createTeacherService();
