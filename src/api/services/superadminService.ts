import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import { ApiError } from '@/api/client/errorNormalizer';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';
import {
  MutationAckSchema,
  OnboardSchoolRequestSchema,
  parseContentGroupsResponse,
  parseSchoolDetailResponse,
  parseSchoolsResponse,
  ResetSchoolAdminPasswordSchema,
  ToggleSharedContentSchema,
  UpdateSchoolRequestSchema,
  type ContentGroupsResult,
  type MutationAck,
  type OnboardSchoolRequest,
  type ResetSchoolAdminPasswordRequest,
  type SchoolSummary,
  type SchoolsListResult,
  type ToggleSharedContentRequest,
  type UpdateSchoolRequest,
} from '@/api/contracts/superadmin';

function parseMutationAck(raw: unknown, status: number): MutationAck {
  const parsed = MutationAckSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      'Unexpected response format from school service.',
      'INVALID_RESPONSE',
      status,
    );
  }
  return parsed.data;
}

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

  async function getSchoolById(
    schoolId: number,
    signal?: AbortSignal,
  ): Promise<SchoolSummary | null> {
    const response = await client.get<unknown>(API_ENDPOINTS.schoolsAndClasses.schoolOnboard, {
      params: { school_id: schoolId },
      ...(signal ? { signal } : {}),
    });
    return parseSchoolDetailResponse(response.data, schoolId);
  }

  async function onboardSchool(payload: OnboardSchoolRequest): Promise<MutationAck> {
    const validated = OnboardSchoolRequestSchema.parse(payload);
    const body: Record<string, unknown> = {
      school_name: validated.school_name,
      shortcode: validated.shortcode,
      managed_by: validated.managed_by,
      mobile_no: validated.mobile_no,
      address: validated.address,
    };
    if (validated.password !== undefined && validated.password.length > 0) {
      body.password = validated.password;
    }
    if (validated.include_superadmin_content !== undefined) {
      body.include_superadmin_content = validated.include_superadmin_content;
    }

    const response = await client.post<unknown>(
      API_ENDPOINTS.schoolsAndClasses.schoolOnboard,
      body,
    );
    return parseMutationAck(response.data, response.status);
  }

  async function updateSchool(payload: UpdateSchoolRequest): Promise<MutationAck> {
    const validated = UpdateSchoolRequestSchema.parse(payload);
    const body: Record<string, unknown> = {
      school_id: validated.school_id,
    };
    if (validated.school_name !== undefined) body.school_name = validated.school_name;
    if (validated.shortcode !== undefined) body.shortcode = validated.shortcode;
    if (validated.managed_by !== undefined) body.managed_by = validated.managed_by;
    if (validated.mobile_no !== undefined) body.mobile_no = validated.mobile_no;
    if (validated.address !== undefined) body.address = validated.address;

    const response = await client.put<unknown>(API_ENDPOINTS.schoolsAndClasses.schoolOnboard, body);
    return parseMutationAck(response.data, response.status);
  }

  async function resetSchoolAdminPassword(
    payload: ResetSchoolAdminPasswordRequest,
  ): Promise<MutationAck> {
    const validated = ResetSchoolAdminPasswordSchema.parse(payload);
    const response = await client.put<unknown>(API_ENDPOINTS.schoolsAndClasses.schoolOnboard, {
      school_id: validated.school_id,
      new_password: validated.new_password,
    });
    return parseMutationAck(response.data, response.status);
  }

  async function updateSharedContent(payload: ToggleSharedContentRequest): Promise<MutationAck> {
    const validated = ToggleSharedContentSchema.parse(payload);
    const response = await client.put<unknown>(API_ENDPOINTS.schoolsAndClasses.schoolOnboard, {
      school_id: validated.school_id,
      include_superadmin_content: validated.include_superadmin_content,
    });
    return parseMutationAck(response.data, response.status);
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
    getSchoolById,
    onboardSchool,
    updateSchool,
    resetSchoolAdminPassword,
    updateSharedContent,
    getContentGroups,
  };
}

export const superadminService = createSuperadminService();
