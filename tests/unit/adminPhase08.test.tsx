import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/client/errorNormalizer';
import {
  parsePromoteStudentsResponse,
  parseStudentManageResponse,
  parseStudentOnboardingMetadata,
} from '@/api/contracts/students';
import { parseTeacherOnboardingResponse } from '@/api/contracts/teachers';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import { StudentManagementPage } from '@/features/admin/students/StudentManagementPage';
import { TeacherManagementPage } from '@/features/admin/teachers/TeacherManagementPage';

const mockGetStudentManageData = vi.fn();
const mockGetOnboardingMetadata = vi.fn();
const mockOnboardStudent = vi.fn();
const mockReassignStudent = vi.fn();
const mockPromoteStudents = vi.fn();

const mockGetTeacherOnboardingData = vi.fn();
const mockOnboardTeacher = vi.fn();

vi.mock('@/api/services/studentService', () => ({
  studentService: {
    getStudentManageData: (...args: unknown[]) => mockGetStudentManageData(...args),
    getOnboardingMetadata: (...args: unknown[]) => mockGetOnboardingMetadata(...args),
    onboardStudent: (...args: unknown[]) => mockOnboardStudent(...args),
    reassignStudent: (...args: unknown[]) => mockReassignStudent(...args),
    promoteStudents: (...args: unknown[]) => mockPromoteStudents(...args),
  },
}));

vi.mock('@/api/services/teacherService', () => ({
  teacherService: {
    getTeacherOnboardingData: (...args: unknown[]) => mockGetTeacherOnboardingData(...args),
    onboardTeacher: (...args: unknown[]) => mockOnboardTeacher(...args),
  },
}));

function renderWithAdmin(ui: React.ReactElement, schoolId: number | null = 2) {
  const qc = createAppQueryClient();
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <AuthProvider value={{ isAuthenticated: true, role: 'admin', userId: 10, schoolId }}>
            <MemoryRouter>{ui}</MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('Phase 08 Student & Teacher contracts', () => {
  it('normalizes student manage, onboarding metadata, promotion, and teacher responses', () => {
    const manage = parseStudentManageResponse({
      students: [
        {
          student_id: 101,
          name: 'Aarav Sharma',
          adm_id: '00123',
          adm_number: '0045',
          class_id: 1,
          class_name: 'Grade 6',
          section_id: 11,
          section_name: 'A',
          parent_id: 50,
          parent_name: 'Rajesh Sharma',
        },
      ],
      classes: [{ class_id: 1, class_name: 'Grade 6' }],
      sections: [{ section_id: 11, name: 'A', class_id: 1 }],
    });
    expect(manage.students[0]?.admId).toBe('00123');
    expect(manage.students[0]?.admNumber).toBe('0045');
    expect(manage.classes[0]?.id).toBe(1);
    expect(manage.sections[0]?.classId).toBe(1);

    const meta = parseStudentOnboardingMetadata({
      classes: [{ class_id: 1, class_name: 'Grade 6' }],
      sections: [{ section_id: 11, name: 'A', class_id: 1 }],
      parents: [{ parent_id: 50, name: 'Rajesh Sharma', mobile_no: '9000000001' }],
      next_adm_id: '00124',
    });
    expect(meta.nextAdmId).toBe('00124');
    expect(meta.parents[0]?.id).toBe(50);

    const promo = parsePromoteStudentsResponse({
      promoted_count: 2,
      skipped_count: 1,
      message: 'Done',
    });
    expect(promo.promotedCount).toBe(2);
    expect(promo.skippedCount).toBe(1);

    const teachers = parseTeacherOnboardingResponse({
      teachers: [
        {
          teacher_id: 7,
          name: 'Ms. Rao',
          sct_id: '009',
          subject_id: 3,
          subject_name: 'Physics',
          qualification: 'M.Sc',
        },
      ],
      subjects: [{ subject_id: 3, subject_name: 'Physics' }],
      next_sct_id: '010',
    });
    expect(teachers.teachers[0]?.sctId).toBe('009');
    expect(teachers.nextSctId).toBe('010');
    expect(teachers.subjects[0]?.name).toBe('Physics');
  });
});

describe('Phase 08 Student Management UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetStudentManageData.mockResolvedValue({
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
          parentId: 50,
          parentName: 'Rajesh Sharma',
          parentMobile: '9000000001',
          schoolId: 2,
        },
      ],
      classes: [
        { id: 1, name: 'Grade 6', medium: 'english' },
        { id: 2, name: 'Grade 7', medium: 'english' },
      ],
      sections: [
        { id: 11, name: 'A', classId: 1, className: 'Grade 6' },
        { id: 21, name: 'B', classId: 2, className: 'Grade 7' },
      ],
      totalStudents: 1,
    });
    mockGetOnboardingMetadata.mockResolvedValue({
      classes: [{ id: 1, name: 'Grade 6', medium: 'english' }],
      sections: [{ id: 11, name: 'A', classId: 1, className: 'Grade 6' }],
      parents: [{ id: 50, name: 'Rajesh Sharma', mobile: '9000000001' }],
      nextAdmId: '00124',
      nextAdmNumber: '0046',
    });
  });

  it('blocks student management when schoolId is missing', () => {
    renderWithAdmin(<StudentManagementPage />, null);
    expect(screen.getByText(/school context missing/i)).toBeInTheDocument();
    expect(mockGetStudentManageData).not.toHaveBeenCalled();
  });

  it('onboards a student with preserved leading zeros and existing parent link', async () => {
    const user = userEvent.setup();
    mockOnboardStudent.mockResolvedValue({ success: true });
    renderWithAdmin(<StudentManagementPage />);

    await screen.findByText('Aarav Sharma');
    await user.click(screen.getByRole('button', { name: /add student/i }));

    const dialog = await screen.findByRole('dialog');
    const d = within(dialog);
    await d.findByLabelText(/student name/i);
    await user.type(d.getByLabelText(/student name/i), 'Diya Nair');
    await user.type(d.getByLabelText(/admission id/i), '00124');
    await user.type(d.getByLabelText(/student password/i), ' Pass@123 ');
    await user.selectOptions(d.getByLabelText(/^class/i), '1');
    await user.selectOptions(d.getByLabelText(/^section/i), '11');
    await user.click(d.getByLabelText(/link existing parent/i));
    await user.selectOptions(d.getByRole('combobox', { name: /existing parent/i }), '50');

    await user.click(d.getByRole('button', { name: /^onboard student$/i }));

    await waitFor(() => {
      expect(mockOnboardStudent).toHaveBeenCalledWith({
        school_id: 2,
        name: 'Diya Nair',
        class_id: 1,
        section_id: 11,
        adm_id: '00124',
        password: ' Pass@123 ',
        existing_parent_id: 50,
      });
    });
  });

  it('supports student reassignment and single/selected/class promotion with confirmation', async () => {
    const user = userEvent.setup();
    mockReassignStudent.mockResolvedValue({ success: true });
    mockPromoteStudents.mockResolvedValue({
      promotedCount: 1,
      skippedCount: 0,
      message: 'Promoted',
    });
    renderWithAdmin(<StudentManagementPage />);

    await screen.findByText('Aarav Sharma');

    // Reassign
    await user.click(screen.getByRole('button', { name: /reassign aarav sharma/i }));
    const reassignDialog = within(await screen.findByRole('dialog'));
    await user.selectOptions(reassignDialog.getByLabelText(/target class/i), '2');
    await user.selectOptions(reassignDialog.getByLabelText(/target section/i), '21');
    await user.click(reassignDialog.getByRole('button', { name: /review reassignment/i }));
    await user.click(reassignDialog.getByRole('button', { name: /confirm reassignment/i }));

    await waitFor(() => {
      expect(mockReassignStudent).toHaveBeenCalledWith(
        expect.objectContaining({
          student_id: 101,
          school_id: 2,
          class_id: 2,
          section_id: 21,
        }),
      );
    });

    // Selected-student promotion
    const checkbox = screen.getByRole('checkbox', { name: /select row 101/i });
    await user.click(checkbox);
    expect(screen.getByText(/1 student\(s\) selected/i)).toBeInTheDocument();

    // Filter change clears bulk selection
    fireEvent.change(screen.getByLabelText(/filter by class/i), { target: { value: '1' } });
    expect(screen.queryByText(/1 student\(s\) selected/i)).not.toBeInTheDocument();

    // Single promotion
    await user.click(await screen.findByRole('button', { name: /promote aarav sharma/i }));
    const promoteDialog = within(await screen.findByRole('dialog'));
    await user.selectOptions(promoteDialog.getByLabelText(/target class/i), '2');
    await user.selectOptions(promoteDialog.getByLabelText(/target section/i), '21');
    await user.click(promoteDialog.getByRole('button', { name: /review promotion/i }));
    await user.click(promoteDialog.getByRole('button', { name: /confirm promotion/i }));

    await waitFor(() => {
      expect(mockPromoteStudents).toHaveBeenCalledWith(
        expect.objectContaining({
          school_id: 2,
          student_id: 101,
          to_class_id: 2,
          to_section_id: 21,
        }),
      );
    });
  });
});

describe('Phase 08 Teacher Management UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetTeacherOnboardingData.mockResolvedValue({
      teachers: [
        {
          id: 7,
          name: 'Prof. Iyer',
          sctId: '007',
          sctNumber: '007',
          subjectId: 3,
          subjectName: 'Physics',
          qualification: 'M.Sc',
          mobileNo: '9888888881',
          schoolId: 2,
        },
      ],
      subjects: [{ id: 3, name: 'Physics' }],
      nextSctId: '008',
      nextSctNumber: '008',
      totalTeachers: 1,
    });
  });

  it('displays teachers and handles teacher onboarding + API errors', async () => {
    const user = userEvent.setup();
    mockOnboardTeacher.mockRejectedValueOnce(new ApiError('Duplicate staff code', 'CONFLICT', 409));
    mockOnboardTeacher.mockResolvedValueOnce({ success: true });

    renderWithAdmin(<TeacherManagementPage />);
    await screen.findByText('Prof. Iyer');

    await user.click(screen.getByRole('button', { name: /add teacher/i }));
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText(/teacher name/i), 'Dr. Sen');
    await user.type(dialog.getByLabelText(/mobile number/i), '9777777771');
    await user.selectOptions(dialog.getByLabelText(/^subject/i), '3');
    await user.type(dialog.getByLabelText(/qualification/i), 'Ph.D');
    await user.type(dialog.getByLabelText(/staff code/i), '008');

    await user.click(dialog.getByRole('button', { name: /^onboard teacher$/i }));
    expect(await dialog.findByText(/duplicate staff code/i)).toBeInTheDocument();

    await user.click(dialog.getByRole('button', { name: /^onboard teacher$/i }));
    await waitFor(() => {
      expect(mockOnboardTeacher).toHaveBeenLastCalledWith({
        school_id: 2,
        name: 'Dr. Sen',
        mobile_no: '9777777771',
        subject_id: 3,
        qualification: 'Ph.D',
        sct_id: '008',
      });
    });
  });
});
