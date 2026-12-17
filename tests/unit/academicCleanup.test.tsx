import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getOperationalNavItems } from '@/app/config/navigation';
import * as AuthModule from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import AdminRoutes from '@/features/admin/AdminRoutes';
import { TeacherManagementPage } from '@/features/admin/teachers/TeacherManagementPage';
import * as TeacherQueriesModule from '@/features/admin/teachers/useTeacherQueries';

describe('ACADEMIC-UI-001: Removed Subject Management & Simplified Teacher Directory', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('excludes /admin/subjects from School Admin operational navigation', () => {
    const adminNav = getOperationalNavItems('admin');
    expect(
      adminNav.some((item) => item.to === '/admin/subjects' || item.id === 'admin-subjects'),
    ).toBe(false);
  });

  it('redirects /admin/subjects to /admin/dashboard in AdminRoutes', () => {
    vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
      status: 'AUTHENTICATED',
      isAuthenticated: true,
      role: 'admin',
      userId: 10,
      schoolId: 2,
      user: {
        id: 10,
        role: 'admin',
        name: 'School Admin',
        username: 'admin2',
        admId: null,
        schoolId: 2,
        raw: {},
      },
      roleChoices: [],
      schoolContext: { activeSchoolId: 2, isImpersonating: false },
      authError: null,
      login: vi.fn(),
      selectRole: vi.fn(),
      cancelRoleSelection: vi.fn(),
      logout: vi.fn(),
      verifySession: vi.fn(),
      getCurrentUser: vi.fn(),
      setSuperadminSchoolContext: vi.fn(),
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <ThemeProvider>
          <ToastProvider>
            <MemoryRouter initialEntries={['/admin/subjects']}>
              <Routes>
                <Route path="/admin/*" element={<AdminRoutes />} />
              </Routes>
            </MemoryRouter>
          </ToastProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    expect(screen.queryByRole('heading', { name: /^subjects$/i })).not.toBeInTheDocument();
  });

  it('renders TeacherManagementPage without subject filter or subject column', () => {
    vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
      status: 'AUTHENTICATED',
      isAuthenticated: true,
      role: 'admin',
      userId: 10,
      schoolId: 2,
      user: {
        id: 10,
        role: 'admin',
        name: 'School Admin',
        username: 'admin2',
        admId: null,
        schoolId: 2,
        raw: {},
      },
      roleChoices: [],
      schoolContext: { activeSchoolId: 2, isImpersonating: false },
      authError: null,
      login: vi.fn(),
      selectRole: vi.fn(),
      cancelRoleSelection: vi.fn(),
      logout: vi.fn(),
      verifySession: vi.fn(),
      getCurrentUser: vi.fn(),
      setSuperadminSchoolContext: vi.fn(),
    });

    vi.spyOn(TeacherQueriesModule, 'useTeacherManagementQueries').mockReturnValue({
      schoolId: 2,
      scope: { role: 'admin', userId: 10, schoolId: 2 },
      teachersQuery: {
        data: {
          teachers: [
            {
              id: 1,
              name: 'Ms. Rao',
              sctId: 'SCT01',
              sctNumber: '01',
              subjectId: 3,
              subjectName: 'Physics',
              qualification: 'M.Sc.',
            },
          ],
          subjects: [{ id: 3, name: 'Physics' }],
          nextSctId: 'SCT02',
        },
        isLoading: false,
        isError: false,
        isFetching: false,
        error: null,
        refetch: vi.fn(),
      } as unknown as ReturnType<
        typeof TeacherQueriesModule.useTeacherManagementQueries
      >['teachersQuery'],
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <ToastProvider>
          <TeacherManagementPage />
        </ToastProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText('Ms. Rao')).toBeInTheDocument();
    expect(screen.queryByLabelText(/filter by subject/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: /^subject$/i })).not.toBeInTheDocument();
  });
});
