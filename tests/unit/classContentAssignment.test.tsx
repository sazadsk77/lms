import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseAcademicClassesResponse } from '@/api/contracts/academics';
import { parseCatalogClassesResponse } from '@/api/contracts/catalog';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import {
  buildClassFolderAssignmentView,
  getClassTeachers,
  resolveClassFolderId,
} from '@/features/enrollments/classFolderUtils';
import { ClassContentAssignmentPanel } from '@/features/enrollments/components/ClassContentAssignmentPanel';

const mockGetClasses = vi.fn();
const mockGetSections = vi.fn();
const mockListClasses = vi.fn();
const mockGetTree = vi.fn();
const mockListAllFolders = vi.fn();
const mockMoveFolder = vi.fn();

vi.mock('@/api/services/academicService', () => ({
  academicService: {
    getClasses: (...args: unknown[]) => mockGetClasses(...args),
    getSections: (...args: unknown[]) => mockGetSections(...args),
  },
}));

vi.mock('@/api/services/catalogService', () => ({
  catalogService: {
    listClasses: (...args: unknown[]) => mockListClasses(...args),
    getTree: (...args: unknown[]) => mockGetTree(...args),
    listAllFolders: (...args: unknown[]) => mockListAllFolders(...args),
    moveFolder: (...args: unknown[]) => mockMoveFolder(...args),
  },
}));

function renderPanel(initialClassId: number | null = 1) {
  const qc = createAppQueryClient();
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <AuthProvider value={{ isAuthenticated: true, role: 'admin', userId: 10, schoolId: 2 }}>
            <MemoryRouter>
              <ClassContentAssignmentPanel initialClassId={initialClassId} />
            </MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('Class-Based Content Assignment (class.folder_id & lms_folders.class_id)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetClasses.mockResolvedValue({
      classes: [
        {
          id: 1,
          className: 'Grade 6',
          medium: 'english',
          folderId: 100,
          sectionCount: 2,
          studentStrength: 45,
          sections: [],
        },
        {
          id: 2,
          className: 'Grade 7',
          medium: 'english',
          folderId: 200,
          sectionCount: 1,
          studentStrength: 30,
          sections: [],
        },
      ],
      totalClasses: 2,
    });
    mockGetSections.mockResolvedValue({
      sections: [
        {
          id: 11,
          name: 'A',
          classId: 1,
          className: 'Grade 6',
          medium: 'english',
          teacherId: 'T01',
          teacherName: 'Prof. Iyer',
          studentStrength: 23,
        },
        {
          id: 12,
          name: 'B',
          classId: 1,
          className: 'Grade 6',
          medium: 'english',
          teacherId: 'T01',
          teacherName: 'Prof. Iyer',
          studentStrength: 22,
        },
      ],
      classes: [],
      teachers: [],
      totalSections: 2,
    });
    mockListClasses.mockResolvedValue([
      { id: 1, className: 'Grade 6', folderId: 100, schoolId: 2 },
      { id: 2, className: 'Grade 7', folderId: 200, schoolId: 2 },
    ]);
    mockGetTree.mockImplementation(({ folderId }: { folderId: number }) => {
      if (folderId === 0) {
        return Promise.resolve({
          folderId: 0,
          folders: [
            {
              id: 100,
              name: 'Grade 6 Content',
              parentFolderId: null,
              owner: 'School Admin',
              schoolId: 2,
              classId: 1,
              className: 'Grade 6',
              teacherId: null,
              thumbnailUrl: null,
              itemCount: 1,
              createdBy: 'Admin',
            },
            {
              id: 200,
              name: 'Grade 7 Content',
              parentFolderId: null,
              owner: 'School Admin',
              schoolId: 2,
              classId: 2,
              className: 'Grade 7',
              teacherId: null,
              thumbnailUrl: null,
              itemCount: 0,
              createdBy: 'Admin',
            },
          ],
          videos: [],
          breadcrumbs: [],
          malformedError: null,
        });
      }
      return Promise.resolve({
        folderId: 100,
        folders: [
          {
            id: 101,
            name: 'Mathematics',
            parentFolderId: 100,
            owner: 'School Admin',
            schoolId: 2,
            classId: 1,
            className: 'Grade 6',
            teacherId: null,
            thumbnailUrl: null,
            itemCount: 4,
            createdBy: 'Admin',
          },
        ],
        videos: [],
        breadcrumbs: [],
        malformedError: null,
      });
    });
    mockListAllFolders.mockResolvedValue({
      folders: [
        {
          id: 100,
          name: 'Grade 6 Content',
          parentFolderId: null,
          fullPath: 'Grade 6 Content',
          owner: 'School Admin',
          schoolId: 2,
        },
        {
          id: 101,
          name: 'Mathematics',
          parentFolderId: 100,
          fullPath: 'Grade 6 Content / Mathematics',
          owner: 'School Admin',
          schoolId: 2,
        },
        {
          id: 301,
          name: 'Science Lab',
          parentFolderId: null,
          fullPath: 'Science Lab',
          owner: 'School Admin',
          schoolId: 2,
        },
        {
          id: 901,
          name: 'National Olympiad Prep',
          parentFolderId: null,
          fullPath: 'National Olympiad Prep',
          owner: 'Superadmin',
          schoolId: null,
        },
      ],
      hasCycle: false,
    });
    mockMoveFolder.mockResolvedValue({ success: true });
  });

  it('parses class.folder_id and resolves class-folder relationships cleanly', () => {
    const academic = parseAcademicClassesResponse({
      classes: [{ id: 1, class_name: 'Grade 6', folder_id: 100 }],
    });
    expect(academic.classes[0]?.folderId).toBe(100);

    const catalogClasses = parseCatalogClassesResponse([
      { id: 2, class: 'Grade 7', folder_id: 200, School_id: 2 },
    ]);
    expect(catalogClasses[0]).toEqual({
      id: 2,
      className: 'Grade 7',
      folderId: 200,
      schoolId: 2,
    });

    const resolvedFromTree = resolveClassFolderId(
      {
        id: 3,
        className: 'Grade 8',
        medium: null,
        folderId: null,
        sectionCount: 0,
        studentStrength: 0,
        sections: [],
      },
      [],
      [
        {
          id: 300,
          name: 'Grade 8 Root',
          parentFolderId: null,
          owner: 'School',
          schoolId: 2,
          classId: 3,
          className: 'Grade 8',
          teacherId: null,
          thumbnailUrl: null,
          itemCount: 0,
          createdBy: null,
        },
      ],
    );
    expect(resolvedFromTree).toBe(300);

    const teachers = getClassTeachers(1, [
      {
        id: 11,
        name: 'A',
        classId: 1,
        className: 'Grade 6',
        medium: null,
        teacherId: 'T01',
        teacherName: 'Prof. Iyer',
        studentStrength: 20,
      },
      {
        id: 12,
        name: 'B',
        classId: 1,
        className: 'Grade 6',
        medium: null,
        teacherId: 'T01',
        teacherName: 'Prof. Iyer',
        studentStrength: 20,
      },
    ]);
    expect(teachers).toEqual([
      { teacherId: 'T01', teacherName: 'Prof. Iyer', sectionNames: ['A', 'B'] },
    ]);

    const view = buildClassFolderAssignmentView({
      classId: 1,
      classFolderId: 100,
      schoolId: 2,
      allClassFolderIds: new Set([100, 200]),
      rootFolders: [],
      classTreeFolders: [],
      flatFolders: [
        {
          id: 301,
          name: 'Science Lab',
          parentFolderId: null,
          fullPath: 'Science Lab',
          owner: 'School',
          schoolId: 2,
        },
        {
          id: 901,
          name: 'Shared',
          parentFolderId: null,
          fullPath: 'Shared',
          owner: 'Superadmin',
          schoolId: null,
        },
      ],
    });
    expect(view.assignableSchoolFolders.map((f) => f.id)).toEqual([301]);
    expect(view.sharedSuperadminFolders.map((f) => f.id)).toEqual([901]);
  });

  it('assigns a school-owned folder to a class via move_folder and keeps Shared Superadmin read-only', async () => {
    const user = userEvent.setup();
    renderPanel(1);

    expect(await screen.findByText('Assigned Content Folders for Grade 6')).toBeInTheDocument();
    expect(await screen.findByText('Mathematics')).toBeInTheDocument();
    expect(screen.getByText(/Prof\. Iyer \(A, B\)/)).toBeInTheDocument();
    expect(screen.getByText(/Shared Superadmin folders \(1\) remain/i)).toBeInTheDocument();

    const folderSelect = screen.getByLabelText(
      /Assign Existing School Folder to Selected Class/i,
    ) as HTMLSelectElement;
    const optionLabels = Array.from(folderSelect.options).map((o) => o.textContent);
    expect(optionLabels).toContain('Science Lab');
    expect(optionLabels).not.toContain('National Olympiad Prep');

    await user.selectOptions(folderSelect, '301');
    await user.click(screen.getByRole('button', { name: /Assign to Class/i }));

    await waitFor(() => {
      expect(mockMoveFolder).toHaveBeenCalledWith({
        folder_id: 301,
        parent_folder_id: 100,
        school_id: 2,
      });
    });
  });
});
