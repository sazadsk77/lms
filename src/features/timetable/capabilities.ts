import type { BackendRole } from '@/types/roles';

export interface TimetableCapabilityInput {
  role: BackendRole | null;
  schoolId: number | null;
  hasValidClassAndSection?: boolean;
}

export interface TimetableCapabilities {
  canReadTimetable: boolean;
  canReadAvailableTeachers: boolean;
  canAssignSlots: boolean;
  canReplaceSlots: boolean;
  canRemoveSlots: boolean;
  canReadConfig: boolean;
  canSaveConfig: boolean;
}

/**
 * Centralized fail-closed timetable capability evaluation.
 * - School Admin (`admin`) with a valid `schoolId` can read, configure, check availability, assign, and remove slots.
 * - Slot replacement is NOT documented in OpenAPI (`409` conflict), so `canReplaceSlots` is always `false`.
 * - Students can only read their own timetable (`canReadTimetable: true`); all mutations and teacher availability are denied.
 * - Superadmin timetable UI mutations are not exposed here without explicit school-scoped workflow justification.
 */
export function evaluateTimetableCapabilities({
  role,
  schoolId,
  hasValidClassAndSection = false,
}: TimetableCapabilityInput): TimetableCapabilities {
  if (!role || !schoolId || schoolId <= 0) {
    return {
      canReadTimetable: false,
      canReadAvailableTeachers: false,
      canAssignSlots: false,
      canReplaceSlots: false,
      canRemoveSlots: false,
      canReadConfig: false,
      canSaveConfig: false,
    };
  }

  if (role === 'admin') {
    return {
      canReadTimetable: true,
      canReadAvailableTeachers: hasValidClassAndSection,
      canAssignSlots: hasValidClassAndSection,
      canReplaceSlots: false,
      canRemoveSlots: hasValidClassAndSection,
      canReadConfig: true,
      canSaveConfig: true,
    };
  }

  if (role === 'student') {
    return {
      canReadTimetable: true,
      canReadAvailableTeachers: false,
      canAssignSlots: false,
      canReplaceSlots: false,
      canRemoveSlots: false,
      canReadConfig: false,
      canSaveConfig: false,
    };
  }

  return {
    canReadTimetable: false,
    canReadAvailableTeachers: false,
    canAssignSlots: false,
    canReplaceSlots: false,
    canRemoveSlots: false,
    canReadConfig: false,
    canSaveConfig: false,
  };
}
