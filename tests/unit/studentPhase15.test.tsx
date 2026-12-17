import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import type { AxiosInstance } from 'axios';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUserProfile } from '@/api/contracts/auth';
import {
  filterPublishedStudentVideos,
  normalizeStudentIdentity,
  parseStudentLearningResponse,
} from '@/api/contracts/studentLearning';
import { createStudentLearningService } from '@/api/services/studentLearningService';
import { QuizRunner } from '@/features/quizzes/components/QuizRunner';
import { evaluateStudentCapabilities } from '@/features/student/capabilities';
import { StudentProfilePage } from '@/features/student/pages/StudentProfilePage';
import { toYouTubeEmbedUrl } from '@/utils/videoUrl';

const logoutMock = vi.fn();

const mockStudentProfile: AuthenticatedUserProfile = {
  id: 301,
  schoolId: 2,
  admId: '0042',
  name: 'Aarav Sharma',
  username: '0042',
  role: 'student',
  raw: {
    id: 301,
    stu_id: 301,
    adm_id: '0042',
    school_id: 2,
    school_name: 'Sunrise Public School',
    class_id: 6,
    class_name: 'Grade 6',
    section_id: 11,
    section_name: 'A',
    password_hash: 'secret_hash_should_never_render',
  },
};

vi.mock('@/app/providers/AuthContext', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    isInitializing: false,
    role: 'student',
    userId: 301,
    schoolId: 2,
    user: mockStudentProfile,
    availableRoles: ['student'],
    login: vi.fn(),
    logout: logoutMock,
    refreshUser: vi.fn(),
  }),
}));

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Phase 15 Student Identity & Learning Contracts', () => {
  it('normalizes student identity with leading-zero admId and rejects non-student roles', () => {
    const identity = normalizeStudentIdentity(mockStudentProfile);
    expect(identity).toEqual({
      userId: 301,
      studentId: 301,
      admId: '0042',
      name: 'Aarav Sharma',
      schoolId: 2,
      schoolName: 'Sunrise Public School',
      classId: 6,
      className: 'Grade 6',
      sectionId: 11,
      sectionName: 'A',
    });

    expect(
      normalizeStudentIdentity({
        ...mockStudentProfile,
        role: 'admin',
      }),
    ).toBeNull();
  });

  it('deduplicates overlapping folders, filters out draft/unknown videos, and rejects business failures', () => {
    const parsed = parseStudentLearningResponse({
      expanded_single_class: true,
      class_folders: [
        { folder_id: 10, name: 'Mathematics', owner: 'Sunrise Public School', school_id: 2 },
      ],
      enrolled_folders: [
        { folder_id: 10, name: 'Mathematics', owner: 'Sunrise Public School', school_id: 2 },
        { folder_id: 20, name: 'Olympiad Prep', owner: 'Superadmin' },
      ],
      videos: [
        {
          video_id: 1,
          title: 'Published Lesson',
          status: 'published',
          video_url: 'https://youtu.be/dQw4w9WgXcQ',
        },
        {
          video_id: 2,
          title: 'Draft Lesson',
          status: 'draft',
          video_url: 'https://youtu.be/dQw4w9WgXcQ',
        },
        { video_id: 3, title: 'Unknown Lesson', video_url: 'https://youtu.be/dQw4w9WgXcQ' },
      ],
    });

    expect(parsed.expandedSingleClass).toBe(true);
    expect(parsed.allFolders).toHaveLength(2);
    expect(parsed.allFolders.find((f) => f.id === 10)?.sources).toEqual([
      'assigned_class',
      'enrolled',
    ]);
    expect(parsed.allFolders.find((f) => f.id === 20)?.isShared).toBe(true);
    expect(parsed.topLevelVideos.map((v) => v.title)).toEqual(['Published Lesson']);

    expect(() =>
      parseStudentLearningResponse({ success: false, message: 'Student inactive' }),
    ).toThrow(/student inactive/i);
  });

  it('excludes draft and unknown-status videos via filterPublishedStudentVideos', () => {
    const filtered = filterPublishedStudentVideos([
      {
        id: 1,
        title: 'A',
        folderId: 10,
        videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
        thumbnailUrl: null,
        owner: null,
        schoolId: 2,
        status: 'published',
      },
      {
        id: 2,
        title: 'B',
        folderId: 10,
        videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
        thumbnailUrl: null,
        owner: null,
        schoolId: 2,
        status: 'draft',
      },
      {
        id: 3,
        title: 'C',
        folderId: 10,
        videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
        thumbnailUrl: null,
        owner: null,
        schoolId: 2,
        status: 'unknown',
      },
    ]);
    expect(filtered.map((v) => v.id)).toEqual([1]);
  });
});

describe('Phase 15 Student Security, Video URLs & Service', () => {
  it('enforces fail-closed student capabilities', () => {
    expect(
      evaluateStudentCapabilities({
        role: 'student',
        userId: 301,
        studentId: 301,
        schoolId: 2,
        folderAccessAllowed: true,
        videoPublished: true,
      }),
    ).toEqual({
      canViewDashboard: true,
      canBrowseLearning: true,
      canEnterFolder: true,
      canViewVideo: true,
      canPlayVideo: true,
      canRequestQuiz: true,
      canViewTimetable: true,
      canViewProfile: true,
    });

    expect(
      evaluateStudentCapabilities({
        role: 'student',
        userId: 301,
        studentId: 301,
        schoolId: 2,
        folderAccessAllowed: false,
        videoPublished: true,
      }).canPlayVideo,
    ).toBe(false);

    expect(
      evaluateStudentCapabilities({
        role: 'admin',
        userId: 1,
        studentId: 1,
        schoolId: 2,
        folderAccessAllowed: true,
        videoPublished: true,
      }).canViewDashboard,
    ).toBe(false);
  });

  it('converts valid YouTube URLs to nocookie embed and rejects deceptive/unsafe URLs', () => {
    expect(toYouTubeEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0',
    );
    expect(toYouTubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0',
    );
    expect(toYouTubeEmbedUrl('https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(toYouTubeEmbedUrl('https://user:pass@youtube.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(toYouTubeEmbedUrl('javascript:alert(1)')).toBeNull();
    expect(toYouTubeEmbedUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
  });

  it('calls GET /index.php?action=student_login with stu_id and AbortSignal', async () => {
    const get = vi.fn().mockResolvedValue({ data: { class_folders: [], enrolled_folders: [] } });
    const service = createStudentLearningService({ get } as unknown as AxiosInstance);
    const controller = new AbortController();

    await service.getStudentLearningHome(301, undefined, controller.signal);
    expect(get).toHaveBeenCalledWith('/index.php?action=student_login', {
      params: { stu_id: 301 },
      signal: controller.signal,
    });
  });
});

describe('Phase 15 Quiz Practice & Read-Only Profile', () => {
  it('supports temporary student quiz practice feedback when correctOption is present and graceful fallback when absent', () => {
    const onNewQuizDraw = vi.fn();
    renderWithProviders(
      <QuizRunner
        questions={[
          {
            id: 1,
            videoId: 10,
            question: 'What is 2+2?',
            optionA: '3',
            optionB: '4',
            optionC: null,
            optionD: null,
            correctOption: 'B',
            explanation: null,
          },
        ]}
        poolReset
        onNewQuizDraw={onNewQuizDraw}
      />,
    );

    expect(screen.getByText(/question pool wrapped/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /b\s*4/i }));
    fireEvent.click(screen.getByRole('button', { name: /finish practice/i }));
    expect(screen.getByText(/practice feedback only/i)).toBeInTheDocument();
    expect(screen.getByText(/temporary local score:/i)).toHaveTextContent('1 out of 1');

    fireEvent.click(screen.getByRole('button', { name: /new quiz/i }));
    expect(onNewQuizDraw).toHaveBeenCalledTimes(1);
  });

  it('explains grading unavailability when correctOption is not returned by API', () => {
    renderWithProviders(
      <QuizRunner
        questions={[
          {
            id: 2,
            videoId: 10,
            question: 'Capital of India?',
            optionA: 'Mumbai',
            optionB: 'New Delhi',
            optionC: null,
            optionD: null,
            correctOption: null,
            explanation: null,
          },
        ]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /finish practice/i }));
    expect(screen.getByText(/automatic grading is unavailable/i)).toBeInTheDocument();
  });

  it('renders read-only StudentProfilePage without password hashes or edit controls', () => {
    renderWithProviders(<StudentProfilePage />);
    expect(screen.getByText('Aarav Sharma')).toBeInTheDocument();
    expect(screen.getByText('0042')).toBeInTheDocument();
    expect(screen.getByText('Sunrise Public School')).toBeInTheDocument();
    expect(screen.getAllByText('Grade 6 — A').length).toBeGreaterThan(0);
    expect(screen.queryByText(/secret_hash/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit profile/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /log out/i }));
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });
});
