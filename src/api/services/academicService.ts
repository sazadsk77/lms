import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import {
  parseAcademicClassesResponse,
  parseAcademicSectionsResponse,
  type AcademicClassesResult,
  type AcademicSectionsResult,
  type CreateClassPayload,
  type CreateSectionPayload,
} from '@/api/contracts/academics';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';

export function createAcademicService(client: AxiosInstance = apiClient) {
  async function getClasses(
    schoolId: number,
    signal?: AbortSignal,
  ): Promise<AcademicClassesResult> {
    const response = await client.get<unknown>(API_ENDPOINTS.schoolsAndClasses.onboardClass, {
      params: { school_id: schoolId },
      ...(signal ? { signal } : {}),
    });
    return parseAcademicClassesResponse(response.data);
  }

  async function createClass(payload: CreateClassPayload): Promise<unknown> {
    const response = await client.post<unknown>(
      API_ENDPOINTS.schoolsAndClasses.onboardClass,
      payload,
    );
    return response.data;
  }

  async function getSections(
    schoolId: number,
    classId?: number | null,
    signal?: AbortSignal,
  ): Promise<AcademicSectionsResult> {
    const params: Record<string, number> = { school_id: schoolId };
    if (classId) params.class_id = classId;

    const response = await client.get<unknown>(API_ENDPOINTS.schoolsAndClasses.sections, {
      params,
      ...(signal ? { signal } : {}),
    });
    return parseAcademicSectionsResponse(response.data);
  }

  async function createSection(payload: CreateSectionPayload): Promise<unknown> {
    const response = await client.post<unknown>(API_ENDPOINTS.schoolsAndClasses.sections, payload);
    return response.data;
  }

  async function deleteSection(sectionId: number): Promise<unknown> {
    const response = await client.delete<unknown>(API_ENDPOINTS.schoolsAndClasses.sections, {
      params: { section_id: sectionId },
    });
    return response.data;
  }

  return {
    getClasses,
    createClass,
    getSections,
    createSection,
    deleteSection,
  };
}

export const academicService = createAcademicService();
