import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/client/errorNormalizer';
import {
  parseAcademicClassesResponse,
  parseAcademicSectionsResponse,
} from '@/api/contracts/academics';
import { PORTAL_NAVIGATION } from '@/app/config/navigation';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import { ClassDeleteDialog } from '@/features/admin/academics/ClassDeleteDialog';
import { ClassDetailsPage } from '@/features/admin/academics/ClassDetailsPage';
import { ClassEditDialog } from '@/features/admin/academics/ClassEditDialog';
import { ClassesManagementPage } from '@/features/admin/academics/ClassesManagementPage';

const mockGetClasses = vi.fn();
const mockCreateClass = vi.fn();
const mockGetSections = vi.fn();
const mockCreateSection = vi.fn();
const mockDeleteSection = vi.fn();

vi.mock('@/api/services/academicService', () => ({
  academicService: {
    getClasses: (...args: unknown[]) => mockGetClasses(...args),
    createClass: (...args: unknown[]) => mockCreateClass(...args),
    getSections: (...args: unknown[]) => mockGetSections(...args),
    createSection: (...args: unknown[]) => mockCreateSection(...args),
    deleteSection: (...args: unknown[]) => mockDeleteSection(...args),
  },
}));

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location-probe">{`${location.pathname}${location.search}`}</div>;
}

function renderWithAdmin(
  ui: React.ReactElement,
  schoolId: number | null = 2,
  initialEntries: string[] = ['/admin/classes'],
) {
  const qc = createAppQueryClient();
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <AuthProvider value={{ isAuthenticated: true, role: 'admin', userId: 10, schoolId }}>
            <MemoryRouter initialEntries={initialEntries}>
              {ui}
              <LocationProbe />
            </MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('Phase 09 Academic contracts', () => {
  it('normalizes classes, nested sections, teachers, and pagination safely', () => {
    const cls = parseAcademicClassesResponse({
      classes: [
        {
          class_id: 1,
          class_name: 'Grade 6',
          medium: 'english',
          sections: [{ section_id: 11, name: 'A', student_strength: 25 }],
        },
      ],
    });
    expect(cls.totalClasses).toBe(1);
    expect(cls.classes[0]?.sectionCount).toBe(1);
    expect(cls.classes[0]?.sections[0]?.studentStrength).toBe(25);

    const paginated = parseAcademicClassesResponse({ classes: [], has_more: true });
    expect(paginated.totalClasses).toBeNull();

    const sec = parseAcademicSectionsResponse({
      sections: [
        {
          section_id: 11,
          name: 'A',
          class_id: 1,
          class_name: 'Grade 6',
          teacher_id: 'SCT01',
          teacher_name: 'Prof. Iyer',
          student_strength: 0,
        },
      ],
      classes: [{ class_id: 1, class_name: 'Grade 6' }],
      teachers: [{ sct_id: 'SCT01', name: 'Prof. Iyer' }],
    });
    expect(sec.sections[0]?.teacherId).toBe('SCT01');
    expect(sec.sections[0]?.studentStrength).toBe(0);
    expect(sec.teachers[0]?.sctId).toBe('SCT01');
  });
});

describe('Phase 09 Classes & Sections UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetClasses.mockResolvedValue({
      classes: [
        {
          id: 1,
          className: 'Grade 6',
          medium: 'english',
          sectionCount: 2,
          studentStrength: 30,
          sections: [
            {
              id: 11,
              name: 'A',
              classId: 1,
              className: 'Grade 6',
              medium: 'english',
              teacherId: null,
              teacherName: null,
              studentStrength: 30,
            },
          ],
        },
      ],
      totalClasses: 1,
    });
    mockGetSections.mockResolvedValue({
      sections: [
        {
          id: 11,
          name: 'A',
          classId: 1,
          className: 'Grade 6',
          medium: 'english',
          teacherId: 'SCT01',
          teacherName: 'Prof. Iyer',
          studentStrength: 30,
        },
        {
          id: 12,
          name: 'B',
          classId: 1,
          className: 'Grade 6',
          medium: 'english',
          teacherId: null,
          teacherName: null,
          studentStrength: 0,
        },
      ],
      classes: [
        {
          id: 1,
          className: 'Grade 6',
          medium: 'english',
          sectionCount: 2,
          studentStrength: 30,
          sections: [],
        },
      ],
      teachers: [{ sctId: 'SCT01', name: 'Prof. Iyer' }],
      totalSections: 2,
    });
  });

  it('blocks academic management when schoolId is missing', () => {
    renderWithAdmin(<ClassesManagementPage />, null);
    expect(screen.getByText(/school context missing/i)).toBeInTheDocument();
    expect(mockGetClasses).not.toHaveBeenCalled();
  });

  it('creates a class with initial sections in a single request without calling createSection', async () => {
    const user = userEvent.setup();
    mockCreateClass.mockResolvedValue({ success: true });
    renderWithAdmin(<ClassesManagementPage />);

    await screen.findByText('Grade 6');
    await user.click(screen.getByRole('button', { name: /add class/i }));

    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText(/class name/i), 'Grade 7');
    await user.selectOptions(dialog.getByLabelText(/medium/i), 'english');
    await user.click(dialog.getByLabelText(/auto-create sections/i));
    await user.type(dialog.getByLabelText(/number of sections/i), '2');
    await user.type(dialog.getByLabelText(/section names/i), 'A, B');
    await user.click(dialog.getByRole('button', { name: /^create class$/i }));

    await waitFor(() => {
      expect(mockCreateClass).toHaveBeenCalledWith({
        school_id: 2,
        class_name: 'Grade 7',
        medium: 'english',
        create_sections: 1,
        num_sections: 2,
        section_names: ['A', 'B'],
      });
    });
    expect(mockCreateSection).not.toHaveBeenCalled();
  });

  it('ADMIN-UI-002: removes standalone Sections from School Admin sidebar and renders clickable class cards', async () => {
    const user = userEvent.setup();
    expect(PORTAL_NAVIGATION.admin.some((item) => item.to === '/admin/sections')).toBe(false);
    expect(PORTAL_NAVIGATION.admin.some((item) => item.to === '/admin/classes')).toBe(true);

    renderWithAdmin(
      <Routes>
        <Route path="/admin/classes" element={<ClassesManagementPage />} />
        <Route path="/admin/classes/:classId" element={<ClassDetailsPage />} />
      </Routes>,
    );

    expect(await screen.findByText('Grade 6')).toBeInTheDocument();
    expect(screen.getByText('2 sections')).toBeInTheDocument();
    expect(screen.getByText('30 students')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Open Grade 6' }));
    expect(screen.getByTestId('location-probe')).toHaveTextContent('/admin/classes/1');
    expect(await screen.findByRole('button', { name: /back to classes/i })).toBeInTheDocument();
  });

  it('ADMIN-UI-002: filters sections to selected class, preselects class on Add Section, navigates to View Students, and protects occupied sections', async () => {
    const user = userEvent.setup();
    mockCreateSection.mockResolvedValue({ success: true });
    mockDeleteSection.mockRejectedValueOnce(
      new ApiError('Students still enrolled', 'CONFLICT', 409),
    );
    mockDeleteSection.mockResolvedValueOnce({ success: true });

    mockGetSections.mockResolvedValue({
      sections: [
        {
          id: 11,
          name: 'A',
          classId: 1,
          className: 'Grade 6',
          medium: 'english',
          teacherId: 'SCT01',
          teacherName: 'Prof. Iyer',
          studentStrength: 30,
        },
        {
          id: 12,
          name: 'B',
          classId: 1,
          className: 'Grade 6',
          medium: 'english',
          teacherId: null,
          teacherName: null,
          studentStrength: 0,
        },
        {
          id: 99,
          name: 'Z-OtherClass',
          classId: 2,
          className: 'Grade 7',
          medium: 'english',
          teacherId: null,
          teacherName: null,
          studentStrength: 10,
        },
      ],
      classes: [
        {
          id: 1,
          className: 'Grade 6',
          medium: 'english',
          sectionCount: 2,
          studentStrength: 30,
          sections: [],
        },
      ],
      teachers: [{ sctId: 'SCT01', name: 'Prof. Iyer' }],
      totalSections: 3,
    });

    renderWithAdmin(
      <Routes>
        <Route path="/admin/classes/:classId" element={<ClassDetailsPage />} />
        <Route path="/admin/students" element={<div>Students Target</div>} />
      </Routes>,
      2,
      ['/admin/classes/1'],
    );

    expect(await screen.findByText(/Prof\. Iyer/)).toBeInTheDocument();
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
    // Section belonging to another class must be excluded
    expect(screen.queryByText('Z-OtherClass')).not.toBeInTheDocument();

    // Create section with current class automatically preselected
    await user.click(screen.getByRole('button', { name: /add section/i }));
    const createDialog = within(await screen.findByRole('dialog'));
    const classSelect = createDialog.getByRole('combobox', { name: /^class(?! teacher)/i });
    expect(classSelect).toHaveValue('1');
    await user.type(createDialog.getByLabelText(/section name/i), 'C');
    await user.selectOptions(createDialog.getByLabelText(/class teacher/i), 'SCT01');
    await user.click(createDialog.getByRole('button', { name: /^create section$/i }));

    await waitFor(() => {
      expect(mockCreateSection).toHaveBeenCalledWith({
        school_id: 2,
        class_id: 1,
        name: 'C',
        teacher_id: 'SCT01',
      });
    });

    // Occupied section (strength 30) disables confirm delete
    await user.click(screen.getByRole('button', { name: /delete section a/i }));
    const occupiedDialog = within(await screen.findByRole('dialog'));
    expect(occupiedDialog.getByText(/section in use/i)).toBeInTheDocument();
    expect(occupiedDialog.getByRole('button', { name: /confirm delete section/i })).toBeDisabled();
    await user.click(occupiedDialog.getByRole('button', { name: /cancel/i }));

    // Unused section (strength 0): first backend 409 rejection, then success
    await user.click(screen.getByRole('button', { name: /delete section b/i }));
    const deleteDialog = within(await screen.findByRole('dialog'));
    await user.click(deleteDialog.getByRole('button', { name: /confirm delete section/i }));
    expect(await deleteDialog.findByText(/students still enrolled/i)).toBeInTheDocument();

    await user.click(deleteDialog.getByRole('button', { name: /confirm delete section/i }));
    await waitFor(() => {
      expect(mockDeleteSection).toHaveBeenLastCalledWith(12);
    });

    // View Students navigates with class_id and section_id query filters
    await user.click(screen.getByRole('button', { name: /view students in section a/i }));
    expect(screen.getByTestId('location-probe')).toHaveTextContent(
      '/admin/students?class_id=1&section_id=11',
    );
  });

  it('ADMIN-UI-003: shows three-dot menu on class cards and disabled Edit/Delete Class actions pending backend support', async () => {
    const user = userEvent.setup();
    renderWithAdmin(
      <Routes>
        <Route path="/admin/classes" element={<ClassesManagementPage />} />
        <Route path="/admin/classes/:classId" element={<ClassDetailsPage />} />
      </Routes>,
    );

    expect(await screen.findByText('Grade 6')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Actions for Grade 6' }));
    const menu = await screen.findByRole('menu');
    const viewSections = within(menu).getByRole('menuitem', { name: /view sections/i });
    const editClass = within(menu).getByRole('menuitem', { name: /edit class/i });
    const deleteClass = within(menu).getByRole('menuitem', { name: /delete class/i });

    expect(viewSections).toBeEnabled();
    expect(editClass).toBeDisabled();
    expect(deleteClass).toBeDisabled();

    await user.click(viewSections);
    expect(screen.getByTestId('location-probe')).toHaveTextContent('/admin/classes/1');
    expect(await screen.findByRole('button', { name: /edit class/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /delete class/i })).toBeDisabled();
    expect(screen.getByText(/PUT\/DELETE \/onboard_class\.php/i)).toBeInTheDocument();
  });

  it('ADMIN-UI-003: prepares ClassEditDialog and ClassDeleteDialog with dependency checks and disabled mutations', () => {
    const sampleClass = {
      id: 1,
      className: 'Grade 6',
      medium: 'english',
      sectionCount: 2,
      studentStrength: 30,
      sections: [
        {
          id: 11,
          name: 'A',
          classId: 1,
          className: 'Grade 6',
          medium: 'english',
          teacherId: 'SCT01',
          teacherName: 'Prof. Iyer',
          studentStrength: 30,
        },
      ],
    };

    const { rerender } = renderWithAdmin(
      <ClassEditDialog academicClass={sampleClass} onClose={vi.fn()} />,
    );
    expect(screen.getByLabelText(/class name/i)).toHaveValue('Grade 6');
    expect(screen.getByLabelText(/medium/i)).toHaveValue('english');
    expect(screen.getByRole('button', { name: /save changes/i })).toBeDisabled();
    expect(screen.getByText(/PUT \/onboard_class\.php/i)).toBeInTheDocument();

    rerender(
      <QueryClientProvider client={createAppQueryClient()}>
        <ThemeProvider>
          <ToastProvider>
            <ClassDeleteDialog
              academicClass={sampleClass}
              sections={sampleClass.sections}
              onClose={vi.fn()}
            />
          </ToastProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByText(/class has dependent records/i)).toBeInTheDocument();
    expect(screen.getByText(/30 enrolled student\(s\)/i)).toBeInTheDocument();
    expect(screen.getByText(/2 section\(s\)/i)).toBeInTheDocument();
    expect(screen.getByText(/1 section teacher assignment\(s\)/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirm delete class/i })).toBeDisabled();
  });
});
