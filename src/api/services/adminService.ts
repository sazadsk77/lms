import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import {
  parseAdminClassesResponse,
  parseAdminDeleteRequestsResponse,
  parseAdminSectionsResponse,
  parseAdminStudentsResponse,
  parseAdminTeachersResponse,
  type AdminClassesResult,
  type AdminDeleteRequestsResult,
  type AdminSectionsResult,
  type AdminStudentsResult,
  type AdminTeachersResult,
} from '@/api/contracts/admin';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';
import { superadminService } from '@/api/services/superadminService';

export function createAdminService(client: AxiosInstance = apiClient) {
  async function getStudents(schoolId: number, signal?: AbortSignal): Promise<AdminStudentsResult> {
    const response = await client.get<unknown>(API_ENDPOINTS.users.studentManage, {
      params: { school_id: schoolId },
      ...(signal ? { signal } : {}),
    });
    return parseAdminStudentsResponse(response.data);
  }

  async function getTeachers(schoolId: number, signal?: AbortSignal): Promise<AdminTeachersResult> {
    const response = await client.get<unknown>(API_ENDPOINTS.users.onboardTeacher, {
      params: { school_id: schoolId },
      ...(signal ? { signal } : {}),
    });
    return parseAdminTeachersResponse(response.data);
  }

  async function getClasses(schoolId: number, signal?: AbortSignal): Promise<AdminClassesResult> {
    const response = await client.get<unknown>(API_ENDPOINTS.schoolsAndClasses.onboardClass, {
      params: { school_id: schoolId },
      ...(signal ? { signal } : {}),
    });
    return parseAdminClassesResponse(response.data);
  }

  async function getSections(schoolId: number, signal?: AbortSignal): Promise<AdminSectionsResult> {
    const response = await client.get<unknown>(API_ENDPOINTS.schoolsAndClasses.sections, {
      params: { school_id: schoolId },
      ...(signal ? { signal } : {}),
    });
    return parseAdminSectionsResponse(response.data);
  }

  async function getDeleteRequests(
    schoolId: number,
    signal?: AbortSignal,
  ): Promise<AdminDeleteRequestsResult> {
    const response = await client.get<unknown>(API_ENDPOINTS.catalog.listDeleteRequests, {
      params: { school_id: schoolId },
      ...(signal ? { signal } : {}),
    });
    return parseAdminDeleteRequestsResponse(response.data);
  }

  return {
    getStudents,
    getTeachers,
    getClasses,
    getSections,
    getDeleteRequests,
    getContentGroups: (schoolId: number, signal?: AbortSignal) =>
      superadminService.getContentGroups({ schoolId }, signal),
  };
}

export const adminService = createAdminService();
