import type { BackendRole } from '@/types/roles';

export interface StudentCapabilityInput {
  role: BackendRole | null;
  userId: number | null;
  studentId: number | null;
  schoolId: number | null;
  folderAccessAllowed?: boolean;
  videoPublished?: boolean;
}

export interface StudentLearningCapabilities {
  canViewDashboard: boolean;
  canBrowseLearning: boolean;
  canEnterFolder: boolean;
  canViewVideo: boolean;
  canPlayVideo: boolean;
  canRequestQuiz: boolean;
  canViewTimetable: boolean;
  canViewProfile: boolean;
}

/**
 * Centralized fail-closed capability evaluation for the Student Learning Portal.
 * Administrative mutations are never granted.
 */
export function evaluateStudentCapabilities({
  role,
  userId,
  studentId,
  schoolId,
  folderAccessAllowed = false,
  videoPublished = false,
}: StudentCapabilityInput): StudentLearningCapabilities {
  const isStudentSession =
    role === 'student' && Boolean(userId && userId > 0) && Boolean(studentId && studentId > 0);

  if (!isStudentSession) {
    return {
      canViewDashboard: false,
      canBrowseLearning: false,
      canEnterFolder: false,
      canViewVideo: false,
      canPlayVideo: false,
      canRequestQuiz: false,
      canViewTimetable: false,
      canViewProfile: false,
    };
  }

  const canViewVideo = folderAccessAllowed && videoPublished;

  return {
    canViewDashboard: true,
    canBrowseLearning: true,
    canEnterFolder: folderAccessAllowed,
    canViewVideo,
    canPlayVideo: canViewVideo,
    canRequestQuiz: canViewVideo,
    canViewTimetable: Boolean(schoolId && schoolId > 0),
    canViewProfile: true,
  };
}
