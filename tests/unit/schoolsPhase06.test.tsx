import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosHeaders, type AxiosAdapter } from 'axios';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from '@/api/client/axiosClient';
import { parseSchoolDetailResponse } from '@/api/contracts/superadmin';
import { createSuperadminService } from '@/api/services/superadminService';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AppProviders } from '@/app/providers/AppProviders';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppRoutes } from '@/app/router/routes';
import { ToastProvider } from '@/components/ui/Feedback';
import { SchoolsManagementPage } from '@/features/superadmin/SchoolsManagementPage';

const mockGetSchools = vi.fn();
const mockGetSchoolById = vi.fn();
const mockOnboardSchool = vi.fn();
const mockUpdateSchool = vi.fn();
const mockResetPassword = vi.fn();
const mockUpdateSharedContent = vi.fn();
const mockGetContentGroups = vi.fn();

vi.mock('@/api/services/superadminService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/services/superadminService')>();
  return {
    ...actual,
    superadminService: {
      getSchools: (...args: unknown[]) => mockGetSchools(...args),
      getSchoolById: (...args: unknown[]) => mockGetSchoolById(...args),
      onboardSchool: (...args: unknown[]) => mockOnboardSchool(...args),
      updateSchool: (...args: unknown[]) => mockUpdateSchool(...args),
      resetSchoolAdminPassword: (...args: unknown[]) => mockResetPassword(...args),
      updateSharedContent: (...args: unknown[]) => mockUpdateSharedContent(...args),
      getContentGroups: (...args: unknown[]) => mockGetContentGroups(...args),
    },
  };
});

function renderSchoolsPage() {
  const qc = createAppQueryClient();
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <AuthProvider
            value={{ isAuthenticated: true, role: 'Superadmin', userId: 1, schoolId: null }}
          >
            <MemoryRouter>
              <SchoolsManagementPage />
            </MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('Phase 06 School contracts & service payloads', () => {
  it('normalizes school detail response and handles missing optional fields', () => {
    const detail = parseSchoolDetailResponse({
      school: { school_id: 7, school_name: 'Oakridge Academy', include_superadmin_content: 1 },
    });
    expect(detail?.id).toBe(7);
    expect(detail?.schoolName).toBe('Oakridge Academy');
    expect(detail?.includeSuperadminContent).toBe(true);
    expect(detail?.address).toBeNull();
  });

  it('sends exact POST and PUT payloads and rejects HTTP 200 business failures', async () => {
    const requests: Array<{ method?: string | undefined; data?: unknown }> = [];
    const adapter: AxiosAdapter = async (config) => {
      requests.push({ method: config.method, data: JSON.parse(String(config.data)) });
      return {
        data: { success: true, school_id: 99 },
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      };
    };

    const client = createApiClient({ baseUrl: 'https://lms.childinfo.in/lms_v3' });
    client.defaults.adapter = adapter;
    const svc = createSuperadminService(client);

    await svc.onboardSchool({
      school_name: 'New School',
      shortcode: 'NSC',
      managed_by: 'Admin A',
      mobile_no: '9000000001',
      address: '123 Main Rd',
      include_superadmin_content: 1,
    });
    expect(requests[0]?.method).toBe('post');
    expect(requests[0]?.data).toEqual({
      school_name: 'New School',
      shortcode: 'NSC',
      managed_by: 'Admin A',
      mobile_no: '9000000001',
      address: '123 Main Rd',
      include_superadmin_content: 1,
    });

    await svc.updateSchool({ school_id: 99, school_name: 'Renamed School' });
    expect(requests[1]?.data).toEqual({ school_id: 99, school_name: 'Renamed School' });

    await svc.resetSchoolAdminPassword({ school_id: 99, new_password: 'NewSecret1!' });
    expect(requests[2]?.data).toEqual({ school_id: 99, new_password: 'NewSecret1!' });

    await svc.updateSharedContent({ school_id: 99, include_superadmin_content: 0 });
    expect(requests[3]?.data).toEqual({ school_id: 99, include_superadmin_content: 0 });

    client.defaults.adapter = async (config) => ({
      data: { Success: false, message: 'Duplicate shortcode' },
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
    });
    await expect(
      svc.onboardSchool({
        school_name: 'Dup',
        shortcode: 'NSC',
        managed_by: 'A',
        mobile_no: '9000000002',
        address: 'Addr',
      }),
    ).rejects.toMatchObject({ code: 'BUSINESS_ERROR', message: 'Duplicate shortcode' });
  });
});

describe('Phase 06 SchoolsManagementPage UI & Security', () => {
  it('supports onboarding validation, submission, details, edit, password reset, and shared content', async () => {
    const user = userEvent.setup();
    const school = {
      id: 1,
      schoolName: 'Alpha School',
      shortcode: 'ALP',
      managedBy: 'Dr. Roy',
      mobileNo: '9111111111',
      address: '10 Park Ave',
      includeSuperadminContent: true,
      studentCount: null,
      teacherCount: null,
    };

    mockGetSchools.mockResolvedValue({ totalSchools: 1, schools: [school] });
    mockGetSchoolById.mockResolvedValue(school);
    mockOnboardSchool.mockResolvedValue({ success: true, school_id: 2 });
    mockUpdateSchool.mockResolvedValue({ success: true });
    mockResetPassword.mockResolvedValue({ success: true });
    mockUpdateSharedContent.mockResolvedValue({ success: true });

    renderSchoolsPage();
    expect(await screen.findByText('Alpha School')).toBeInTheDocument();

    // Onboarding validation & submission
    await user.click(screen.getByRole('button', { name: /add school/i }));
    const onboardDialog = await screen.findByRole('dialog', { name: /onboard new school/i });
    await user.click(within(onboardDialog).getByRole('button', { name: /onboard school/i }));
    expect(await within(onboardDialog).findByText('School name is required')).toBeInTheDocument();

    await user.type(within(onboardDialog).getByLabelText(/school name/i), 'Beta School');
    await user.type(within(onboardDialog).getByLabelText(/shortcode/i), 'BET');
    await user.type(within(onboardDialog).getByLabelText(/address/i), '20 Lake St');
    await user.type(within(onboardDialog).getByLabelText(/managed by/i), 'Ms. Sen');
    await user.type(
      within(onboardDialog).getByLabelText(/registered mobile number/i),
      '9222222222',
    );
    await user.click(within(onboardDialog).getByRole('button', { name: /onboard school/i }));

    await waitFor(() => expect(mockOnboardSchool).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /onboard new school/i })).not.toBeInTheDocument(),
    );

    // Details view
    await user.click(screen.getByRole('button', { name: 'View details for Alpha School' }));
    const detailDialog = await screen.findByRole('dialog', { name: /alpha school/i });
    expect(await within(detailDialog).findByText('10 Park Ave')).toBeInTheDocument();
    await user.click(within(detailDialog).getByRole('button', { name: 'Close dialog' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /alpha school/i })).not.toBeInTheDocument(),
    );

    // Edit school
    await user.click(screen.getByRole('button', { name: 'Edit Alpha School' }));
    const editDialog = await screen.findByRole('dialog', { name: /edit alpha school/i });
    const editName = within(editDialog).getByLabelText(/school name/i);
    await user.clear(editName);
    await user.type(editName, 'Alpha Updated');
    await user.click(within(editDialog).getByRole('button', { name: /save changes/i }));
    await waitFor(() =>
      expect(mockUpdateSchool).toHaveBeenCalledWith(
        expect.objectContaining({ school_id: 1, school_name: 'Alpha Updated' }),
      ),
    );

    // Password reset with confirmation & cleanup
    await user.click(screen.getByRole('button', { name: 'Reset admin password for Alpha School' }));
    const resetBtn = await screen.findByRole('button', { name: /reset password/i });
    expect(resetBtn).toBeDisabled();
    await user.type(screen.getByLabelText(/new administrator password/i), 'StrongPass9!');
    await user.click(screen.getByLabelText(/i confirm resetting/i));
    expect(resetBtn).toBeEnabled();
    await user.click(resetBtn);
    await waitFor(() =>
      expect(mockResetPassword).toHaveBeenCalledWith({
        school_id: 1,
        new_password: 'StrongPass9!',
      }),
    );

    // Shared content toggle
    await user.click(
      screen.getByRole('button', { name: 'Configure shared content for Alpha School' }),
    );
    await user.click(await screen.findByRole('switch'));
    await user.click(screen.getByRole('button', { name: /save configuration/i }));
    await waitFor(() =>
      expect(mockUpdateSharedContent).toHaveBeenCalledWith({
        school_id: 1,
        include_superadmin_content: 0,
      }),
    );
  });

  it('denies non-Superadmin roles from accessing /superadmin/schools', () => {
    render(
      <AppProviders authOverride={{ isAuthenticated: true, role: 'admin', userId: 2, schoolId: 1 }}>
        <MemoryRouter initialEntries={['/superadmin/schools']}>
          <AppRoutes />
        </MemoryRouter>
      </AppProviders>,
    );
    expect(screen.getByRole('heading', { name: /access denied/i })).toBeInTheDocument();
  });
});
