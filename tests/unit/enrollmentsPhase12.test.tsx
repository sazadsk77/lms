import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, normalizeApiError } from '@/api/client/errorNormalizer';
import { parseAccessValidationResponse } from '@/api/contracts/access';
import {
  parseFolderAccessResponse,
  parseListEnrollmentsResponse,
  parseListStudentsResponse,
} from '@/api/contracts/enrollments';
import { createAccessService } from '@/api/services/accessService';
import { createEnrollmentService } from '@/api/services/enrollmentService';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import { AdminEnrollmentsPage } from '@/features/admin/AdminEnrollmentsPage';

const mockListStudents = vi.fn();
const mockListEnrollments = vi.fn();
const mockGetFolderAccess = vi.fn();
const mockGrantStudentAccess = vi.fn();
const mockAssignFolderAccess = vi.fn();
const mockListAllFolders = vi.fn();
const mockGetCreateFolderMeta = vi.fn();

vi.mock('@/api/services/enrollmentService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/services/enrollmentService')>();
  return {
    ...actual,
    enrollmentService: {
      listStudents: (...args: unknown[]) => mockListStudents(...args),
      listEnrollments: (...args: unknown[]) => mockListEnrollments(...args),
      getFolderAccess: (...args: unknown[]) => mockGetFolderAccess(...args),
    },
  };
});

vi.mock('@/api/services/accessService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/services/accessService')>();
  return {
    ...actual,
    accessService: {
      grantStudentAccess: (...args: unknown[]) => mockGrantStudentAccess(...args),
      assignFolderAccess: (...args: unknown[]) => mockAssignFolderAccess(...args),
      validateAccessGet: vi.fn(),
      validateAccessPost: vi.fn(),
    },
  };
});

vi.mock('@/api/services/academicService', () => ({
  academicService: {
    getClasses: vi.fn().mockResolvedValue({ classes: [], totalClasses: 0 }),
    getSections: vi
      .fn()
      .mockResolvedValue({ sections: [], classes: [], teachers: [], totalSections: 0 }),
  },
}));

vi.mock('@/api/services/catalogService', () => ({
  catalogService: {
    listAllFolders: (...args: unknown[]) => mockListAllFolders(...args),
    getCreateFolderMeta: (...args: unknown[]) => mockGetCreateFolderMeta(...args),
    listClasses: vi.fn().mockResolvedValue([]),
    getTree: vi.fn().mockResolvedValue({
      folderId: 0,
      folders: [],
      videos: [],
      breadcrumbs: [],
      malformedError: null,
    }),
  },
}));

function renderEnrollments(schoolId: number | null = 2, route = '/admin/enrollments') {
  const qc = createAppQueryClient();
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <AuthProvider value={{ isAuthenticated: true, role: 'admin', userId: 10, schoolId }}>
            <MemoryRouter initialEntries={[route]}>
              <AdminEnrollmentsPage />
            </MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('Phase 12 Enrollment & Access contracts + fail-closed validation', () => {
  it('normalizes students with leading zeros, deduplicates IDs, and flags incomplete lists', () => {
    const res = parseListStudentsResponse({
      students: [
        {
          student_id: 101,
          name: 'Aarav',
          adm_id: '00123',
          adm_number: '0045',
          class_name: 'Grade 6',
        },
        { student_id: 101, name: 'Aarav Dup', adm_id: '00123' },
      ],
      has_more: true,
    });
    expect(res.students).toHaveLength(1);
    expect(res.students[0]?.admId).toBe('00123');
    expect(res.students[0]?.admNumber).toBe('0045');
    expect(res.isIncomplete).toBe(true);
    expect(res.totalStudents).toBeNull();

    const enr = parseListEnrollmentsResponse({
      enrollments: [
        { id: 1, student_id: 101, student_name: 'Aarav', folder_id: 10, folder_name: 'Math' },
      ],
    });
    expect(enr.enrollments[0]?.folderName).toBe('Math');

    const fa = parseFolderAccessResponse({
      students: [
        { student_id: 101, name: 'Aarav', has_access: true, access_type: 'explicit' },
        { student_id: 102, name: 'Diya', has_access: true, access_type: 'implicit' },
      ],
    });
    expect(fa.items[0]?.accessSource).toBe('explicit');
    expect(fa.items[1]?.accessSource).toBe('implicit');
  });

  it('enforces fail-closed access validation on malformed, denied, and network error responses', async () => {
    expect(parseAccessValidationResponse({ allowed: true }).allowed).toBe(true);
    expect(parseAccessValidationResponse({ allowed: false }).allowed).toBe(false);
    expect(parseAccessValidationResponse({ status: 'unknown' }).allowed).toBe(false);
    expect(parseAccessValidationResponse('corrupt').allowed).toBe(false);

    const fakeClient = {
      get: vi
        .fn()
        .mockRejectedValueOnce(new Error('Network down'))
        .mockResolvedValueOnce({ data: { allowed: true } }),
      post: vi.fn().mockRejectedValueOnce(new Error('Forbidden 403')),
    } as unknown as Parameters<typeof createAccessService>[0];

    const svc = createAccessService(fakeClient);
    expect((await svc.validateAccessGet({ student_id: 1, folder_id: 10 })).allowed).toBe(false);
    expect((await svc.validateAccessGet({ student_id: 1, folder_id: 10 })).allowed).toBe(true);
    expect((await svc.validateAccessPost({ student_id: 1, folder_id: 10 })).allowed).toBe(false);
  });

  it('handles BUG-002 structured permission formats, contradictory flags, and error distinction', async () => {
    expect(parseAccessValidationResponse({ success: true, message: 'Permission granted' })).toEqual(
      {
        allowed: true,
        reason: 'Permission granted',
      },
    );
    expect(parseAccessValidationResponse({ Success: true, message: 'Permission granted' })).toEqual(
      {
        allowed: true,
        reason: 'Permission granted',
      },
    );
    expect(parseAccessValidationResponse({ allowed: 1 }).allowed).toBe(true);
    expect(parseAccessValidationResponse({ data: { has_access: 1 } }).allowed).toBe(true);

    // Contradictory flags and message-only responses must fail closed
    expect(parseAccessValidationResponse({ allowed: false, success: true }).allowed).toBe(false);
    expect(parseAccessValidationResponse({ message: 'Permission granted' }).allowed).toBe(false);

    const fakeClient = {
      get: vi
        .fn()
        .mockRejectedValueOnce(new Error('Network down'))
        .mockRejectedValueOnce({
          isAxiosError: true,
          message: 'Request failed with status code 403',
          response: { status: 403, data: { message: 'Forbidden' } },
        }),
      post: vi.fn(),
    } as unknown as Parameters<typeof createAccessService>[0];

    const svc = createAccessService(fakeClient);
    const networkErr = await svc.validateAccessGet({ student_id: 1, folder_id: 10 });
    expect(networkErr.allowed).toBe(false);
    expect(networkErr.isError).toBe(true);

    const forbiddenErr = await svc.validateAccessGet({ student_id: 1, folder_id: 10 });
    expect(forbiddenErr.allowed).toBe(false);
    expect(forbiddenErr.isError).toBe(false);
  });
});

describe('Phase 12 AdminEnrollmentsPage UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListStudents.mockResolvedValue({
      students: [
        {
          id: 101,
          name: 'Aarav Sharma',
          admId: '00123',
          admNumber: '0045',
          classId: 1,
          className: 'Grade 6',
          sectionId: 11,
          sectionName: 'A',
          schoolId: 2,
        },
        {
          id: 102,
          name: 'Diya Nair',
          admId: '00124',
          admNumber: '0046',
          classId: 1,
          className: 'Grade 6',
          sectionId: 11,
          sectionName: 'A',
          schoolId: 2,
        },
      ],
      totalStudents: 2,
      isIncomplete: false,
    });
    mockListEnrollments.mockResolvedValue({
      enrollments: [
        {
          id: 500,
          studentId: 101,
          studentName: 'Aarav Sharma',
          admId: '00123',
          folderId: 10,
          folderName: 'Extra Math',
          schoolId: 2,
          owner: 'School #2',
          accessType: 'explicit',
          status: null,
          assignedAt: null,
        },
      ],
      totalEnrollments: 1,
    });
    mockGetFolderAccess.mockResolvedValue({
      items: [
        {
          studentId: 101,
          studentName: 'Aarav Sharma',
          admId: '00123',
          className: 'Grade 6',
          sectionName: 'A',
          folderId: 10,
          folderName: 'Extra Math',
          hasAccess: true,
          accessSource: 'explicit',
        },
      ],
      totalItems: 1,
    });
    mockListAllFolders.mockResolvedValue({
      folders: [
        {
          id: 10,
          name: 'Extra Math',
          parentFolderId: null,
          fullPath: 'Extra Math',
          owner: 'School #2',
          schoolId: 2,
        },
        {
          id: 99,
          name: 'Other School',
          parentFolderId: null,
          fullPath: 'Other School',
          owner: 'School #9',
          schoolId: 9,
        },
      ],
      hasCycle: false,
    });
    mockGetCreateFolderMeta.mockResolvedValue({ classes: [], teachers: [] });
  });

  it('blocks enrollment management when schoolId is missing', () => {
    renderEnrollments(null);
    expect(screen.getByText(/school context missing/i)).toBeInTheDocument();
    expect(mockListEnrollments).not.toHaveBeenCalled();
  });

  it('prevents cross-school folders, blocks duplicate assignments, and grants Student_access after confirmation', async () => {
    const user = userEvent.setup();
    mockGrantStudentAccess.mockRejectedValueOnce(
      new ApiError('Permission denied', 'FORBIDDEN', 403),
    );
    mockGrantStudentAccess.mockResolvedValueOnce({ success: true });

    renderEnrollments(2);
    await user.click(screen.getByRole('tab', { name: /individual access/i }));
    await screen.findByRole('cell', { name: 'Extra Math' });

    await user.click(screen.getByRole('button', { name: /assign access/i }));
    const dialog = within(await screen.findByRole('dialog'));
    await dialog.findByRole('option', { name: 'Extra Math' });

    // Cross-school folder (schoolId=9) is excluded
    expect(dialog.queryByRole('option', { name: 'Other School' })).not.toBeInTheDocument();

    // Existing (101, 10) triggers duplicate warning and disables submit
    await user.selectOptions(dialog.getByLabelText(/authorized folder/i), '10');
    await user.selectOptions(dialog.getByRole('combobox', { name: /student/i }), '101');
    expect(dialog.getByText(/already enrolled/i)).toBeInTheDocument();
    expect(dialog.getByRole('button', { name: /review assignment/i })).toBeDisabled();

    // Selecting Diya Nair (102) enables confirmation + submission
    await user.selectOptions(dialog.getByRole('combobox', { name: /student/i }), '102');
    await user.click(dialog.getByRole('button', { name: /review assignment/i }));
    await user.click(dialog.getByRole('button', { name: /confirm grant access/i }));
    expect(await dialog.findByText(/permission denied/i)).toBeInTheDocument();

    await user.click(dialog.getByRole('button', { name: /review assignment/i }));
    await user.click(dialog.getByRole('button', { name: /confirm grant access/i }));
    await waitFor(() => {
      expect(mockGrantStudentAccess).toHaveBeenLastCalledWith({ student_id: 102, folder_id: 10 });
    });
  });

  it('sends action=list_students on getFolderAccess, unwraps nested envelopes, and isolates tab failures', async () => {
    const fakeGet = vi.fn().mockResolvedValue({
      data: {
        Success: true,
        data: {
          students: [
            { student_id: '101', name: 'Aarav', has_access: '1', access_type: 'explicit' },
            { student_id: '102', name: 'Diya', has_access: '0' },
          ],
        },
      },
    });
    const svc = createEnrollmentService({ get: fakeGet } as never);
    const parsed = await svc.getFolderAccess(2);
    expect(fakeGet).toHaveBeenCalledWith(
      '/folder_access.php',
      expect.objectContaining({ params: { action: 'list_students', school_id: 2 } }),
    );
    expect(parsed.items).toHaveLength(2);
    expect(parsed.items[0]?.hasAccess).toBe(true);
    expect(parsed.items[1]?.hasAccess).toBe(false);

    expect(
      normalizeApiError({
        isAxiosError: true,
        message: '403',
        response: { status: 403, data: {} },
      }).message,
    ).toMatch(/access denied/i);

    const user = userEvent.setup();
    mockGetFolderAccess.mockRejectedValue(
      new ApiError(
        'Unable to reach the server. Please check your network connection.',
        'NETWORK_ERROR',
      ),
    );

    renderEnrollments(2);
    // Class Content is default; Folder Access & Individual Access queries should not run yet
    expect(mockGetFolderAccess).not.toHaveBeenCalled();
    expect(mockListEnrollments).not.toHaveBeenCalled();
    expect(screen.queryByLabelText(/filter by folder/i)).not.toBeInTheDocument();

    // Switch to Folder Access -> fails independently
    await user.click(screen.getByRole('tab', { name: /folder access/i }));
    expect(
      await screen.findByText(/unable to reach the server/i, {}, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/filter by folder/i)).toBeInTheDocument();

    // Switch to Individual Access -> still works despite Folder Access failure
    await user.click(screen.getByRole('tab', { name: /individual access/i }));
    expect(await screen.findByRole('cell', { name: 'Extra Math' })).toBeInTheDocument();

    // Switch back to Folder Access (still failing) -> click Try again -> succeeds
    await user.click(screen.getByRole('tab', { name: /folder access/i }));
    const retryBtn = await screen.findByRole(
      'button',
      { name: /retry|try again/i },
      { timeout: 4000 },
    );
    mockGetFolderAccess.mockResolvedValue({
      items: [
        {
          studentId: 101,
          studentName: 'Aarav Sharma',
          admId: '00123',
          className: 'Grade 6',
          sectionName: 'A',
          folderId: 10,
          folderName: 'Extra Math',
          hasAccess: true,
          accessSource: 'explicit',
        },
      ],
      totalItems: 1,
    });
    await user.click(retryBtn);
    expect(await screen.findByRole('cell', { name: 'Aarav Sharma' })).toBeInTheDocument();
  });
});
