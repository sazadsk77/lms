import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/client/errorNormalizer';
import { parseAllFoldersResponse, parseCatalogTreeResponse } from '@/api/contracts/catalog';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import { AdminContentLibraryPage } from '@/features/admin/AdminContentLibraryPage';
import { evaluateCatalogCapabilities } from '@/features/catalog/capabilities';
import { MasterLibraryPage } from '@/features/superadmin/MasterLibraryPage';
import { validateSafeMediaUrl } from '@/utils/videoUrl';

const mockGetContentGroups = vi.fn();
const mockGetTree = vi.fn();
const mockListAllFolders = vi.fn();
const mockGetCreateFolderMeta = vi.fn();
const mockListDeleteRequests = vi.fn();
const mockGetSchools = vi.fn();

const mockAddVideo = vi.fn();
const mockUpdateVideo = vi.fn();
const mockMoveVideo = vi.fn();
const mockDeleteVideo = vi.fn();

vi.mock('@/api/services/catalogService', () => ({
  catalogService: {
    getContentGroups: (...args: unknown[]) => mockGetContentGroups(...args),
    getTree: (...args: unknown[]) => mockGetTree(...args),
    listAllFolders: (...args: unknown[]) => mockListAllFolders(...args),
    getCreateFolderMeta: (...args: unknown[]) => mockGetCreateFolderMeta(...args),
    listDeleteRequests: (...args: unknown[]) => mockListDeleteRequests(...args),
  },
}));

vi.mock('@/api/services/videoService', () => ({
  videoService: {
    addVideo: (...args: unknown[]) => mockAddVideo(...args),
    updateVideo: (...args: unknown[]) => mockUpdateVideo(...args),
    moveVideo: (...args: unknown[]) => mockMoveVideo(...args),
    deleteVideo: (...args: unknown[]) => mockDeleteVideo(...args),
  },
}));

vi.mock('@/api/services/superadminService', () => ({
  superadminService: {
    getSchools: (...args: unknown[]) => mockGetSchools(...args),
    getContentGroups: (...args: unknown[]) => mockGetContentGroups(...args),
  },
}));

function renderLibrary(
  ui: React.ReactElement,
  role: 'Superadmin' | 'admin' = 'Superadmin',
  schoolId: number | null = null,
  initialRoute = '/superadmin/library?folder_id=10',
) {
  const qc = createAppQueryClient();
  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <AuthProvider value={{ isAuthenticated: true, role, userId: 1, schoolId }}>
            <MemoryRouter initialEntries={[initialRoute]}>{ui}</MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('Phase 11 Video URL validation, Phase 10 cycle check & normalization', () => {
  it('validates legitimate YouTube and external URLs while rejecting deceptive/unsafe URLs', () => {
    expect(validateSafeMediaUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ').valid).toBe(true);
    expect(validateSafeMediaUrl('https://youtu.be/dQw4w9WgXcQ').isYouTube).toBe(true);
    expect(validateSafeMediaUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ').isYouTube).toBe(true);
    expect(validateSafeMediaUrl('https://www.youtube.com/embed/dQw4w9WgXcQ').isYouTube).toBe(true);
    expect(validateSafeMediaUrl('https://cdn.example.com/lectures/123?token=abc').valid).toBe(true);

    expect(validateSafeMediaUrl('https://youtube.com.evil.example/watch?v=123456').valid).toBe(
      true,
    );
    expect(validateSafeMediaUrl('https://youtube.com.evil.example/watch?v=123456').isYouTube).toBe(
      false,
    );
    expect(validateSafeMediaUrl('javascript:alert(1)').valid).toBe(false);
    expect(validateSafeMediaUrl('data:text/html,hi').valid).toBe(false);
    expect(validateSafeMediaUrl('file:///C:/video.mp4').valid).toBe(false);
    expect(validateSafeMediaUrl('blob:https://example.com/1').valid).toBe(false);
    expect(validateSafeMediaUrl('vbscript:msgbox(1)').valid).toBe(false);
    expect(validateSafeMediaUrl('https://user:pass@example.com/vid.mp4').valid).toBe(false);
  });

  it('detects multi-folder cycles and normalizes video records safely', () => {
    const multiCycle = parseAllFoldersResponse({
      folders: [
        { folder_id: 1, folder_name: 'A', parent_folder_id: 2 },
        { folder_id: 2, folder_name: 'B', parent_folder_id: 1 },
      ],
    });
    expect(multiCycle.hasCycle).toBe(true);

    const tree = parseCatalogTreeResponse(
      {
        folders: [],
        videos: [
          { video_id: 5, title: 'Unknown Status Vid', video_url: 'https://youtu.be/dQw4w9WgXcQ' },
          { video_id: 5, title: 'Dup Vid', video_url: 'https://youtu.be/dQw4w9WgXcQ' },
        ],
      },
      10,
    );
    expect(tree.videos).toHaveLength(1);
    expect(tree.videos[0]?.status).toBe('unknown');
    expect(tree.malformedError).toMatch(/duplicate video identifier/i);
  });

  it('gates video creation at root (folderId=0) and blocks shared content mutations', () => {
    const rootCaps = evaluateCatalogCapabilities({
      role: 'Superadmin',
      authenticatedSchoolId: null,
      activeSchoolContextId: null,
      activeOwner: 'Superadmin',
      activeFolderId: 0,
    });
    expect(rootCaps.canAddVideo).toBe(false);

    const folderCaps = evaluateCatalogCapabilities({
      role: 'Superadmin',
      authenticatedSchoolId: null,
      activeSchoolContextId: null,
      activeOwner: 'Superadmin',
      activeFolderId: 10,
    });
    expect(folderCaps.canAddVideo).toBe(true);

    const adminShared = evaluateCatalogCapabilities({
      role: 'admin',
      authenticatedSchoolId: 2,
      activeSchoolContextId: 2,
      activeOwner: 'Superadmin',
      activeFolderId: 10,
    });
    expect(adminShared.canAddVideo).toBe(false);
    expect(adminShared.canEditVideo).toBe(false);
    expect(adminShared.canMoveVideo).toBe(false);
    expect(adminShared.canDeleteVideo).toBe(false);
  });
});

describe('Phase 11 Video Management UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSchools.mockResolvedValue({ schools: [], totalCount: 0 });
    mockGetContentGroups.mockResolvedValue({
      groups: [
        {
          key: 'superadmin',
          name: 'Superadmin Master Library',
          owner: 'Superadmin',
          ownerType: 'Superadmin',
          schoolId: null,
          folderCount: 1,
          videoCount: 1,
        },
      ],
    });
    mockGetTree.mockResolvedValue({
      folderId: 10,
      folders: [],
      videos: [
        {
          id: 50,
          title: 'Intro to Algebra',
          folderId: 10,
          videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          thumbnailUrl: null,
          owner: 'Superadmin',
          schoolId: null,
          status: 'draft',
        },
      ],
      breadcrumbs: [{ id: 10, name: 'Mathematics' }],
      malformedError: null,
    });
    mockListAllFolders.mockResolvedValue({
      folders: [
        {
          id: 10,
          name: 'Mathematics',
          parentFolderId: null,
          fullPath: 'Mathematics',
          owner: 'Superadmin',
          schoolId: null,
        },
        {
          id: 12,
          name: 'Physics',
          parentFolderId: null,
          fullPath: 'Physics',
          owner: 'Superadmin',
          schoolId: null,
        },
      ],
      hasCycle: false,
    });
    mockListDeleteRequests.mockResolvedValue([]);
  });

  it('adds, edits, moves, and deletes a video in an authorized folder with validation & confirmation', async () => {
    const user = userEvent.setup();
    mockAddVideo.mockResolvedValue({ success: true, video_id: 51 });
    mockUpdateVideo.mockResolvedValue({ success: true });
    mockMoveVideo.mockResolvedValue({ success: true });
    mockDeleteVideo.mockRejectedValueOnce(new ApiError('Forbidden', 'FORBIDDEN', 403));
    mockDeleteVideo.mockResolvedValueOnce({ success: true });

    renderLibrary(<MasterLibraryPage />, 'Superadmin', null, '/superadmin/library?folder_id=10');
    await screen.findByText('Intro to Algebra');

    // Add video with unsafe URL check first
    await user.click(screen.getByRole('button', { name: /add video/i }));
    const addDialog = within(await screen.findByRole('dialog'));
    await user.type(addDialog.getByLabelText(/video title/i), 'Linear Equations');
    await user.type(addDialog.getByLabelText(/video url/i), 'javascript:alert(1)');
    await user.click(addDialog.getByRole('button', { name: /^add video$/i }));
    expect(await addDialog.findByText(/unsupported url scheme/i)).toBeInTheDocument();

    fireEvent.change(addDialog.getByLabelText(/video url/i), {
      target: { value: 'https://youtu.be/dQw4w9WgXcQ' },
    });
    await user.click(addDialog.getByRole('button', { name: /^add video$/i }));
    await waitFor(() => {
      expect(mockAddVideo).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Linear Equations',
          video_url: 'https://youtu.be/dQw4w9WgXcQ',
          folder_id: 10,
        }),
      );
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Edit video
    await user.click(screen.getByRole('button', { name: /edit video intro to algebra/i }));
    const editDialog = within(await screen.findByRole('dialog'));
    await user.clear(editDialog.getByLabelText(/video title/i));
    await user.type(editDialog.getByLabelText(/video title/i), 'Algebra Part 1');
    await user.click(editDialog.getByRole('button', { name: /save changes/i }));
    await waitFor(() => {
      expect(mockUpdateVideo).toHaveBeenCalledWith(
        expect.objectContaining({ video_id: 50, folder_id: 10, title: 'Algebra Part 1' }),
      );
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Move video
    await user.click(screen.getByRole('button', { name: /move video intro to algebra/i }));
    const moveDialog = within(await screen.findByRole('dialog'));
    await moveDialog.findByRole('option', { name: 'Physics' });
    await user.selectOptions(moveDialog.getByLabelText(/target folder/i), '12');
    await user.click(moveDialog.getByRole('button', { name: /review move/i }));
    await user.click(moveDialog.getByRole('button', { name: /confirm move/i }));
    await waitFor(() => {
      expect(mockMoveVideo).toHaveBeenCalledWith(
        expect.objectContaining({ video_id: 50, target_folder_id: 12 }),
      );
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Delete video (403 then success)
    await user.click(screen.getByRole('button', { name: /delete video intro to algebra/i }));
    const delDialog = within(await screen.findByRole('dialog'));
    await user.click(delDialog.getByRole('button', { name: /confirm delete video/i }));
    expect(await delDialog.findByText(/forbidden/i)).toBeInTheDocument();

    await user.click(delDialog.getByRole('button', { name: /confirm delete video/i }));
    await waitFor(() => {
      expect(mockDeleteVideo).toHaveBeenLastCalledWith({ vid: 50, folder_id: 10 });
    });
  });

  it('denies video mutations on Shared Superadmin content in School Admin Content Library', async () => {
    const user = userEvent.setup();
    renderLibrary(<AdminContentLibraryPage />, 'admin', 2, '/admin/content?folder_id=10');

    await screen.findByText('Intro to Algebra');
    expect(screen.getByRole('button', { name: /add video/i })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/content source/i), 'Superadmin');
    expect(await screen.findByText(/shared superadmin content is read-only/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /add video/i })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /edit video intro to algebra/i }),
    ).not.toBeInTheDocument();
  });
});
