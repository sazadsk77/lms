import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import {
  parseAccessValidationResponse,
  type AccessValidationResult,
  type FolderAccessAssignPayload,
  type StudentAccessPayload,
  type ValidateAccessParams,
} from '@/api/contracts/access';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';

function toFailedAccessResult(err: unknown): AccessValidationResult {
  const normalized = normalizeApiError(err);
  if (
    normalized.status === 403 ||
    normalized.code === 'FORBIDDEN' ||
    normalized.code === 'BUSINESS_ERROR'
  ) {
    return {
      allowed: false,
      reason: normalized.message || 'Access denied for this folder.',
      isError: false,
    };
  }
  return {
    allowed: false,
    reason: normalized.message || 'Unable to verify folder access.',
    isError: true,
  };
}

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
    } catch (err) {
      return toFailedAccessResult(err);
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
    } catch (err) {
      return toFailedAccessResult(err);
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
