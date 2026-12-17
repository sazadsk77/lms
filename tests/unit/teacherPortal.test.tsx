import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUserProfile } from '@/api/contracts/auth';
import { parseTimetableResponse } from '@/api/contracts/timetable';
import * as AuthModule from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import { evaluateCatalogCapabilities } from '@/features/catalog/capabilities';
import { evaluateTeacherCapabilities } from '@/features/teacher/capabilities';
import * as TeacherQueries from '@/features/teacher/hooks/useTeacherQueries';
import { TeacherClassDetailsPage } from '@/features/teacher/pages/TeacherClassDetailsPage';
import { TeacherClassesPage } from '@/features/teacher/pages/TeacherClassesPage';
import { TeacherContentPage } from '@/features/teacher/pages/TeacherContentPage';
import { TeacherDashboardPage } from '@/features/teacher/pages/TeacherDashboardPage';
import { TeacherProfilePage } from '@/features/teacher/pages/TeacherProfilePage';
import { TeacherStudentsUnavailablePage } from '@/features/teacher/pages/TeacherStudentsUnavailablePage';
import { TeacherTimetablePage } from '@/features/teacher/pages/TeacherTimetablePage';

const mockTeacherUser: AuthenticatedUserProfile = {
  id: 42,
  role: 'teacher',
  name: 'Ms. Kavita Rao',
  username: 'TCH042',
  admId: null,
  schoolId: 2,
  raw: {
    user_id: 42,
    teacher_id: 12,
    name: 'Ms. Kavita Rao',
    school_id: 2,
    school_name: 'Sunrise Academy',
    staff_code: 'TCH042',
    staff_no: 'ST-042',
    qualification: 'M.Sc., B.Ed.',
    mobile: '9876543210',
    assigned_classes: [{ class_id: 10, class_name: 'Class 6', section_id: 1, section_name: 'A' }],
  },
};

function mockTeacherAuth(overrides: Partial<AuthModule.AuthContextValue> = {}) {
  vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
    status: 'AUTHENTICATED',
    isAuthenticated: true,
    role: 'teacher',
    userId: 42,
    schoolId: 2,
    user: mockTeacherUser,
    roleChoices: [],
    schoolContext: { activeSchoolId: 2, isImpersonating: false },
    authError: null,
    login: vi.fn(),
    selectRole: vi.fn(),
    cancelRoleSelection: vi.fn(),
    logout: vi.fn(),
    verifySession: vi.fn(),
    getCurrentUser: vi.fn().mockResolvedValue(mockTeacherUser),
    setSuperadminSchoolContext: vi.fn(),
    ...overrides,
  });
}

function renderWithRouter(ui: React.ReactNode, initialEntries: string[] = ['/']) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <ToastProvider>
          <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('TEACHER-PORTAL-001: Teacher Capabilities & Portal Views', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces fail-closed teacher capabilities and blocks direct deletes, bulk MCQs, and student directory', () => {
    const missingScope = evaluateTeacherCapabilities({
      role: 'teacher',
      userId: 42,
      schoolId: null,
    });
    expect(missingScope.canViewPortal).toBe(false);
    expect(missingScope.canAddVideo).toBe(false);

    const shared = evaluateTeacherCapabilities({
      role: 'teacher',
      userId: 42,
      schoolId: 2,
      isSharedContent: true,
      isAuthorizedFolder: true,
    });
    expect(shared.canManageContent).toBe(false);
    expect(shared.canAddVideo).toBe(false);

    const authorized = evaluateTeacherCapabilities({
      role: 'teacher',
      userId: 42,
      schoolId: 2,
      isSharedContent: false,
      isAuthorizedFolder: true,
    });
    expect(authorized.canAddVideo).toBe(true);
    expect(authorized.canRequestFolderDelete).toBe(true);
    expect(authorized.canDeleteFolderDirect).toBe(false);
    expect(authorized.canDeleteVideo).toBe(false);
    expect(authorized.canBulkDeleteMcqs).toBe(false);
    expect(authorized.canEditTimetable).toBe(false);
    expect(authorized.canViewStudents).toBe(false);

    const catalogCaps = evaluateCatalogCapabilities({
      role: 'teacher',
      authenticatedSchoolId: 2,
      activeSchoolContextId: 2,
      activeOwner: null,
      activeFolderId: 55,
    });
    expect(catalogCaps.canAddVideo).toBe(true);
    expect(catalogCaps.canRequestDelete).toBe(true);
    expect(catalogCaps.canDelete).toBe(false);
    expect(catalogCaps.canDeleteVideo).toBe(false);
    expect(catalogCaps.canBulkDeleteMcqs).toBe(false);
  });

  it('renders TeacherDashboardPage, TeacherClassesPage, TeacherClassDetailsPage, and TeacherTimetablePage', () => {
    mockTeacherAuth();
    vi.spyOn(TeacherQueries, 'useTeacherProfileQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: mockTeacherUser,
    } as unknown as ReturnType<typeof TeacherQueries.useTeacherProfileQuery>);

    vi.spyOn(TeacherQueries, 'useTeacherTimetableQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: parseTimetableResponse({
        school_id: 2,
        config: { num_periods: 2, same_for_all_days: 1 },
        periods: [
          { period_no: 1, start_time: '09:00', end_time: '09:45' },
          { period_no: 2, start_time: '10:00', end_time: '10:45' },
        ],
        classes: [{ id: 10, class_name: 'Class 6' }],
        sections: [{ id: 1, name: 'A', class_id: 10 }],
        entries: [
          {
            id: 1,
            day_of_week: 'Monday',
            period_no: 1,
            class_id: 10,
            section_id: 1,
            subject_id: 5,
            subject_name: 'Mathematics',
            teacher_id: 12,
            teacher_name: 'Ms. Kavita Rao',
            start_time: '09:00',
            end_time: '09:45',
          },
        ],
      }),
    } as unknown as ReturnType<typeof TeacherQueries.useTeacherTimetableQuery>);

    vi.spyOn(TeacherQueries, 'useTeacherCatalogTreeQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        folderId: 0,
        folderName: 'Root',
        path: [],
        folders: [
          {
            id: 101,
            name: 'Class 6 Mathematics',
            parentFolderId: 0,
            owner: null,
            schoolId: 2,
            classId: 10,
            className: 'Class 6',
            sectionId: 1,
            teacherId: 12,
            thumbnailUrl: null,
            itemCount: null,
            createdBy: null,
          },
          {
            id: 999,
            name: 'Unassigned School Folder',
            parentFolderId: 0,
            owner: null,
            schoolId: 2,
            classId: 99,
            className: null,
            teacherId: null,
            thumbnailUrl: null,
            itemCount: null,
            createdBy: null,
          },
        ],
        videos: [],
        breadcrumbs: [],
        malformedError: null,
      },
    } as unknown as ReturnType<typeof TeacherQueries.useTeacherCatalogTreeQuery>);

    renderWithRouter(<TeacherDashboardPage />);
    expect(screen.getByText('Welcome, Ms. Kavita Rao')).toBeInTheDocument();
    expect(screen.getByText('Sunrise Academy')).toBeInTheDocument();
    expect(screen.queryByText('Staff Code: TCH042')).not.toBeInTheDocument();
    expect(screen.getByText('View Timetable')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /add video/i })).toBeInTheDocument();

    renderWithRouter(<TeacherClassesPage />);
    expect(screen.getByText('Class 6')).toBeInTheDocument();
    expect(screen.getByText('Section A')).toBeInTheDocument();

    renderWithRouter(
      <Routes>
        <Route path="/teacher/classes/:classId" element={<TeacherClassDetailsPage />} />
      </Routes>,
      ['/teacher/classes/999'],
    );
    expect(screen.getByText('Class Not Authorized')).toBeInTheDocument();

    renderWithRouter(<TeacherTimetablePage />);
    expect(screen.getByRole('heading', { name: 'My Timetable' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab', { name: 'Monday' })).toHaveLength(1);
    fireEvent.click(screen.getByRole('tab', { name: 'Tuesday' }));
    expect(screen.getAllByText('Free period').length).toBeGreaterThan(0);
    expect(screen.queryByText('Empty slot')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Weekly View' }));
    expect(screen.queryByRole('tab', { name: 'Monday' })).not.toBeInTheDocument();
    expect(screen.getAllByText(/Mathematics/).length).toBeGreaterThan(0);
  });

  it('renders TeacherStudentsUnavailablePage, TeacherContentPage (School vs Shared), and read-only TeacherProfilePage', () => {
    const logoutFn = vi.fn();
    mockTeacherAuth({ logout: logoutFn });
    vi.spyOn(TeacherQueries, 'useTeacherProfileQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: mockTeacherUser,
    } as unknown as ReturnType<typeof TeacherQueries.useTeacherProfileQuery>);

    vi.spyOn(TeacherQueries, 'useTeacherCatalogTreeQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        folderId: 0,
        folderName: 'Root',
        path: [],
        folders: [
          {
            id: 101,
            name: 'Class 6 Mathematics',
            parentFolderId: 0,
            owner: null,
            schoolId: 2,
            classId: 10,
            className: 'Class 6',
            sectionId: 1,
            teacherId: 12,
            thumbnailUrl: null,
            itemCount: null,
            createdBy: null,
          },
        ],
        videos: [],
        breadcrumbs: [],
        malformedError: null,
      },
    } as unknown as ReturnType<typeof TeacherQueries.useTeacherCatalogTreeQuery>);

    renderWithRouter(<TeacherStudentsUnavailablePage />);
    expect(screen.getByText('My Students Unavailable')).toBeInTheDocument();

    renderWithRouter(<TeacherContentPage />);
    expect(screen.getByText('Class 6 Mathematics')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Request deletion for Class 6 Mathematics' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Delete Class 6 Mathematics' }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Shared Library' }));
    expect(
      screen.getByText(/Shared Superadmin content is read-only for teachers/i),
    ).toBeInTheDocument();

    renderWithRouter(<TeacherProfilePage />);
    expect(screen.getByText('M.Sc., B.Ed.')).toBeInTheDocument();
    expect(screen.getByText('Class 6 — A')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /log out/i }));
    expect(logoutFn).toHaveBeenCalledTimes(1);
  });

  it('TEACHER-UI-001: blocks Add Video and excludes unassigned school folders when teacher has no authorized folders', () => {
    mockTeacherAuth({
      user: {
        ...mockTeacherUser,
        raw: {
          user_id: 42,
          teacher_id: 12,
          school_id: 2,
          name: 'Ms. Kavita Rao',
          assigned_classes: [],
        },
      },
    });
    vi.spyOn(TeacherQueries, 'useTeacherProfileQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: mockTeacherUser,
    } as unknown as ReturnType<typeof TeacherQueries.useTeacherProfileQuery>);
    vi.spyOn(TeacherQueries, 'useTeacherTimetableQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: parseTimetableResponse({
        school_id: 2,
        config: { num_periods: 0, same_for_all_days: 1 },
        periods: [],
        classes: [],
        sections: [],
        entries: [],
      }),
    } as unknown as ReturnType<typeof TeacherQueries.useTeacherTimetableQuery>);
    vi.spyOn(TeacherQueries, 'useTeacherCatalogTreeQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        folderId: 0,
        folderName: 'Root',
        path: [],
        folders: [
          {
            id: 500,
            name: 'Unowned School Folder',
            parentFolderId: 0,
            owner: null,
            schoolId: 2,
            classId: null,
            className: null,
            teacherId: null,
            thumbnailUrl: null,
            itemCount: null,
            createdBy: null,
          },
        ],
        videos: [],
        breadcrumbs: [],
        malformedError: null,
      },
    } as unknown as ReturnType<typeof TeacherQueries.useTeacherCatalogTreeQuery>);

    renderWithRouter(<TeacherDashboardPage />);
    expect(screen.getByText('No periods scheduled today')).toBeInTheDocument();
    expect(screen.getByText('Add Video Unavailable')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /add video/i })).not.toBeInTheDocument();
  });

  it('TEACHER-ASSIGNMENT-001: enforces strict class-section, removed-assignment, and cross-school isolation', () => {
    const identitySectionA = TeacherQueries.normalizeTeacherIdentity(
      mockTeacherUser,
      'teacher',
      2,
    )!;
    const baseFolder = {
      id: 101,
      name: 'Class 6 A Math',
      parentFolderId: 0,
      owner: null,
      schoolId: 2,
      classId: 10,
      className: 'Class 6',
      sectionId: 1,
      teacherId: 12,
      thumbnailUrl: null,
      itemCount: null,
      createdBy: null,
    };

    expect(TeacherQueries.isTeacherWritableFolder(baseFolder, identitySectionA)).toBe(true);
    expect(
      TeacherQueries.isTeacherWritableFolder({ ...baseFolder, sectionId: 2 }, identitySectionA),
    ).toBe(false);
    expect(
      TeacherQueries.isTeacherWritableFolder({ ...baseFolder, sectionId: null }, identitySectionA),
    ).toBe(false);
    expect(
      TeacherQueries.isTeacherWritableFolder({ ...baseFolder, schoolId: 99 }, identitySectionA),
    ).toBe(false);
    expect(
      TeacherQueries.isTeacherWritableFolder({ ...baseFolder, teacherId: 77 }, identitySectionA),
    ).toBe(false);

    const removedAssignmentIdentity = { ...identitySectionA, assignedClasses: [] };
    expect(TeacherQueries.isTeacherWritableFolder(baseFolder, removedAssignmentIdentity)).toBe(
      false,
    );

    mockTeacherAuth({
      user: {
        ...mockTeacherUser,
        raw: {
          user_id: 42,
          teacher_id: 12,
          school_id: 2,
          name: 'Ms. Kavita Rao',
          assigned_classes: [],
        },
      },
    });
    vi.spyOn(TeacherQueries, 'useTeacherProfileQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: mockTeacherUser,
    } as unknown as ReturnType<typeof TeacherQueries.useTeacherProfileQuery>);
    vi.spyOn(TeacherQueries, 'useTeacherTimetableQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: parseTimetableResponse({
        school_id: 2,
        config: { num_periods: 1, same_for_all_days: 1 },
        periods: [{ period_no: 1 }],
        classes: [{ id: 10, class_name: 'Class 6' }],
        sections: [{ id: 1, name: 'A', class_id: 10 }],
        entries: [],
      }),
    } as unknown as ReturnType<typeof TeacherQueries.useTeacherTimetableQuery>);

    renderWithRouter(<TeacherClassesPage />);
    expect(screen.getByText('No classes assigned')).toBeInTheDocument();
  });

  it('TEACHER-UI-003: hides redundant numeric className subtitles in TeacherContentPage Grid and List views', () => {
    mockTeacherAuth();
    vi.spyOn(TeacherQueries, 'useTeacherProfileQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: mockTeacherUser,
    } as unknown as ReturnType<typeof TeacherQueries.useTeacherProfileQuery>);

    vi.spyOn(TeacherQueries, 'useTeacherCatalogTreeQuery').mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        folderId: 0,
        breadcrumbs: [],
        malformedError: null,
        folders: [
          {
            id: 1,
            name: 'Class 1',
            parentFolderId: 0,
            owner: 'Superadmin',
            schoolId: null,
            classId: 1,
            className: '1',
            sectionId: null,
            teacherId: null,
            thumbnailUrl: null,
            itemCount: null,
            createdBy: null,
          },
          {
            id: 101,
            name: 'Class 6 Mathematics',
            parentFolderId: 0,
            owner: null,
            schoolId: 2,
            classId: 10,
            className: '10',
            sectionId: 1,
            teacherId: 12,
            thumbnailUrl: null,
            itemCount: null,
            createdBy: null,
          },
        ],
        videos: [],
      },
    } as unknown as ReturnType<typeof TeacherQueries.useTeacherCatalogTreeQuery>);

    renderWithRouter(<TeacherContentPage />);
    expect(screen.getByText('Class 6 Mathematics')).toBeInTheDocument();
    expect(screen.queryByText('10')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'List view' }));
    expect(screen.getByText('Class 6 Mathematics')).toBeInTheDocument();
    expect(screen.queryByText('10')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Shared Library' }));
    expect(screen.getByText('Class 1')).toBeInTheDocument();
    expect(screen.queryByText('1')).not.toBeInTheDocument();
  });
});
