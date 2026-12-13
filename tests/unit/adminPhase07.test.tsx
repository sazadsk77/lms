import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/client/errorNormalizer';
import {
  parseAdminClassesResponse,
  parseAdminDeleteRequestsResponse,
  parseAdminSectionsResponse,
  parseAdminStudentsResponse,
  parseAdminTeachersResponse,
} from '@/api/contracts/admin';
import { createAppQueryClient } from '@/app/config/queryClient';
import { queryKeys } from '@/app/config/queryKeys';
import { AppProviders } from '@/app/providers/AppProviders';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppRoutes } from '@/app/router/routes';
import { ToastProvider } from '@/components/ui/Feedback';
import { AdminDashboardPage } from '@/features/admin/AdminDashboardPage';

const mockGetStudents = vi.fn();
const mockGetTeachers = vi.fn();
const mockGetClasses = vi.fn();
const mockGetSections = vi.fn();
const mockGetDeleteRequests = vi.fn();
const mockGetContentGroups = vi.fn();

vi.mock('@/api/services/adminService', () => ({
  adminService: {
    getStudents: (...args: unknown[]) => mockGetStudents(...args),
    getTeachers: (...args: unknown[]) => mockGetTeachers(...args),
    getClasses: (...args: unknown[]) => mockGetClasses(...args),
    getSections: (...args: unknown[]) => mockGetSections(...args),
    getDeleteRequests: (...args: unknown[]) => mockGetDeleteRequests(...args),
    getContentGroups: (...args: unknown[]) => mockGetContentGroups(...args),
  },
}));

function renderAdminDashboard(schoolId: number | null = 4) {
  const qc = createAppQueryClient();
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <AuthProvider value={{ isAuthenticated: true, role: 'admin', userId: 2, schoolId }}>
            <MemoryRouter>
              <AdminDashboardPage />
            </MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('Phase 07 Admin contracts', () => {
  it('normalizes students, teachers, classes, sections, and delete requests safely', () => {
    const stu = parseAdminStudentsResponse({
      students: [
        {
          student_id: 1,
          name: 'Aarav',
          adm_id: 'ADM101',
          class_name: 'Grade 6',
          section_name: 'A',
        },
      ],
    });
    expect(stu.totalStudents).toBe(1);
    expect(stu.students[0]?.admId).toBe('ADM101');

    const paginatedStu = parseAdminStudentsResponse({ students: [], has_more: true });
    expect(paginatedStu.totalStudents).toBeNull();

    const tchr = parseAdminTeachersResponse({
      teachers: [{ teacher_id: 2, name: 'Ms. Rao', sct_id: 'SCT01', subject_name: 'Science' }],
    });
    expect(tchr.totalTeachers).toBe(1);

    const cls = parseAdminClassesResponse({
      classes: [{ class_id: 3, class_name: 'Grade 6', medium: 'english', sections: [{}, {}] }],
    });
    expect(cls.totalClasses).toBe(1);
    expect(cls.classes[0]?.sectionCount).toBe(2);

    const sec = parseAdminSectionsResponse({
      sections: [{ section_id: 4, name: 'A', class_name: 'Grade 6', student_strength: 32 }],
    });
    expect(sec.totalSections).toBe(1);

    const del = parseAdminDeleteRequestsResponse({
      requests: [
        { request_id: 9, folder_name: 'Old Unit', teacher_name: 'Ms. Rao', status: 'pending' },
      ],
    });
    expect(del.pendingCount).toBe(1);
  });

  it('scopes admin query keys by role, userId, and schoolId', () => {
    const k1 = queryKeys.scoped({ role: 'admin', userId: 2, schoolId: 4 }, 'admin-students');
    const k2 = queryKeys.scoped({ role: 'admin', userId: 2, schoolId: 5 }, 'admin-students');
    expect(k1).not.toEqual(k2);
  });
});

describe('Phase 07 AdminDashboardPage & Security', () => {
  it('renders school identity, academic previews, and tolerates partial API failures', async () => {
    mockGetStudents.mockRejectedValueOnce(new ApiError('Students forbidden', 'FORBIDDEN', 403));
    mockGetTeachers.mockResolvedValueOnce({
      totalTeachers: 1,
      teachers: [
        { id: 1, name: 'Mr. Verma', sctId: 'SCT10', subjectName: 'Math', qualification: 'M.Sc' },
      ],
    });
    mockGetClasses.mockResolvedValueOnce({
      totalClasses: 1,
      classes: [{ id: 1, className: 'Grade 8', medium: 'english', sectionCount: 2 }],
    });
    mockGetSections.mockResolvedValueOnce({
      totalSections: 1,
      sections: [
        { id: 1, name: 'A', className: 'Grade 8', teacherName: 'Mr. Verma', studentStrength: 28 },
      ],
    });
    mockGetDeleteRequests.mockResolvedValueOnce({
      pendingCount: 1,
      requests: [
        {
          id: 7,
          folderName: 'Archive Folder',
          teacherName: 'Mr. Verma',
          reason: 'Duplicate',
          status: 'pending',
        },
      ],
    });
    mockGetContentGroups.mockResolvedValueOnce({
      groups: [
        {
          key: 's4',
          name: 'School 4 Content',
          owner: 'School 4',
          ownerType: 'School',
          schoolId: 4,
          folderCount: null,
          videoCount: null,
        },
      ],
    });

    renderAdminDashboard(4);

    expect(await screen.findByText('School #4')).toBeInTheDocument();
    expect(await screen.findByText('Students forbidden')).toBeInTheDocument();
    expect(await screen.findByText('Mr. Verma')).toBeInTheDocument();
    expect(await screen.findByText('Grade 8')).toBeInTheDocument();
    expect(await screen.findByText('Archive Folder')).toBeInTheDocument();
    expect(await screen.findByText('School 4 Content')).toBeInTheDocument();
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
  });

  it('fails safely without running queries when schoolId is missing', () => {
    mockGetStudents.mockClear();
    renderAdminDashboard(null);
    expect(screen.getByText('School context unavailable')).toBeInTheDocument();
    expect(mockGetStudents).not.toHaveBeenCalled();
  });

  it('denies Superadmin and student roles from /admin/dashboard', () => {
    const { unmount } = render(
      <AppProviders
        authOverride={{ isAuthenticated: true, role: 'Superadmin', userId: 1, schoolId: null }}
      >
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(screen.getByRole('heading', { name: /access denied/i })).toBeInTheDocument();
    unmount();

    render(
      <AppProviders
        authOverride={{ isAuthenticated: true, role: 'student', userId: 5, schoolId: 1 }}
      >
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(screen.getByRole('heading', { name: /access denied/i })).toBeInTheDocument();
  });
});
