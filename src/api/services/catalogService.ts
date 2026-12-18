import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import {
  parseAllFoldersResponse,
  parseCatalogClassesResponse,
  parseCatalogDeleteRequestsResponse,
  parseCatalogTreeResponse,
  parseCreateFolderMetaResponse,
  type ApproveDeleteFolderPayload,
  type CatalogClassRecord,
  type CatalogDeleteRequest,
  type CatalogFlatFolder,
  type CatalogTreeResult,
  type CreateFolderMetaResult,
  type CreateFolderPayload,
  type MoveFolderPayload,
  type RejectDeleteFolderPayload,
  type RequestDeleteFolderPayload,
  type UpdateFolderPayload,
} from '@/api/contracts/catalog';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';
import { superadminService } from '@/api/services/superadminService';

export interface CatalogTreeQueryParams {
  folderId: number;
  schoolId?: number | null;
  owner?: string | null;
  teacherId?: number | null;
}

export interface AllFoldersQueryParams {
  rootOnly?: 0 | 1;
  schoolOnly?: 0 | 1;
  schoolId?: number | null;
  owner?: string | null;
}

export function createCatalogService(client: AxiosInstance = apiClient) {
  async function getTree(
    params: CatalogTreeQueryParams,
    signal?: AbortSignal,
  ): Promise<CatalogTreeResult> {
    const query: Record<string, string | number> = { folder_id: params.folderId };
    if (params.schoolId !== null && params.schoolId !== undefined)
      query.school_id = params.schoolId;
    if (params.owner) query.owner = params.owner;
    if (params.teacherId) query.teacher_id = params.teacherId;

    const response = await client.get<unknown>(API_ENDPOINTS.catalog.getTree, {
      params: query,
      ...(signal ? { signal } : {}),
    });
    return parseCatalogTreeResponse(response.data, params.folderId);
  }

  async function listAllFolders(
    params: AllFoldersQueryParams = {},
    signal?: AbortSignal,
  ): Promise<{ folders: CatalogFlatFolder[]; hasCycle: boolean }> {
    const query: Record<string, string | number> = {};
    if (params.rootOnly !== undefined) query.root_only = params.rootOnly;
    if (params.schoolOnly !== undefined) query.school_only = params.schoolOnly;
    if (params.schoolId !== null && params.schoolId !== undefined)
      query.school_id = params.schoolId;
    if (params.owner) query.owner = params.owner;

    const response = await client.get<unknown>(API_ENDPOINTS.catalog.listAllFolders, {
      params: query,
      ...(signal ? { signal } : {}),
    });
    return parseAllFoldersResponse(response.data);
  }

  async function getCreateFolderMeta(
    schoolId?: number | null,
    signal?: AbortSignal,
  ): Promise<CreateFolderMetaResult> {
    const params: Record<string, number> = {};
    if (schoolId !== null && schoolId !== undefined) params.school_id = schoolId;

    const response = await client.get<unknown>(API_ENDPOINTS.catalog.createFolderMeta, {
      params,
      ...(signal ? { signal } : {}),
    });
    return parseCreateFolderMetaResponse(response.data);
  }

  async function createFolder(payload: CreateFolderPayload): Promise<unknown> {
    const response = await client.post<unknown>(API_ENDPOINTS.catalog.createFolder, payload);
    return response.data;
  }

  async function updateFolder(payload: UpdateFolderPayload): Promise<unknown> {
    const { folder_id, ...body } = payload;
    const response = await client.put<unknown>(API_ENDPOINTS.catalog.updateFolder, body, {
      params: { folder_id },
    });
    return response.data;
  }

  async function moveFolder(payload: MoveFolderPayload): Promise<unknown> {
    const { folder_id, ...body } = payload;
    const response = await client.put<unknown>(API_ENDPOINTS.catalog.moveFolder, body, {
      params: { folder_id },
    });
    return response.data;
  }

  async function deleteFolder(folderId: number): Promise<unknown> {
    const response = await client.delete<unknown>(API_ENDPOINTS.catalog.deleteFolder, {
      params: { folder_id: folderId },
    });
    return response.data;
  }

  async function requestDeleteFolder(payload: RequestDeleteFolderPayload): Promise<unknown> {
    const response = await client.post<unknown>(API_ENDPOINTS.catalog.requestDeleteFolder, payload);
    return response.data;
  }

  async function listDeleteRequests(
    schoolId?: number | null,
    signal?: AbortSignal,
  ): Promise<CatalogDeleteRequest[]> {
    const params: Record<string, number> = {};
    if (schoolId !== null && schoolId !== undefined) params.school_id = schoolId;
    const response = await client.get<unknown>(API_ENDPOINTS.catalog.listDeleteRequests, {
      params,
      ...(signal ? { signal } : {}),
    });
    return parseCatalogDeleteRequestsResponse(response.data);
  }

  async function approveDeleteFolder(payload: ApproveDeleteFolderPayload): Promise<unknown> {
    const response = await client.post<unknown>(API_ENDPOINTS.catalog.approveDeleteFolder, payload);
    return response.data;
  }

  async function rejectDeleteFolder(payload: RejectDeleteFolderPayload): Promise<unknown> {
    const response = await client.post<unknown>(API_ENDPOINTS.catalog.rejectDeleteFolder, payload);
    return response.data;
  }

  async function listClasses(
    schoolId?: number | null,
    signal?: AbortSignal,
  ): Promise<CatalogClassRecord[]> {
    const params: Record<string, number> = {};
    if (schoolId !== null && schoolId !== undefined) params.school_id = schoolId;
    const response = await client.get<unknown>(API_ENDPOINTS.catalog.listClasses, {
      params,
      ...(signal ? { signal } : {}),
    });
    return parseCatalogClassesResponse(response.data);
  }

  return {
    getContentGroups: superadminService.getContentGroups,
    getTree,
    listAllFolders,
    listClasses,
    getCreateFolderMeta,
    createFolder,
    updateFolder,
    moveFolder,
    deleteFolder,
    requestDeleteFolder,
    listDeleteRequests,
    approveDeleteFolder,
    rejectDeleteFolder,
  };
}

export const catalogService = createCatalogService();
