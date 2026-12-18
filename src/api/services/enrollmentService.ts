import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';
import {
  parseFolderAccessResponse,
  parseListEnrollmentsResponse,
  parseListStudentsResponse,
  type EnrollmentStudentsResult,
  type EnrollmentsListResult,
  type FolderAccessResult,
} from '@/api/contracts/enrollments';

export function createEnrollmentService(client: AxiosInstance = apiClient) {
  async function listStudents(
    schoolId?: number | null,
    signal?: AbortSignal,
  ): Promise<EnrollmentStudentsResult> {
    const params: Record<string, number> = {};
    if (schoolId !== null && schoolId !== undefined) params.school_id = schoolId;
    const response = await client.get<unknown>(API_ENDPOINTS.videosAndAccess.listStudents, {
      params,
      ...(signal ? { signal } : {}),
    });
    return parseListStudentsResponse(response.data);
  }

  async function listEnrollments(
    schoolId?: number | null,
    signal?: AbortSignal,
  ): Promise<EnrollmentsListResult> {
    const params: Record<string, number> = {};
    if (schoolId !== null && schoolId !== undefined) params.school_id = schoolId;
    const response = await client.get<unknown>(API_ENDPOINTS.videosAndAccess.listEnrollments, {
      params,
      ...(signal ? { signal } : {}),
    });
    return parseListEnrollmentsResponse(response.data);
  }

  async function getFolderAccess(
    schoolId?: number | null,
    signal?: AbortSignal,
  ): Promise<FolderAccessResult> {
    const params: Record<string, string | number> = { action: 'list_students' };
    if (schoolId !== null && schoolId !== undefined) params.school_id = schoolId;
    const response = await client.get<unknown>(API_ENDPOINTS.videosAndAccess.folderAccess, {
      params,
      ...(signal ? { signal } : {}),
    });
    return parseFolderAccessResponse(response.data);
  }

  return {
    listStudents,
    listEnrollments,
    getFolderAccess,
  };
}

export const enrollmentService = createEnrollmentService();
