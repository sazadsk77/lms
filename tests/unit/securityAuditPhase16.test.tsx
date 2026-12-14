import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import axios from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/api/client/axiosClient';
import { ApiError, normalizeApiError } from '@/api/client/errorNormalizer';
import { createVideoService } from '@/api/services/videoService';
import { createAppQueryClient } from '@/app/config/queryClient';
import { clearPortalCache, queryKeys } from '@/app/config/queryKeys';
import {
  clearAllQuizSessions,
  getQuizExcludeIds,
  recordQuizDraw,
} from '@/features/quizzes/quizSessionStore';
import { StudentFolderPage } from '@/features/student/pages/StudentFolderPage';
import { StudentVideoLearningPage } from '@/features/student/pages/StudentVideoLearningPage';
import { accessService } from '@/api/services/accessService';
import { catalogService } from '@/api/services/catalogService';
import { studentLearningService } from '@/api/services/studentLearningService';

vi.mock('@/app/providers/AuthContext', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    isInitializing: false,
    role: 'student',
    userId: 401,
    schoolId: 9,
    user: {
      id: 401,
      schoolId: 9,
      admId: '0099',
      name: 'Security Student',
      username: '0099',
      role: 'student',
      raw: { stu_id: 401, school_id: 9, adm_id: '0099' },
    },
    availableRoles: ['student'],
    login: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
  }),
}));

describe('Phase 16 Security Audit — Network Isolation & Cache Races', () => {
  it('blocks unmocked apiClient and fetch calls to production API in Vitest', async () => {
    await expect(apiClient.get('/api/auth/me.php')).rejects.toThrow(
      /blocked unmocked apiclient request/i,
    );
    await expect(fetch('https://lms.childinfo.in/lms_v3/openapi.json')).rejects.toThrow(
      /blocked unmocked fetch request/i,
    );
  });

  it('isolates queryKeys by role, userId, and schoolId and clears portal + quiz caches', () => {
    const kAdminSchool1 = queryKeys.scoped({ role: 'admin', userId: 10, schoolId: 1 }, 'timetable');
    const kAdminSchool2 = queryKeys.scoped({ role: 'admin', userId: 10, schoolId: 2 }, 'timetable');
    const kStudentSchool1 = queryKeys.scoped(
      { role: 'student', userId: 20, schoolId: 1 },
      'timetable',
    );

    expect(kAdminSchool1).not.toEqual(kAdminSchool2);
    expect(kAdminSchool1).not.toEqual(kStudentSchool1);

    const qc = createAppQueryClient();
    qc.setQueryData(kAdminSchool1, { entries: ['secret'] });
    recordQuizDraw(401, 55, [1, 2, 3], false);
    expect(getQuizExcludeIds(401, 55)).toEqual([1, 2, 3]);

    clearPortalCache(qc);
    clearAllQuizSessions();
    expect(qc.getQueryData(kAdminSchool1)).toBeUndefined();
    expect(getQuizExcludeIds(401, 55)).toEqual([]);
  });

  it('normalizes HTTP 400/401/403/404/409/422/429/500, timeout, and cancel errors safely', () => {
    const statuses = [
      [400, 'BAD_REQUEST'],
      [401, 'UNAUTHORIZED'],
      [403, 'FORBIDDEN'],
      [404, 'NOT_FOUND'],
      [409, 'CONFLICT'],
      [422, 'VALIDATION_ERROR'],
      [429, 'RATE_LIMITED'],
      [500, 'SERVER_ERROR'],
    ] as const;

    for (const [status, expectedCode] of statuses) {
      const err = new axios.AxiosError('Err', 'ERR_BAD_RESPONSE', undefined, undefined, {
        status,
        statusText: 'Err',
        headers: {},
        config: {} as never,
        data: { success: false, message: `Status ${status}` },
      });
      const normalized = normalizeApiError(err);
      expect(normalized).toBeInstanceOf(ApiError);
      expect(normalized.code).toBe(expectedCode);
      expect(normalized.status).toBe(status);
    }

    const timeoutErr = new axios.AxiosError('timeout', 'ECONNABORTED');
    expect(normalizeApiError(timeoutErr).code).toBe('TIMEOUT');

    const cancelErr = new axios.CanceledError('canceled');
    expect(normalizeApiError(cancelErr).code).toBe('CANCELED');
  });

  it('sends exact vid and folder_id params in deleteVideo without optimistic side effects', async () => {
    const del = vi.fn().mockResolvedValue({ data: { success: true } });
    const service = createVideoService({ delete: del } as never);
    await service.deleteVideo({ vid: 88, folder_id: 12 });
    expect(del).toHaveBeenCalledWith('/index.php?action=video', {
      params: { vid: 88, folder_id: 12 },
    });
  });
});

describe('Phase 16 Student Portal Authorization & folder_id=0 Edge Cases', () => {
  it('never calls catalogService.getTree when ac.php denies folder access', async () => {
    const acSpy = vi
      .spyOn(accessService, 'validateAccessGet')
      .mockResolvedValueOnce({ allowed: false, reason: 'Denied by backend' });
    const treeSpy = vi.spyOn(catalogService, 'getTree');

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/student/learning/folders/999']}>
          <Routes>
            <Route path="/student/learning/folders/:folderId" element={<StudentFolderPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText(/folder access denied/i)).toBeInTheDocument();
    expect(acSpy).toHaveBeenCalledWith(
      { student_id: 401, folder_id: 999 },
      expect.any(AbortSignal),
    );
    expect(treeSpy).not.toHaveBeenCalled();
    acSpy.mockRestore();
    treeSpy.mockRestore();
  });

  it('rejects unauthorized videoId on folder_id=0 when not present in student_login topLevelVideos', async () => {
    const homeSpy = vi
      .spyOn(studentLearningService, 'getStudentLearningHome')
      .mockResolvedValueOnce({
        expandedSingleClass: false,
        assignedClassFolders: [],
        enrolledFolders: [],
        allFolders: [],
        topLevelVideos: [
          {
            id: 10,
            title: 'Authorized Top Video',
            folderId: 0,
            videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
            thumbnailUrl: null,
            owner: null,
            schoolId: 9,
            status: 'published',
          },
        ],
      });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/student/learning/videos/999?folder_id=0']}>
          <Routes>
            <Route
              path="/student/learning/videos/:videoId"
              element={<StudentVideoLearningPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/lesson unavailable/i)).toBeInTheDocument();
    });
    homeSpy.mockRestore();
  });
});
