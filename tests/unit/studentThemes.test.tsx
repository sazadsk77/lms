import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUserProfile } from '@/api/contracts/auth';
import * as AuthModule from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import * as StudentLearningQueries from '@/features/student/hooks/useStudentLearningQueries';
import { StudentDashboardPage } from '@/features/student/pages/StudentDashboardPage';
import { StudentLearningPage } from '@/features/student/pages/StudentLearningPage';
import { useStudentTheme } from '@/features/student/themes/studentThemeContext';
import { StudentThemeProvider } from '@/features/student/themes/StudentThemeProvider';
import {
  extractAcademicClassNumber,
  resolveStudentTheme,
} from '@/features/student/themes/studentThemeResolver';

function makeStudentUser(
  overrides: Partial<Record<string, unknown>> = {},
): AuthenticatedUserProfile {
  return {
    id: 101,
    role: 'student',
    name: 'Aarav',
    username: 'ADM001',
    admId: 'ADM001',
    schoolId: 2,
    raw: {
      user_id: 101,
      stu_id: 501,
      adm_id: 'ADM001',
      student_name: 'Aarav',
      school_id: 2,
      school_name: 'Sunrise Academy',
      class_id: 99,
      class_name: 'Class 5',
      section_id: 4,
      section_name: 'A',
      ...overrides,
    },
  };
}

function mockAuthUser(user: AuthenticatedUserProfile | null) {
  vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
    status: user ? 'AUTHENTICATED' : 'UNAUTHENTICATED',
    isAuthenticated: Boolean(user),
    role: user ? 'student' : null,
    userId: user?.id ?? null,
    schoolId: user?.schoolId ?? null,
    user,
    roleChoices: [],
    schoolContext: { activeSchoolId: user?.schoolId ?? null, isImpersonating: false },
    authError: null,
    login: vi.fn(),
    selectRole: vi.fn(),
    cancelRoleSelection: vi.fn(),
    logout: vi.fn(),
    verifySession: vi.fn(),
    getCurrentUser: vi.fn(),
    setSuperadminSchoolContext: vi.fn(),
  });
}

function ThemeProbe() {
  const { themeId, classNumber, theme } = useStudentTheme();
  return (
    <div data-testid="theme-probe">
      {themeId}|{String(classNumber)}|{theme.name}
    </div>
  );
}

describe('STUDENT-UI-001: Adaptive Class-Based Student Theme System', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves all ten supported academic class levels (1-10) across formats', () => {
    expect(resolveStudentTheme('Class 1').themeId).toBe('little-explorers');
    expect(resolveStudentTheme('Grade 2').themeId).toBe('little-explorers');
    expect(resolveStudentTheme('Std 3').themeId).toBe('curiosity-club');
    expect(resolveStudentTheme('Standard IV').themeId).toBe('curiosity-club');
    expect(resolveStudentTheme('5th').themeId).toBe('discovery-hub');
    expect(resolveStudentTheme('6').themeId).toBe('discovery-hub');
    expect(resolveStudentTheme('Class VII - B').themeId).toBe('knowledge-studio');
    expect(resolveStudentTheme('8th Grade').themeId).toBe('knowledge-studio');
    expect(resolveStudentTheme('Class IX').themeId).toBe('academic-pro');
    expect(resolveStudentTheme('10').themeId).toBe('academic-pro');
  });

  it('falls back safely to neutral for missing, malformed, ambiguous, or out-of-range classes', () => {
    expect(resolveStudentTheme(null)).toEqual({ themeId: 'neutral', classNumber: null });
    expect(resolveStudentTheme('')).toEqual({ themeId: 'neutral', classNumber: null });
    expect(resolveStudentTheme('Nursery')).toEqual({ themeId: 'neutral', classNumber: null });
    expect(resolveStudentTheme('Class 11')).toEqual({ themeId: 'neutral', classNumber: null });
    expect(resolveStudentTheme('Class 0')).toEqual({ themeId: 'neutral', classNumber: null });
    expect(resolveStudentTheme('Class 1 & Class 9')).toEqual({
      themeId: 'neutral',
      classNumber: null,
    });
    expect(extractAcademicClassNumber('Room 204')).toBeNull();
  });

  it('never assumes database class_id equals academic class level', () => {
    mockAuthUser(makeStudentUser({ class_id: 99, class_name: 'Class 1' }));
    render(
      <StudentThemeProvider>
        <ThemeProbe />
      </StudentThemeProvider>,
    );

    expect(screen.getByTestId('theme-probe')).toHaveTextContent(
      'little-explorers|1|Little Explorers',
    );
  });

  it('recalculates theme on student profile change and resets on logout without leakage', () => {
    mockAuthUser(makeStudentUser({ class_name: 'Class 3' }));
    const { rerender } = render(
      <StudentThemeProvider>
        <ThemeProbe />
      </StudentThemeProvider>,
    );
    expect(screen.getByTestId('theme-probe')).toHaveTextContent('curiosity-club|3|Curiosity Club');

    mockAuthUser(null);
    rerender(
      <StudentThemeProvider>
        <ThemeProbe />
      </StudentThemeProvider>,
    );
    expect(screen.getByTestId('theme-probe')).toHaveTextContent('neutral|null|Student Workspace');

    mockAuthUser(makeStudentUser({ stu_id: 777, student_name: 'Diya', class_name: 'Class 10' }));
    rerender(
      <StudentThemeProvider>
        <ThemeProbe />
      </StudentThemeProvider>,
    );
    expect(screen.getByTestId('theme-probe')).toHaveTextContent('academic-pro|10|Academic Pro');
  });

  it('renders StudentDashboardPage with the resolved class theme banner', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    mockAuthUser(makeStudentUser({ class_name: 'Class 6' }));
    render(
      <QueryClientProvider client={qc}>
        <ThemeProvider>
          <MemoryRouter>
            <StudentThemeProvider>
              <StudentDashboardPage />
            </StudentThemeProvider>
          </MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    expect(screen.queryByText('Discovery Hub')).not.toBeInTheDocument();
    expect(screen.getAllByText('Class 6 — A').length).toBeGreaterThan(0);
    expect(screen.getByText('Welcome, Aarav')).toBeInTheDocument();
  });

  it('STUDENT-UI-004: omits redundant Assigned Class labels in Grid and List views and navigates on row click', () => {
    mockAuthUser(makeStudentUser({ class_name: 'Class 6' }));
    vi.spyOn(StudentLearningQueries, 'useStudentLearningHomeQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        assignedClassFolders: [
          { id: 101, name: 'Mathematics', isShared: false, sources: ['assigned_class'] },
          { id: 102, name: 'General Science', isShared: false, sources: ['assigned_class'] },
        ],
        enrolledFolders: [{ id: 202, name: 'Coding Club', isShared: true, sources: ['enrolled'] }],
        topLevelVideos: [],
      },
    } as unknown as ReturnType<typeof StudentLearningQueries.useStudentLearningHomeQuery>);

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <MemoryRouter initialEntries={['/student/learning']}>
            <StudentThemeProvider>
              <Routes>
                <Route path="/student/learning" element={<StudentLearningPage />} />
                <Route
                  path="/student/learning/folders/:folderId"
                  element={<div>Opened Mathematics Folder</div>}
                />
              </Routes>
            </StudentThemeProvider>
          </MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText('Mathematics')).toBeInTheDocument();
    expect(screen.getByText('General Science')).toBeInTheDocument();
    expect(screen.queryByText('Assigned Class')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'List view' }));
    expect(screen.getByText('Mathematics')).toBeInTheDocument();
    expect(screen.getByText('General Science')).toBeInTheDocument();
    expect(screen.getByText('Coding Club')).toBeInTheDocument();
    expect(screen.queryByText('Assigned Class')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Mathematics' }));
    expect(screen.getByText('Opened Mathematics Folder')).toBeInTheDocument();
  });
});
