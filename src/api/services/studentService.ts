import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';
import {
  parsePromoteStudentsResponse,
  parseStudentManageResponse,
  parseStudentOnboardingMetadata,
  type OnboardStudentPayload,
  type PromoteStudentsPayload,
  type PromoteStudentsResult,
  type ReassignStudentPayload,
  type StudentManageResult,
  type StudentOnboardingMetadata,
} from '@/api/contracts/students';

export interface StudentManageFilter {
  schoolId: number;
  classId?: number | null;
  sectionId?: number | null;
}

export interface StudentMetadataFilter {
  schoolId: number;
  classId?: number | null;
}

export function createStudentService(client: AxiosInstance = apiClient) {
  async function getStudentManageData(
    filter: StudentManageFilter,
    signal?: AbortSignal,
  ): Promise<StudentManageResult> {
    const params: Record<string, number> = { school_id: filter.schoolId };
    if (filter.classId) params.class_id = filter.classId;
    if (filter.sectionId) params.section_id = filter.sectionId;

    const response = await client.get<unknown>(API_ENDPOINTS.users.studentManage, {
      params,
      ...(signal ? { signal } : {}),
    });
    return parseStudentManageResponse(response.data);
  }

  async function getOnboardingMetadata(
    filter: StudentMetadataFilter,
    signal?: AbortSignal,
  ): Promise<StudentOnboardingMetadata> {
    const params: Record<string, number> = { school_id: filter.schoolId };
    if (filter.classId) params.class_id = filter.classId;

    const response = await client.get<unknown>(API_ENDPOINTS.users.onboardStudent, {
      params,
      ...(signal ? { signal } : {}),
    });
    return parseStudentOnboardingMetadata(response.data);
  }

  async function onboardStudent(payload: OnboardStudentPayload): Promise<unknown> {
    const response = await client.post<unknown>(API_ENDPOINTS.users.onboardStudent, payload);
    return response.data;
  }

  async function reassignStudent(payload: ReassignStudentPayload): Promise<unknown> {
    const response = await client.put<unknown>(API_ENDPOINTS.users.studentManage, payload);
    return response.data;
  }

  async function promoteStudents(payload: PromoteStudentsPayload): Promise<PromoteStudentsResult> {
    const response = await client.post<unknown>(API_ENDPOINTS.users.promoteStudent, payload);
    return parsePromoteStudentsResponse(response.data);
  }

  return {
    getStudentManageData,
    getOnboardingMetadata,
    onboardStudent,
    reassignStudent,
    promoteStudents,
  };
}

export const studentService = createStudentService();
