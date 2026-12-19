import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/client/errorNormalizer';
import { parseContentGroupsResponse, parseSchoolsResponse } from '@/api/contracts/superadmin';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AppProviders } from '@/app/providers/AppProviders';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppRoutes } from '@/app/router/routes';
import { ToastProvider } from '@/components/ui/Feedback';
import { SuperadminDashboardPage } from '@/features/superadmin/SuperadminDashboardPage';

const mockGetSchools = vi.fn();
const mockGetContentGroups = vi.fn();

vi.mock('@/api/services/superadminService', () => ({
  superadminService: {
    getSchools: (...args: unknown[]) => mockGetSchools(...args),
    getContentGroups: (...args: unknown[]) => mockGetContentGroups(...args),
  },
}));

function renderSuperadminDashboard() {
  const qc = createAppQueryClient();
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <AuthProvider
            value={{ isAuthenticated: true, role: 'Superadmin', userId: 1, schoolId: null }}
          >
            <MemoryRouter>
              <SuperadminDashboardPage />
            </MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('Phase 05 Superadmin contracts', () => {
  it('parses schools list and handles missing optional fields and pagination safely', () => {
    const complete = parseSchoolsResponse({
      schools: [{ school_id: 1, school_name: 'Alpha Public School', shortcode: 'APS' }],
    });
    expect(complete.totalSchools).toBe(1);
    expect(complete.schools[0]?.managedBy).toBeNull();

    const paginated = parseSchoolsResponse({
      schools: [{ school_id: 2, school_name: 'Beta Academy' }],
      has_more: true,
    });
    expect(paginated.totalSchools).toBeNull();
  });

  it('parses content groups without inventing missing folder/video counts', () => {
    const res = parseContentGroupsResponse({
      groups: [
        { id: 1, name: 'Master Library', owner: 'Superadmin' },
        { id: 2, school_id: 5, school_name: 'Alpha School', folder_count: 4 },
      ],
    });
    expect(res.groups).toHaveLength(2);
    expect(res.groups[0]?.ownerType).toBe('Superadmin');
    expect(res.groups[0]?.folderCount).toBeNull();
    expect(res.groups[1]?.ownerType).toBe('School');
    expect(res.groups[1]?.folderCount).toBe(4);
    expect(res.groups[1]?.videoCount).toBeNull();
  });
});

describe('Phase 05 SuperadminDashboardPage & Security', () => {
  it('renders school count, content groups, school directory, and supports context switching', async () => {
    const user = userEvent.setup();
    mockGetSchools.mockResolvedValue({
      totalSchools: 2,
      schools: [
        {
          id: 10,
          schoolName: 'Sunrise High',
          shortcode: 'SHS',
          managedBy: 'Principal Rao',
          mobileNo: '9876543210',
          address: null,
          includeSuperadminContent: true,
          studentCount: null,
          teacherCount: null,
        },
        {
          id: 20,
          schoolName: 'Valley School',
          shortcode: 'VLY',
          managedBy: null,
          mobileNo: null,
          address: null,
          includeSuperadminContent: false,
          studentCount: null,
          teacherCount: null,
        },
      ],
    });
    mockGetContentGroups.mockResolvedValue({
      groups: [
        {
          key: 'master',
          name: 'Superadmin Master Library',
          owner: 'Superadmin',
          ownerType: 'Superadmin',
          schoolId: null,
          folderCount: null,
          videoCount: null,
        },
      ],
    });

    renderSuperadminDashboard();

    expect(await screen.findByText('Sunrise High')).toBeInTheDocument();
    expect(screen.getByText('Valley School')).toBeInTheDocument();
    expect(screen.getByText('Superadmin Master Library')).toBeInTheDocument();

    const select = screen.getByLabelText('School Context');
    await user.selectOptions(select, '10');

    await waitFor(() =>
      expect(mockGetContentGroups).toHaveBeenLastCalledWith(
        { schoolId: 10 },
        expect.any(AbortSignal),
      ),
    );
  });

  it('renders empty and API error states cleanly', async () => {
    mockGetSchools.mockRejectedValueOnce(new ApiError('Schools service failed', 'FORBIDDEN', 403));
    mockGetContentGroups.mockResolvedValueOnce({ groups: [] });

    renderSuperadminDashboard();

    expect(await screen.findByText('Schools service failed')).toBeInTheDocument();
    expect(await screen.findByText('No content sources available')).toBeInTheDocument();
  });

  it('denies non-Superadmin roles from accessing /superadmin/dashboard', () => {
    render(
      <AppProviders
        authOverride={{ isAuthenticated: true, role: 'student', userId: 5, schoolId: 1 }}
      >
        <MemoryRouter initialEntries={['/superadmin/dashboard']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(screen.getByRole('heading', { name: /access denied/i })).toBeInTheDocument();
  });
});
