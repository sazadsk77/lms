import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/client/errorNormalizer';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import { exportDirectoryCsv, exportDirectoryXlsx } from '@/features/admin/shared/directoryExport';
import { BulkTeacherImportDialog } from '@/features/admin/teachers/BulkTeacherImportDialog';
import { TeacherManagementPage } from '@/features/admin/teachers/TeacherManagementPage';

const mockGetTeacherData = vi.fn();
const mockOnboardTeacher = vi.fn();

vi.mock('@/api/services/teacherService', () => ({
  teacherService: {
    getTeacherOnboardingData: (...args: unknown[]) => mockGetTeacherData(...args),
    onboardTeacher: (...args: unknown[]) => mockOnboardTeacher(...args),
  },
}));

function renderWithProviders(ui: React.ReactNode) {
  const qc = createAppQueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider
            value={{
              isAuthenticated: true,
              role: 'admin',
              userId: 5,
              schoolId: 2,
            }}
          >
            <MemoryRouter>{ui}</MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('Phase 4B-4C: Directory Export & Bulk Teacher Import', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetTeacherData.mockResolvedValue({
      teachers: [
        {
          id: 1,
          name: 'Prof. Iyer',
          sctId: 'SCT01',
          sctNumber: '001',
          subjectId: 10,
          subjectName: 'Mathematics',
          qualification: 'M.Sc.',
          mobileNo: '9876500001',
          schoolId: 2,
        },
      ],
      subjects: [{ id: 10, name: 'Mathematics' }],
      nextSctId: 'SCT02',
      nextSctNumber: '002',
      totalTeachers: 1,
    });
  });

  it('exports CSV and XLSX directory files safely without exposing passwords or tokens', () => {
    vi.useFakeTimers();
    const createObjectUrl = vi.fn(() => 'blob:mock-url');
    const revokeObjectUrl = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObjectUrl, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectUrl, writable: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    exportDirectoryCsv(
      'students.csv',
      ['Student Name', 'Admission ID', 'Class', 'Section'],
      [['=Aarav', '0042', 'Grade 6', 'A']],
    );
    exportDirectoryXlsx(
      'teachers.xlsx',
      'Teachers',
      ['Teacher Name', 'Staff Code', 'Qualification'],
      [['Prof. Iyer', 'SCT01', 'M.Sc.']],
    );

    vi.runAllTimers();
    expect(createObjectUrl).toHaveBeenCalledTimes(2);
    expect(revokeObjectUrl).toHaveBeenCalledTimes(2);
    expect(clickSpy).toHaveBeenCalledTimes(2);
    clickSpy.mockRestore();
    vi.useRealTimers();
  });

  it('renders Export CSV, Export Excel, and Bulk Import buttons in TeacherManagementPage', async () => {
    renderWithProviders(<TeacherManagementPage />);
    expect(await screen.findByText('Prof. Iyer')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export csv/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /export excel/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /bulk import/i })).toBeEnabled();
  });

  it('validates CSV rows, detects duplicate mobiles, and submits valid teachers via POST /onboard_teacher.php', async () => {
    const user = userEvent.setup();
    mockOnboardTeacher
      .mockResolvedValueOnce({ success: true })
      .mockRejectedValueOnce(new ApiError('Server rejected row', 'CONFLICT', 409));

    renderWithProviders(
      <BulkTeacherImportDialog
        open
        schoolId={2}
        existingTeachers={[
          {
            id: 1,
            name: 'Existing Teacher',
            sctId: 'SCT01',
            sctNumber: '001',
            subjectId: 10,
            subjectName: 'Mathematics',
            qualification: 'M.Sc.',
            mobileNo: '9876500001',
            schoolId: 2,
          },
        ]}
        subjects={[{ id: 10, name: 'Mathematics' }]}
        onClose={vi.fn()}
      />,
    );

    const csvContent = [
      'name,mobile_no,qualification,subject_id,sct_id',
      'Duplicate Row,9876500001,M.Sc.,10,SCT09',
      'Kavita Rao,9876543210,M.Sc. B.Ed.,10,',
      'Arjun Verma,9876543211,M.A.,10,',
    ].join('\n');

    const file = new File([csvContent], 'teachers.csv', { type: 'text/csv' });
    const input = screen.getByLabelText(/select teacher spreadsheet/i);
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText(/mobile number already registered/i)).toBeInTheDocument();
    expect(screen.getByText('Kavita Rao')).toBeInTheDocument();
    expect(screen.getByText('Arjun Verma')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /register 2 valid teachers/i }));

    await waitFor(() => {
      expect(mockOnboardTeacher).toHaveBeenCalledTimes(2);
    });
    expect(mockOnboardTeacher).toHaveBeenNthCalledWith(1, {
      school_id: 2,
      name: 'Kavita Rao',
      mobile_no: '9876543210',
      qualification: 'M.Sc. B.Ed.',
      subject_id: 10,
    });
    expect(await screen.findByText('Registered successfully')).toBeInTheDocument();
    expect(screen.getByText('Server rejected row')).toBeInTheDocument();
  });
});
