import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { normalizeStudentIdentity } from '@/api/contracts/studentLearning';
import { queryKeys, type QueryScope } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';
import type {
  AssignTimetableSlotPayload,
  AvailableTeachersParams,
  DeleteTimetableSlotParams,
  SaveTimetableConfigPayload,
} from '@/api/contracts/timetable';
import { timetableService } from '@/api/services/timetableService';

function useTimetableScope(schoolIdOverride?: number | null): QueryScope {
  const { role, userId, schoolId } = useAuth();
  return {
    role: role ?? 'anonymous',
    userId: userId ?? null,
    schoolId: schoolIdOverride ?? schoolId ?? null,
  };
}

export function useTimetableQuery(options: {
  schoolId: number | null;
  classId?: number | null;
  sectionId?: number | null;
  enabled?: boolean;
}) {
  const scope = useTimetableScope(options.schoolId);
  const classId = options.classId ?? null;
  const sectionId = options.sectionId ?? null;

  return useQuery({
    queryKey: queryKeys.scoped(scope, 'timetable', {
      classId,
      sectionId,
    }),
    queryFn: ({ signal }) => {
      if (!options.schoolId) {
        throw new Error('School context is required to load timetable.');
      }
      return timetableService.getTimetable(
        {
          school_id: options.schoolId,
          ...(classId ? { class_id: classId } : {}),
          ...(sectionId ? { section_id: sectionId } : {}),
        },
        {
          expectedSchoolId: options.schoolId,
          expectedClassId: classId,
          expectedSectionId: sectionId,
        },
        signal,
      );
    },
    enabled: Boolean(options.schoolId) && (options.enabled ?? true),
    staleTime: 15_000,
  });
}

export function useStudentTimetableQuery(options: { enabled?: boolean } = {}) {
  const { role, userId, schoolId, user } = useAuth();
  const studentIdentity = normalizeStudentIdentity(user);
  const classId = studentIdentity?.classId ?? null;
  const sectionId = studentIdentity?.sectionId ?? null;
  const effectiveSchoolId = studentIdentity?.schoolId ?? schoolId ?? null;

  const scope: QueryScope = {
    role: role ?? 'anonymous',
    userId: userId ?? null,
    schoolId: effectiveSchoolId,
  };

  return useQuery({
    queryKey: queryKeys.scoped(scope, 'student-timetable', { classId, sectionId }),
    queryFn: ({ signal }) =>
      timetableService.getTimetable(
        {
          ...(effectiveSchoolId ? { school_id: effectiveSchoolId } : {}),
          ...(classId ? { class_id: classId } : {}),
          ...(sectionId ? { section_id: sectionId } : {}),
        },
        {
          expectedSchoolId: effectiveSchoolId,
          expectedClassId: classId,
          expectedSectionId: sectionId,
        },
        signal,
      ),
    enabled: role === 'student' && Boolean(userId) && (options.enabled ?? true),
    staleTime: 30_000,
  });
}

export function useAvailableTeachersQuery(options: {
  params: AvailableTeachersParams | null;
  enabled?: boolean;
}) {
  const scope = useTimetableScope(options.params?.school_id ?? null);

  return useQuery({
    queryKey: queryKeys.scoped(scope, 'timetable-available-teachers', {
      periodNo: options.params?.period_no ?? null,
      subjectId: options.params?.subject_id ?? null,
      dayOfWeek: options.params?.day_of_week ?? null,
      sameForAllDays: options.params?.same_for_all_days ?? null,
    }),
    queryFn: ({ signal }) => {
      if (!options.params) {
        throw new Error('Scheduling context is required to check teacher availability.');
      }
      return timetableService.getAvailableTeachers(options.params, signal);
    },
    enabled: Boolean(options.params) && (options.enabled ?? true),
    staleTime: 0,
    gcTime: 60_000,
  });
}

export function useTimetableMutations(schoolId: number | null) {
  const queryClient = useQueryClient();
  const scope = useTimetableScope(schoolId);

  const invalidateTimetableScope = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: [
          'lms-v3',
          scope.role,
          scope.userId ?? 'anon',
          scope.schoolId ?? 'global',
          'timetable',
        ],
      }),
      queryClient.invalidateQueries({
        queryKey: [
          'lms-v3',
          scope.role,
          scope.userId ?? 'anon',
          scope.schoolId ?? 'global',
          'timetable-available-teachers',
        ],
      }),
    ]);
  };

  const assignSlot = useMutation({
    mutationFn: (payload: AssignTimetableSlotPayload) =>
      timetableService.assignTimetableSlot(payload),
    retry: false,
    onSuccess: invalidateTimetableScope,
  });

  const removeSlot = useMutation({
    mutationFn: (params: DeleteTimetableSlotParams) => timetableService.removeTimetableSlot(params),
    retry: false,
    onSuccess: invalidateTimetableScope,
  });

  const saveConfig = useMutation({
    mutationFn: (payload: SaveTimetableConfigPayload) =>
      timetableService.saveTimetableConfig(payload),
    retry: false,
    onSuccess: invalidateTimetableScope,
  });

  return {
    assignSlot,
    removeSlot,
    saveConfig,
    invalidateTimetableScope,
  };
}
