import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';
import {
  parseContentGroupsResponse,
  parseSchoolsResponse,
  type ContentGroupsResult,
  type SchoolsListResult,
} from '@/api/contracts/superadmin';

export function createSuperadminService(client: AxiosInstance = apiClient) {
  async function getSchools(
    schoolId?: number | null,
    signal?: AbortSignal,
  ): Promise<SchoolsListResult> {
    const response = await client.get<unknown>(API_ENDPOINTS.schoolsAndClasses.schoolOnboard, {
      ...(schoolId !== null && schoolId !== undefined ? { params: { school_id: schoolId } } : {}),
      ...(signal ? { signal } : {}),
    });
    return parseSchoolsResponse(response.data);
  }

  async function getContentGroups(
    params?: { schoolId?: number | null },
    signal?: AbortSignal,
  ): Promise<ContentGroupsResult> {
    const response = await client.get<unknown>(API_ENDPOINTS.catalog.getContentGroups, {
      ...(params?.schoolId !== null && params?.schoolId !== undefined
        ? { params: { school_id: params.schoolId } }
        : {}),
      ...(signal ? { signal } : {}),
    });
    return parseContentGroupsResponse(response.data);
  }

  return {
    getSchools,
    getContentGroups,
  };
}

export const superadminService = createSuperadminService();
