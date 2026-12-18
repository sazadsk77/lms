import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getDescendantFolderIds,
  parseAllFoldersResponse,
  parseCatalogTreeResponse,
} from '@/api/contracts/catalog';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import { AdminContentLibraryPage } from '@/features/admin/AdminContentLibraryPage';
import { evaluateCatalogCapabilities } from '@/features/catalog/capabilities';
import { MasterLibraryPage } from '@/features/superadmin/MasterLibraryPage';

const mockGetContentGroups = vi.fn();
const mockGetTree = vi.fn();
const mockListAllFolders = vi.fn();
const mockGetCreateFolderMeta = vi.fn();
const mockCreateFolder = vi.fn();
const mockUpdateFolder = vi.fn();
const mockMoveFolder = vi.fn();
const mockDeleteFolder = vi.fn();
const mockListDeleteRequests = vi.fn();
const mockApproveDeleteFolder = vi.fn();
const mockRejectDeleteFolder = vi.fn();
const mockGetSchools = vi.fn();

vi.mock('@/api/services/catalogService', () => ({
  catalogService: {
    getContentGroups: (...args: unknown[]) => mockGetContentGroups(...args),
    getTree: (...args: unknown[]) => mockGetTree(...args),
    listAllFolders: (...args: unknown[]) => mockListAllFolders(...args),
    getCreateFolderMeta: (...args: unknown[]) => mockGetCreateFolderMeta(...args),
    createFolder: (...args: unknown[]) => mockCreateFolder(...args),
    updateFolder: (...args: unknown[]) => mockUpdateFolder(...args),
    moveFolder: (...args: unknown[]) => mockMoveFolder(...args),
    deleteFolder: (...args: unknown[]) => mockDeleteFolder(...args),
    listDeleteRequests: (...args: unknown[]) => mockListDeleteRequests(...args),
    approveDeleteFolder: (...args: unknown[]) => mockApproveDeleteFolder(...args),
    rejectDeleteFolder: (...args: unknown[]) => mockRejectDeleteFolder(...args),
  },
}));

vi.mock('@/api/services/superadminService', () => ({
  superadminService: {
    getSchools: (...args: unknown[]) => mockGetSchools(...args),
    getContentGroups: (...args: unknown[]) => mockGetContentGroups(...args),
  },
}));

function renderCatalog(
  ui: React.ReactElement,
  role: 'Superadmin' | 'admin' = 'Superadmin',
  schoolId: number | null = null,
) {
  const qc = createAppQueryClient();
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <AuthProvider value={{ isAuthenticated: true, role, userId: 1, schoolId }}>
            <MemoryRouter>{ui}</MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('Phase 10 Catalog tree normalization & capabilities', () => {
  it('detects duplicate IDs, self-cycles, and computes cycle-safe descendants', () => {
    const dupTree = parseCatalogTreeResponse(
      {
        folders: [
          { folder_id: 10, folder_name: 'Math', parent_folder_id: null },
          { folder_id: 10, folder_name: 'Math Dup', parent_folder_id: null },
        ],
        videos: [{ video_id: 5, title: 'Intro', status: 'draft' }],
      },
      0,
    );
    expect(dupTree.folders).toHaveLength(1);
    expect(dupTree.malformedError).toMatch(/duplicate folder identifier/i);
    expect(dupTree.videos[0]?.status).toBe('draft');

    const cycleTree = parseCatalogTreeResponse(
      { folders: [{ folder_id: 20, folder_name: 'Self', parent_folder_id: 20 }] },
      0,
    );
    expect(cycleTree.malformedError).toMatch(/cyclic folder/i);

    const parsedAll = parseAllFoldersResponse({
      folders: [
        { folder_id: 1, folder_name: 'RootA', parent_folder_id: null, full_path: 'RootA' },
        { folder_id: 2, folder_name: 'ChildB', parent_folder_id: 1, full_path: 'RootA / ChildB' },
        {
          folder_id: 3,
          folder_name: 'GrandC',
          parent_folder_id: 2,
          full_path: 'RootA / ChildB / GrandC',
        },
      ],
    });
    const descendants = getDescendantFolderIds(parsedAll.folders, 1);
    expect(descendants.has(2)).toBe(true);
    expect(descendants.has(3)).toBe(true);
  });

  it('evaluates ownership & role capabilities fail-closed', () => {
    expect(
      evaluateCatalogCapabilities({
        role: 'Superadmin',
        authenticatedSchoolId: null,
        activeSchoolContextId: null,
        activeOwner: 'Superadmin',
      }).canCreate,
    ).toBe(true);

    const sharedForAdmin = evaluateCatalogCapabilities({
      role: 'admin',
      authenticatedSchoolId: 2,
      activeSchoolContextId: 2,
      activeOwner: 'Superadmin',
    });
    expect(sharedForAdmin.canBrowse).toBe(true);
    expect(sharedForAdmin.canCreate).toBe(false);
    expect(sharedForAdmin.canDelete).toBe(false);

    const missingSchoolAdmin = evaluateCatalogCapabilities({
      role: 'admin',
      authenticatedSchoolId: null,
      activeSchoolContextId: null,
      activeOwner: null,
    });
    expect(missingSchoolAdmin.canBrowse).toBe(false);
  });
});

describe('Phase 10 Master Library & School Admin Content Library UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSchools.mockResolvedValue({ schools: [], totalCount: 0 });
    mockGetContentGroups.mockResolvedValue({
      groups: [
        {
          key: 'superadmin',
          label: 'Superadmin Master Library',
          owner: 'Superadmin',
          schoolId: null,
        },
        { key: 'school-2', label: 'School #2', owner: 'School #2', schoolId: 2 },
      ],
    });
    mockGetTree.mockResolvedValue({
      folderId: 0,
      folders: [
        {
          id: 10,
          name: 'Science',
          parentFolderId: null,
          owner: 'Superadmin',
          schoolId: null,
          classId: null,
          className: 'Grade 6',
          teacherId: null,
          thumbnailUrl: null,
          itemCount: 0,
          createdBy: 'Superadmin',
        },
      ],
      videos: [],
      breadcrumbs: [],
      malformedError: null,
    });
    mockListAllFolders.mockResolvedValue({
      folders: [
        {
          id: 10,
          name: 'Science',
          parentFolderId: null,
          fullPath: 'Science',
          owner: 'Superadmin',
          schoolId: null,
        },
        {
          id: 11,
          name: 'Physics',
          parentFolderId: 10,
          fullPath: 'Science / Physics',
          owner: 'Superadmin',
          schoolId: null,
        },
        {
          id: 12,
          name: 'Archive',
          parentFolderId: null,
          fullPath: 'Archive',
          owner: 'Superadmin',
          schoolId: null,
        },
      ],
      hasCycle: false,
    });
    mockGetCreateFolderMeta.mockResolvedValue({
      classes: [{ id: 1, name: 'Grade 6' }],
      teachers: [],
    });
    mockListDeleteRequests.mockResolvedValue([
      {
        id: 4,
        folderId: 99,
        folderName: 'Old Chapter',
        teacherName: 'Prof. Iyer',
        schoolId: 2,
        reason: 'Outdated',
        status: 'pending',
        createdAt: null,
      },
    ]);
  });

  it('supports Superadmin folder creation, move cycle exclusion, deletion, and request approval', async () => {
    const user = userEvent.setup();
    mockCreateFolder.mockResolvedValue({ success: true });
    mockMoveFolder.mockResolvedValue({ success: true });
    mockDeleteFolder.mockResolvedValue({ success: true });
    mockApproveDeleteFolder.mockResolvedValue({ success: true });

    renderCatalog(<MasterLibraryPage />, 'Superadmin', null);
    await screen.findByText('Science');

    // Create folder
    await user.click(screen.getByRole('button', { name: /new folder/i }));
    const createDialog = within(await screen.findByRole('dialog'));
    await user.type(createDialog.getByLabelText(/folder name/i), 'Biology');
    await user.click(createDialog.getByRole('button', { name: /^create folder$/i }));
    await waitFor(() => {
      expect(mockCreateFolder).toHaveBeenCalledWith(
        expect.objectContaining({ folder_name: 'Biology', parent_folder_id: null }),
      );
    });

    // Move folder excludes self (10) & descendant (11), allows Archive (12)
    await user.click(screen.getByRole('button', { name: /move science/i }));
    const moveDialog = within(await screen.findByRole('dialog'));
    await moveDialog.findByRole('option', { name: 'Archive' });
    expect(moveDialog.queryByRole('option', { name: 'Science / Physics' })).not.toBeInTheDocument();
    await user.selectOptions(moveDialog.getByLabelText(/destination parent/i), '12');
    await user.click(moveDialog.getByRole('button', { name: /review move/i }));
    await user.click(moveDialog.getByRole('button', { name: /confirm move/i }));
    await waitFor(() => {
      expect(mockMoveFolder).toHaveBeenCalledWith(
        expect.objectContaining({ folder_id: 10, parent_folder_id: 12 }),
      );
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Approve deletion request
    await user.click(screen.getByRole('tab', { name: /deletion requests/i }));
    await screen.findByText('Old Chapter');
    await user.click(screen.getByRole('button', { name: /approve deletion for old chapter/i }));
    const approveDialog = within(await screen.findByRole('dialog'));
    await user.click(approveDialog.getByRole('button', { name: /confirm approve & delete/i }));
    await waitFor(() => {
      expect(mockApproveDeleteFolder).toHaveBeenCalledWith({ request_id: 4, school_id: 2 });
    });
  });

  it('enforces read-only mode on Shared Superadmin content in School Admin Content Library', async () => {
    const user = userEvent.setup();
    renderCatalog(<AdminContentLibraryPage />, 'admin', 2);

    await screen.findByText('Science');
    expect(screen.getByRole('button', { name: /new folder/i })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/content source/i), 'Superadmin');
    expect(await screen.findByText(/shared superadmin content is read-only/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /new folder/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete science/i })).not.toBeInTheDocument();
  });

  it('ADMIN-UI-001: hides redundant numeric subtitles, resolves Class #12 from metadata, centers cards, and preserves actions', async () => {
    const user = userEvent.setup();
    mockGetCreateFolderMeta.mockResolvedValue({
      classes: [{ id: 12, name: 'Class 12' }],
      teachers: [],
    });

    mockGetTree.mockImplementation(async (params: { folderId: number; owner: string | null }) => {
      if (params.owner === 'Superadmin') {
        return {
          folderId: 0,
          breadcrumbs: [],
          malformedError: null,
          folders: [
            {
              id: 201,
              name: 'Class 2',
              parentFolderId: 0,
              owner: 'Superadmin',
              schoolId: null,
              classId: 2,
              className: '2',
              sectionId: null,
              teacherId: null,
              thumbnailUrl: null,
              itemCount: null,
              createdBy: null,
            },
            {
              id: 202,
              name: 'Python',
              parentFolderId: 0,
              owner: 'Superadmin',
              schoolId: null,
              classId: 10,
              className: '10',
              sectionId: null,
              teacherId: null,
              thumbnailUrl: null,
              itemCount: null,
              createdBy: null,
            },
          ],
          videos: [],
        };
      }

      if (params.folderId === 101) {
        return {
          folderId: 101,
          breadcrumbs: [{ id: 101, name: 'Class 1' }],
          malformedError: null,
          folders: [
            {
              id: 102,
              name: 'Mathematics',
              parentFolderId: 101,
              owner: null,
              schoolId: 2,
              classId: 1,
              className: '1',
              sectionId: null,
              teacherId: null,
              thumbnailUrl: null,
              itemCount: null,
              createdBy: null,
            },
          ],
          videos: [],
        };
      }

      return {
        folderId: 0,
        breadcrumbs: [],
        malformedError: null,
        folders: [
          {
            id: 101,
            name: 'Class 1',
            parentFolderId: 0,
            owner: null,
            schoolId: 2,
            classId: 1,
            className: '1',
            sectionId: null,
            teacherId: null,
            thumbnailUrl: null,
            itemCount: null,
            createdBy: null,
          },
          {
            id: 103,
            name: 'Class #12',
            parentFolderId: 0,
            owner: null,
            schoolId: 2,
            classId: 12,
            className: '#12',
            sectionId: null,
            teacherId: null,
            thumbnailUrl: null,
            itemCount: null,
            createdBy: null,
          },
          {
            id: 104,
            name: 'Class #99',
            parentFolderId: 0,
            owner: null,
            schoolId: 2,
            classId: 99,
            className: null,
            sectionId: null,
            teacherId: null,
            thumbnailUrl: null,
            itemCount: null,
            createdBy: null,
          },
        ],
        videos: [],
      };
    });

    renderCatalog(<AdminContentLibraryPage />, 'admin', 2);

    // Root Grid View: real names preserved, fallback Class #12 resolved via metadata, unknown Class #99 not invented
    expect(await screen.findByText('Class 1')).toBeInTheDocument();
    expect(await screen.findByText('Class 12')).toBeInTheDocument();
    expect(screen.getByText('Class #99')).toBeInTheDocument();
    expect(screen.queryByText('1')).not.toBeInTheDocument();
    expect(screen.queryByText('#12')).not.toBeInTheDocument();

    // Vertically centered folder card title & icons
    const class1Btn = screen.getByRole('button', { name: 'Class 1' });
    expect(class1Btn).toHaveClass('items-center');
    expect(class1Btn.parentElement).toHaveClass('items-center');

    // All 5 School Content folder actions preserved
    expect(screen.getByRole('button', { name: 'Details for Class 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Manage access for Class 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rename Class 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move Class 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete Class 1' })).toBeInTheDocument();

    // List View hides subtitles too
    await user.click(screen.getByRole('button', { name: 'List view' }));
    expect(screen.getByText('Class 1')).toBeInTheDocument();
    expect(screen.getByText('Class 12')).toBeInTheDocument();
    expect(screen.queryByText('1')).not.toBeInTheDocument();
    expect(screen.queryByText('#12')).not.toBeInTheDocument();

    // Nested folder hides numeric subtitle
    await user.click(screen.getByRole('button', { name: 'Class 1' }));
    expect(await screen.findByText('Mathematics')).toBeInTheDocument();
    expect(screen.queryByText('1')).not.toBeInTheDocument();

    // Shared Library (Superadmin) hides numeric subtitles in Grid and List views
    await user.selectOptions(screen.getByLabelText(/content source/i), 'Superadmin');
    expect(await screen.findByText('Class 2')).toBeInTheDocument();
    expect(screen.getByText('Python')).toBeInTheDocument();
    expect(screen.queryByText('2')).not.toBeInTheDocument();
    expect(screen.queryByText('10')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Grid view' }));
    expect(screen.getByText('Class 2')).toBeInTheDocument();
    expect(screen.getByText('Python')).toBeInTheDocument();
    expect(screen.queryByText('2')).not.toBeInTheDocument();
    expect(screen.queryByText('10')).not.toBeInTheDocument();
  });
});
