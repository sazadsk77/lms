import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/client/errorNormalizer';
import type { ClassOption, SectionOption, StudentRecord } from '@/api/contracts/students';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import { StudentManagementPage } from '@/features/admin/students/StudentManagementPage';
import {
  buildSafeCsv,
  parseCsvText,
  resolveClassAndSection,
  sanitizeCsvCell,
  validateBulkRows,
  validateUploadFile,
} from '@/features/admin/students/bulkImportUtils';
import {
  buildXlsxWorkbookBlob,
  parseBulkSpreadsheetFile,
} from '@/features/admin/students/bulkSpreadsheet';

const mockGetStudentManageData = vi.fn();
const mockGetOnboardingMetadata = vi.fn();
const mockOnboardStudent = vi.fn();
const mockReassignStudent = vi.fn();
const mockPromoteStudents = vi.fn();

vi.mock('@/api/services/studentService', () => ({
  studentService: {
    getStudentManageData: (...args: unknown[]) => mockGetStudentManageData(...args),
    getOnboardingMetadata: (...args: unknown[]) => mockGetOnboardingMetadata(...args),
    onboardStudent: (...args: unknown[]) => mockOnboardStudent(...args),
    reassignStudent: (...args: unknown[]) => mockReassignStudent(...args),
    promoteStudents: (...args: unknown[]) => mockPromoteStudents(...args),
  },
}));

const sampleClasses: ClassOption[] = [
  { id: 1, name: 'Class 6', medium: null },
  { id: 2, name: 'Class 7', medium: null },
];

const sampleSections: SectionOption[] = [
  { id: 11, name: 'A', classId: 1, className: 'Class 6' },
  { id: 12, name: 'B', classId: 1, className: 'Class 6' },
  { id: 21, name: 'A', classId: 2, className: 'Class 7' },
];

const sampleStudents: StudentRecord[] = [
  {
    id: 101,
    name: 'Aarav Sharma',
    admId: '0042',
    admNumber: 'ADM-0042',
    classId: 1,
    className: 'Class 6',
    sectionId: 11,
    sectionName: 'A',
    parentId: 50,
    parentName: 'Rajesh Sharma',
    parentMobile: '9000000001',
    schoolId: 2,
  },
  {
    id: 102,
    name: 'Diya Verma',
    admId: '0043',
    admNumber: 'ADM-0043',
    classId: 1,
    className: 'Class 6',
    sectionId: 12,
    sectionName: 'B',
    parentId: null,
    parentName: null,
    parentMobile: null,
    schoolId: 2,
  },
];

function renderStudentPage() {
  const qc = createAppQueryClient();
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <AuthProvider value={{ isAuthenticated: true, role: 'admin', userId: 10, schoolId: 2 }}>
            <MemoryRouter>
              <StudentManagementPage />
            </MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('STUDENT-BULK-001: bulkImportUtils & bulkSpreadsheet', () => {
  it('sanitizes formula injection prefixes in CSV export', () => {
    expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"');
    expect(sanitizeCsvCell('+1234')).toBe("'+1234");
    expect(sanitizeCsvCell('-1234')).toBe("'-1234");
    expect(sanitizeCsvCell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(sanitizeCsvCell('0042')).toBe('0042');

    const csv = buildSafeCsv(['Admission ID', 'Error'], [['0042', '=malicious()']]);
    expect(csv).toContain("0042,'=malicious()");
  });

  it('rejects macro-enabled, executable, unsupported, empty, and oversized files', () => {
    expect(validateUploadFile(new File(['x'], 'macro.xlsm'))).toMatch(
      /Macro-enabled or executable/i,
    );
    expect(validateUploadFile(new File(['x'], 'binary.xlsb'))).toMatch(
      /Macro-enabled or executable/i,
    );
    expect(validateUploadFile(new File(['x'], 'script.exe'))).toMatch(
      /Macro-enabled or executable/i,
    );
    expect(validateUploadFile(new File(['x'], 'notes.txt'))).toMatch(/Unsupported file format/i);
    expect(validateUploadFile(new File([], 'empty.csv'))).toMatch(/empty/i);
    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'big.csv', { type: 'text/csv' });
    expect(validateUploadFile(big)).toMatch(/2 MB/i);
    expect(
      validateUploadFile(new File(['Admission ID,Class,Section\n0042,Class 6,A'], 'ok.csv')),
    ).toBeNull();
  });

  it('preserves leading zeros in CSV and XLSX parsing', async () => {
    const csvFile = new File(['Admission ID,Class,Section\n0042,Class 6,B'], 'assign.csv', {
      type: 'text/csv',
    });
    const csvParsed = await parseBulkSpreadsheetFile(csvFile);
    expect(csvParsed.rawRows[0]?.cells['Admission ID']).toBe('0042');

    const xlsxBlob = buildXlsxWorkbookBlob([
      {
        name: 'Template',
        rows: [
          ['Admission ID', 'Class', 'Section'],
          ['0042', 'Class 7', 'A'],
        ],
      },
    ]);
    const xlsxFile = new File([xlsxBlob], 'assign.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const xlsxParsed = await parseBulkSpreadsheetFile(xlsxFile);
    expect(xlsxParsed.rawRows[0]?.cells['Admission ID']).toBe('0042');
    expect(xlsxParsed.rawRows[0]?.cells['Class']).toBe('Class 7');
  });

  it('parses quoted CSV fields and rejects unknown class or mismatched section', () => {
    const matrix = parseCsvText('Student Name,Class,Section\r\n"Sharma, Aarav",Class 6,A\r\n');
    expect(matrix[1]?.[0]).toBe('Sharma, Aarav');

    expect(resolveClassAndSection('Class 99', 'A', sampleClasses, sampleSections).error).toMatch(
      /Unknown class/i,
    );
    expect(resolveClassAndSection('Class 7', 'B', sampleClasses, sampleSections).error).toMatch(
      /does not exist/i,
    );
    expect(resolveClassAndSection('Class 6', 'B', sampleClasses, sampleSections)).toEqual({
      classId: 1,
      sectionId: 12,
      error: null,
    });
  });

  it('detects duplicate admission IDs and no-op assignments in Mode A', () => {
    const validated = validateBulkRows({
      mode: 'assign',
      rawRows: [
        { rowNumber: 2, cells: { 'Admission ID': '0042', Class: 'Class 6', Section: 'A' } },
        { rowNumber: 3, cells: { 'Admission ID': '0042', Class: 'Class 7', Section: 'A' } },
        { rowNumber: 4, cells: { 'Admission ID': '0043', Class: 'Class 7', Section: 'A' } },
      ],
      existingStudents: sampleStudents,
      classes: sampleClasses,
      sections: sampleSections,
    });
    expect(validated[0]?.status).toBe('no_change');
    expect(validated[1]?.status).toBe('duplicate');
    expect(validated[2]?.status).toBe('valid');
    expect(validated[2]?.resolvedStudentId).toBe(102);
    expect(validated[2]?.resolvedClassId).toBe(2);
    expect(validated[2]?.resolvedSectionId).toBe(21);
  });
});

describe('STUDENT-BULK-001: BulkStudentImportDialog workflows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetStudentManageData.mockResolvedValue({
      students: sampleStudents,
      classes: sampleClasses,
      sections: sampleSections,
      schoolId: 2,
      schoolName: 'Sunrise Academy',
    });
    mockGetOnboardingMetadata.mockResolvedValue({
      classes: sampleClasses,
      sections: sampleSections,
      parents: [],
      nextAdmId: '0044',
    });
  });

  it('executes Mode A bulk assignment, skips no-change rows, and shows final report', async () => {
    const user = userEvent.setup();
    mockReassignStudent.mockResolvedValue({ success: true, message: 'Reassigned' });

    renderStudentPage();
    await screen.findByText('Aarav Sharma');

    await user.click(screen.getByRole('button', { name: /bulk import/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/assign existing students/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /^continue$/i }));

    const csv = [
      'Admission ID,Class,Section',
      '0042,Class 6,A',
      '0043,Class 7,A',
      '9999,Class 6,A',
    ].join('\n');
    const fileInput = within(dialog).getByLabelText(/select spreadsheet file/i) as HTMLInputElement;
    await user.upload(fileInput, new File([csv], 'reassign.csv', { type: 'text/csv' }));

    await user.click(await within(dialog).findByRole('button', { name: /preview records/i }));
    await within(dialog).findByRole('button', { name: /confirm & start import \(1\)/i });
    expect(within(dialog).getByText('No Change')).toBeInTheDocument();
    expect(within(dialog).getByText('Invalid')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /exclude invalid/i }));
    await user.click(within(dialog).getByRole('checkbox'));
    await user.click(within(dialog).getByRole('button', { name: /start import/i }));

    await within(dialog).findByText(/import summary/i);
    expect(mockReassignStudent).toHaveBeenCalledTimes(1);
    expect(mockReassignStudent).toHaveBeenCalledWith({
      school_id: 2,
      student_id: 102,
      class_id: 2,
      section_id: 21,
    });
  });

  it('executes Mode B bulk registration and handles 401 session expiration cleanly', async () => {
    const user = userEvent.setup();
    mockOnboardStudent
      .mockResolvedValueOnce({ success: true, studentId: 201, message: 'Created' })
      .mockRejectedValueOnce(new ApiError('Session expired', 'UNAUTHORIZED', 401));

    renderStudentPage();
    await screen.findByText('Aarav Sharma');

    await user.click(screen.getByRole('button', { name: /bulk import/i }));
    const dialog = await screen.findByRole('dialog');

    await user.click(within(dialog).getByRole('button', { name: /register new students/i }));
    await user.click(within(dialog).getByRole('button', { name: /^continue$/i }));

    const csv = [
      'Student Name,Class,Section,Admission ID,Parent Name,Parent Mobile',
      'Kiran Patel,Class 6,A,0050,Meena Patel,9876543210',
      'Rohan Das,Class 7,A,0051,Suman Das,9876543211',
    ].join('\n');
    const fileInput = within(dialog).getByLabelText(/select spreadsheet file/i) as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File([csv], 'register.csv', { type: 'text/csv' })] },
    });

    await user.click(await within(dialog).findByRole('button', { name: /preview records/i }));
    await within(dialog).findByRole('button', { name: /confirm & start import \(2\)/i });
    await user.click(within(dialog).getByRole('checkbox'));
    await user.click(within(dialog).getByRole('button', { name: /start import/i }));

    await waitFor(() => {
      expect(within(dialog).getByText(/session expired/i)).toBeInTheDocument();
    });
    expect(mockOnboardStudent).toHaveBeenCalledTimes(2);
    expect(mockOnboardStudent).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        school_id: 2,
        name: 'Kiran Patel',
        class_id: 1,
        section_id: 11,
        adm_id: '0050',
        parent_name: 'Meena Patel',
        parent_mobile: '9876543210',
      }),
    );
  });

  it('reconciles uncertain network error rows against latest student list', async () => {
    const user = userEvent.setup();
    mockGetStudentManageData.mockResolvedValue({
      students: sampleStudents,
      classes: sampleClasses,
      sections: sampleSections,
      schoolId: 2,
      schoolName: 'Sunrise Academy',
    });
    mockOnboardStudent.mockImplementationOnce(async () => {
      mockGetStudentManageData.mockResolvedValue({
        students: [
          ...sampleStudents,
          {
            id: 205,
            name: 'Neha Singh',
            admId: '0060',
            admNumber: 'ADM-0060',
            classId: 1,
            className: 'Class 6',
            sectionId: 11,
            sectionName: 'A',
            parentId: null,
            parentName: null,
            parentMobile: null,
            schoolId: 2,
          },
        ],
        classes: sampleClasses,
        sections: sampleSections,
        schoolId: 2,
        schoolName: 'Sunrise Academy',
      });
      throw new ApiError('Network Error', 'NETWORK_ERROR', null);
    });

    renderStudentPage();
    await screen.findByText('Aarav Sharma');

    await user.click(screen.getByRole('button', { name: /bulk import/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /register new students/i }));
    await user.click(within(dialog).getByRole('button', { name: /^continue$/i }));

    const csv = ['Student Name,Class,Section,Admission ID', 'Neha Singh,Class 6,A,0060'].join('\n');
    const fileInput = within(dialog).getByLabelText(/select spreadsheet file/i) as HTMLInputElement;
    await user.upload(fileInput, new File([csv], 'neha.csv', { type: 'text/csv' }));

    await user.click(await within(dialog).findByRole('button', { name: /preview records/i }));
    await within(dialog).findByRole('button', { name: /confirm & start import \(1\)/i });
    await user.click(within(dialog).getByRole('checkbox'));
    await user.click(within(dialog).getByRole('button', { name: /start import/i }));

    const reconcileBtn = await within(dialog).findByRole('button', {
      name: /reconcile uncertain rows/i,
    });
    await user.click(reconcileBtn);

    await waitFor(() => {
      expect(within(dialog).getByText(/successful:\s*1/i)).toBeInTheDocument();
    });
  });
});
