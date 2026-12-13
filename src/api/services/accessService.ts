import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import {
  parseAccessValidationResponse,
  type AccessValidationResult,
  type FolderAccessAssignPayload,
  type StudentAccessPayload,
  type ValidateAccessParams,
} from '@/api/contracts/access';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';

export function createAccessService(client: AxiosInstance = apiClient) {
  async function grantStudentAccess(payload: StudentAccessPayload): Promise<unknown> {
    const response = await client.post<unknown>(
      API_ENDPOINTS.videosAndAccess.grantStudentAccess,
      payload,
    );
    return response.data;
  }

  async function assignFolderAccess(payload: FolderAccessAssignPayload): Promise<unknown> {
    const response = await client.post<unknown>(
      API_ENDPOINTS.videosAndAccess.folderAccess,
      payload,
    );
    return response.data;
  }

  async function validateAccessGet(
    params: ValidateAccessParams,
    signal?: AbortSignal,
  ): Promise<AccessValidationResult> {
    try {
      const response = await client.get<unknown>(API_ENDPOINTS.videosAndAccess.validateAccess, {
        params,
        ...(signal ? { signal } : {}),
      });
      return parseAccessValidationResponse(response.data);
    } catch {
      return { allowed: false, reason: 'Access validation failed or denied.' };
    }
  }

  async function validateAccessPost(
    payload: ValidateAccessParams,
    signal?: AbortSignal,
  ): Promise<AccessValidationResult> {
    try {
      const response = await client.post<unknown>(
        API_ENDPOINTS.videosAndAccess.validateAccess,
        payload,
        ...(signal ? [{ signal }] : []),
      );
      return parseAccessValidationResponse(response.data);
    } catch {
      return { allowed: false, reason: 'Access validation failed or denied.' };
    }
  }

  return {
    grantStudentAccess,
    assignFolderAccess,
    validateAccessGet,
    validateAccessPost,
  };
}

export const accessService = createAccessService();
