import { useQuery } from '@tanstack/react-query';
import { queryKeys, type QueryScope } from '@/app/config/queryKeys';
import { useAuth } from '@/app/providers/AuthContext';
import { normalizeStudentIdentity } from '@/api/contracts/studentLearning';
import { accessService } from '@/api/services/accessService';
import { catalogService } from '@/api/services/catalogService';
import { mcqService } from '@/api/services/mcqService';
import { studentLearningService } from '@/api/services/studentLearningService';
import { getQuizExcludeIds, recordQuizDraw } from '@/features/quizzes/quizSessionStore';

export function useStudentIdentity() {
  const { user } = useAuth();
  return normalizeStudentIdentity(user);
}

function useStudentScope(): QueryScope {
  const { role, userId, schoolId } = useAuth();
  return {
    role: role ?? 'anonymous',
    userId: userId ?? null,
    schoolId: schoolId ?? null,
  };
}

export function useStudentLearningHomeQuery(enabled = true) {
  const identity = useStudentIdentity();
  const scope = useStudentScope();

  return useQuery({
    queryKey: queryKeys.scoped(scope, 'student-learning-home', {
      studentId: identity?.studentId ?? null,
    }),
    queryFn: ({ signal }) => {
      if (!identity) throw new Error('Authenticated student identity is required.');
      return studentLearningService.getStudentLearningHome(identity.studentId, undefined, signal);
    },
    enabled: Boolean(identity) && enabled,
    staleTime: 20_000,
  });
}

export function useStudentFolderAccessQuery(folderId: number | null, enabled = true) {
  const identity = useStudentIdentity();
  const scope = useStudentScope();
  const validFolderId = folderId && folderId > 0 ? folderId : null;

  return useQuery({
    queryKey: queryKeys.scoped(scope, 'student-folder-access', {
      studentId: identity?.studentId ?? null,
      folderId: validFolderId,
    }),
    queryFn: ({ signal }) => {
      if (!identity || !validFolderId) {
        return { allowed: false, reason: 'Student identity and folder ID are required.' };
      }
      return accessService.validateAccessGet(
        { student_id: identity.studentId, folder_id: validFolderId },
        signal,
      );
    },
    enabled: Boolean(identity && validFolderId) && enabled,
    staleTime: 0,
    gcTime: 30_000,
  });
}

export function useStudentFolderTreeQuery(
  folderId: number | null,
  accessAllowed: boolean,
  enabled = true,
) {
  const identity = useStudentIdentity();
  const scope = useStudentScope();
  const validFolderId = folderId && folderId > 0 ? folderId : null;

  return useQuery({
    queryKey: queryKeys.scoped(scope, 'student-folder-tree', {
      studentId: identity?.studentId ?? null,
      folderId: validFolderId,
    }),
    queryFn: ({ signal }) => {
      if (!identity || !validFolderId) {
        throw new Error('Authorized student folder context is required.');
      }
      return catalogService.getTree(
        {
          folderId: validFolderId,
          ...(identity.schoolId ? { schoolId: identity.schoolId } : {}),
        },
        signal,
      );
    },
    enabled: Boolean(identity && validFolderId && accessAllowed) && enabled,
    staleTime: 15_000,
  });
}

export function useStudentRandomQuizQuery(options: {
  videoId: number | null;
  drawKey: number;
  enabled: boolean;
}) {
  const identity = useStudentIdentity();
  const scope = useStudentScope();
  const validVideoId = options.videoId && options.videoId > 0 ? options.videoId : null;

  return useQuery({
    queryKey: queryKeys.scoped(scope, 'student-random-quiz', {
      videoId: validVideoId,
      drawKey: options.drawKey,
    }),
    queryFn: async ({ signal }) => {
      if (!identity || !validVideoId) {
        throw new Error('Authorized student video context is required for quiz.');
      }
      const excludeIds = getQuizExcludeIds(identity.userId, validVideoId);
      const res = await mcqService.getRandomQuiz(
        {
          videoId: validVideoId,
          limit: 5,
          excludeIds,
          schoolId: identity.schoolId,
        },
        signal,
      );
      recordQuizDraw(identity.userId, validVideoId, res.questionIds, res.poolReset);
      return res;
    },
    enabled: Boolean(identity && validVideoId) && options.enabled,
    staleTime: Infinity,
    gcTime: 60_000,
    retry: false,
  });
}
