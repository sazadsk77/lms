import type { AxiosInstance } from 'axios';
import { apiClient } from '@/api/client/axiosClient';
import { API_ENDPOINTS } from '@/api/contracts/endpoints';
import {
  parseAvailableTeachersResponse,
  parseTimetableMutationResponse,
  parseTimetableResponse,
  type AssignTimetableSlotPayload,
  type AvailableTeachersParams,
  type AvailableTeachersResult,
  type DeleteTimetableSlotParams,
  type GetTimetableParams,
  type SaveTimetableConfigPayload,
  type TimetableDataResult,
  type TimetableMutationResult,
  type TimetableParseContext,
} from '@/api/contracts/timetable';

export function createTimetableService(client: AxiosInstance = apiClient) {
  async function getTimetable(
    params: GetTimetableParams = {},
    context: TimetableParseContext = {},
    signal?: AbortSignal,
  ): Promise<TimetableDataResult> {
    const query: Record<string, number> = {};
    if (params.school_id !== undefined) query.school_id = params.school_id;
    if (params.class_id !== undefined) query.class_id = params.class_id;
    if (params.section_id !== undefined) query.section_id = params.section_id;
    if (params.teacher_id !== undefined) query.teacher_id = params.teacher_id;
    if (params.num_periods !== undefined) query.num_periods = params.num_periods;

    const response = await client.get<unknown>(API_ENDPOINTS.timetable.base, {
      params: query,
      ...(signal ? { signal } : {}),
    });

    return parseTimetableResponse(response.data, {
      expectedSchoolId: context.expectedSchoolId ?? params.school_id ?? null,
      expectedClassId: context.expectedClassId ?? params.class_id ?? null,
      expectedSectionId: context.expectedSectionId ?? params.section_id ?? null,
    });
  }

  async function getAvailableTeachers(
    params: AvailableTeachersParams,
    signal?: AbortSignal,
  ): Promise<AvailableTeachersResult> {
    const query: Record<string, string | number> = {
      school_id: params.school_id,
      period_no: params.period_no,
      subject_id: params.subject_id,
    };
    if (params.same_for_all_days !== undefined) {
      query.same_for_all_days = params.same_for_all_days;
    }
    if (params.day_of_week !== undefined) {
      query.day_of_week = params.day_of_week;
    }

    const response = await client.get<unknown>(API_ENDPOINTS.timetable.availableTeachers, {
      params: query,
      ...(signal ? { signal } : {}),
    });

    return parseAvailableTeachersResponse(response.data);
  }

  async function assignTimetableSlot(
    payload: AssignTimetableSlotPayload,
  ): Promise<TimetableMutationResult> {
    const response = await client.post<unknown>(API_ENDPOINTS.timetable.base, payload);
    return parseTimetableMutationResponse(
      response.data,
      'Failed to assign timetable slot.',
      'Timetable slot assigned successfully.',
    );
  }

  async function removeTimetableSlot(
    params: DeleteTimetableSlotParams,
  ): Promise<TimetableMutationResult> {
    const query: Record<string, number> = { id: params.id };
    if (params.school_id !== undefined) query.school_id = params.school_id;
    if (params.all_days !== undefined) query.all_days = params.all_days;

    const response = await client.delete<unknown>(API_ENDPOINTS.timetable.base, {
      params: query,
    });
    return parseTimetableMutationResponse(
      response.data,
      'Failed to remove timetable slot.',
      'Timetable slot removed successfully.',
    );
  }

  async function saveTimetableConfig(
    payload: SaveTimetableConfigPayload,
  ): Promise<TimetableMutationResult> {
    const response = await client.post<unknown>(API_ENDPOINTS.timetable.saveConfig, payload);
    return parseTimetableMutationResponse(
      response.data,
      'Failed to save timetable configuration.',
      'Timetable configuration saved successfully.',
    );
  }

  return {
    getTimetable,
    getAvailableTeachers,
    assignTimetableSlot,
    removeTimetableSlot,
    saveTimetableConfig,
  };
}

export const timetableService = createTimetableService();
