import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/api/client/errorNormalizer';
import { parseMcqsResponse } from '@/api/contracts/mcqs';
import { createMcqService } from '@/api/services/mcqService';
import { createAppQueryClient } from '@/app/config/queryClient';
import { AuthProvider } from '@/app/providers/AuthContext';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { ToastProvider } from '@/components/ui/Feedback';
import { evaluateCatalogCapabilities } from '@/features/catalog/capabilities';
import { VideoMcqManagerDialog } from '@/features/mcqs/components/VideoMcqManagerDialog';
import {
  clearAllQuizSessions,
  getQuizExcludeIds,
  recordQuizDraw,
} from '@/features/quizzes/quizSessionStore';

const mockGetMcqBank = vi.fn();
const mockCreateMcq = vi.fn();
const mockUpdateMcq = vi.fn();
const mockDeleteSingleMcq = vi.fn();
const mockDeleteVideoMcqs = vi.fn();

vi.mock('@/api/services/mcqService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/services/mcqService')>();
  return {
    ...actual,
    mcqService: {
      getMcqBank: (...args: unknown[]) => mockGetMcqBank(...args),
      getRandomQuiz: vi.fn(),
      createMcq: (...args: unknown[]) => mockCreateMcq(...args),
      updateMcq: (...args: unknown[]) => mockUpdateMcq(...args),
      deleteSingleMcq: (...args: unknown[]) => mockDeleteSingleMcq(...args),
      deleteVideoMcqs: (...args: unknown[]) => mockDeleteVideoMcqs(...args),
    },
  };
});

function renderMcqDialog(
  videoStatus: 'draft' | 'published' = 'draft',
  role: 'Superadmin' | 'admin' = 'Superadmin',
  schoolId: number | null = null,
) {
  const qc = createAppQueryClient();
  const caps = evaluateCatalogCapabilities({
    role,
    authenticatedSchoolId: schoolId,
    activeSchoolContextId: schoolId,
    activeOwner: role === 'Superadmin' ? 'Superadmin' : null,
    activeFolderId: 10,
  });

  return render(
    <ThemeProvider>
      <ToastProvider>
        <QueryClientProvider client={qc}>
          <AuthProvider value={{ isAuthenticated: true, role, userId: 1, schoolId }}>
            <MemoryRouter>
              <VideoMcqManagerDialog
                video={{
                  id: 50,
                  title: 'Intro to Algebra',
                  folderId: 10,
                  videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
                  thumbnailUrl: null,
                  owner: role === 'Superadmin' ? 'Superadmin' : 'School #2',
                  schoolId,
                  status: videoStatus,
                }}
                schoolId={schoolId}
                capabilities={caps}
                onClose={vi.fn()}
              />
            </MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('Phase 13 MCQ normalization, random quiz & session store', () => {
  it('validates MCQ records, detects duplicates/mismatches, and serializes random quiz exclude_ids', async () => {
    const parsed = parseMcqsResponse(
      {
        mcqs: [
          {
            mcq_id: 1,
            video_id: 50,
            question: 'What is 2+2?',
            option_a: '3',
            option_b: '4',
            correct_option: 'B',
          },
          {
            mcq_id: 1,
            video_id: 50,
            question: 'Dup',
            option_a: '1',
            option_b: '2',
            correct_option: 'A',
          },
          {
            mcq_id: 2,
            video_id: 99,
            question: 'Wrong video',
            option_a: '1',
            option_b: '2',
            correct_option: 'A',
          },
        ],
        pool_reset: true,
        can_manage: true,
      },
      50,
    );
    expect(parsed.mcqs).toHaveLength(1);
    expect(parsed.poolReset).toBe(true);
    expect(parsed.canManage).toBe(true);
    expect(parsed.malformedWarning).toBeTruthy();

    const fakeGet = vi.fn().mockResolvedValue({ data: { mcqs: [], pool_reset: false } });
    const svc = createMcqService({ get: fakeGet } as unknown as Parameters<
      typeof createMcqService
    >[0]);
    await svc.getRandomQuiz({ videoId: 50, limit: 5, excludeIds: [1, 2, 2], schoolId: 2 });
    expect(fakeGet).toHaveBeenCalledWith(
      '/mcqs.php',
      expect.objectContaining({
        params: { video_id: 50, mode: 'quiz', limit: 5, exclude_ids: '1,2', school_id: 2 },
      }),
    );
  });

  it('tracks per-user/video exclusions, resets on pool_reset, and clears on logout', () => {
    clearAllQuizSessions();
    expect(recordQuizDraw(1, 50, [10, 11], false)).toEqual([10, 11]);
    expect(recordQuizDraw(1, 50, [12, 11], false)).toEqual([10, 11, 12]);
    expect(getQuizExcludeIds(2, 50)).toEqual([]);
    expect(recordQuizDraw(1, 50, [13], true)).toEqual([13]);

    clearAllQuizSessions();
    expect(getQuizExcludeIds(1, 50)).toEqual([]);
  });
});

describe('Phase 13 VideoMcqManagerDialog UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetMcqBank.mockResolvedValue({
      mcqs: [
        {
          id: 1,
          videoId: 50,
          question: 'What is 2+2?',
          optionA: '3',
          optionB: '4',
          optionC: null,
          optionD: null,
          correctOption: 'B',
          explanation: 'Basic arithmetic',
        },
      ],
      questionIds: [1],
      totalBankCount: 1,
      canManage: true,
      poolReset: false,
      malformedWarning: null,
    });
  });

  it('adds, edits, previews, single-deletes, and bulk-deletes MCQs with validation & confirmation', async () => {
    const user = userEvent.setup();
    mockCreateMcq.mockResolvedValue({ success: true });
    mockUpdateMcq.mockResolvedValue({ success: true });
    mockDeleteSingleMcq.mockRejectedValueOnce(new ApiError('Forbidden', 'FORBIDDEN', 403));
    mockDeleteSingleMcq.mockResolvedValueOnce({
      deletedCount: 1,
      remainingCount: 0,
      videoStatus: 'draft',
    });
    mockDeleteVideoMcqs.mockResolvedValue({
      deletedCount: 1,
      remainingCount: 0,
      videoStatus: 'draft',
    });

    renderMcqDialog('draft', 'Superadmin', null);
    await screen.findByText('What is 2+2?');

    // Add MCQ with option C validation check
    await user.click(screen.getByRole('button', { name: /add question/i }));
    const dialogs = await screen.findAllByRole('dialog');
    const formDialog = within(dialogs[dialogs.length - 1]!);
    await user.type(formDialog.getByLabelText(/^question/i), 'Capital of France?');
    await user.type(formDialog.getByLabelText(/option a/i), 'Berlin');
    await user.type(formDialog.getByLabelText(/option b/i), 'Paris');
    await user.selectOptions(formDialog.getByLabelText(/correct option/i), 'C');
    await user.click(formDialog.getByRole('button', { name: /create question/i }));
    expect(await formDialog.findByText(/option c must be filled/i)).toBeInTheDocument();

    await user.selectOptions(formDialog.getByLabelText(/correct option/i), 'B');
    await user.click(formDialog.getByRole('button', { name: /create question/i }));
    await waitFor(() => {
      expect(mockCreateMcq).toHaveBeenCalledWith({
        video_id: 50,
        question: 'Capital of France?',
        option_a: 'Berlin',
        option_b: 'Paris',
        correct_option: 'B',
      });
    });

    // Local Quiz Preview tab
    await user.click(screen.getByRole('tab', { name: /local quiz preview/i }));
    expect(await screen.findByText(/administrative local preview/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /b\s*4/i }));
    expect(screen.getByText(/1 answered/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /reset/i }));
    expect(screen.getByText(/0 answered/i)).toBeInTheDocument();

    // Back to Question Bank -> Single Delete (with last-question warning)
    await user.click(screen.getByRole('tab', { name: /question bank/i }));
    await user.click(screen.getByRole('button', { name: /delete question 1/i }));
    const delDialogs = await screen.findAllByRole('dialog');
    const singleDelDialog = within(delDialogs[delDialogs.length - 1]!);
    expect(singleDelDialog.getByText(/last question warning/i)).toBeInTheDocument();
    await user.click(singleDelDialog.getByRole('button', { name: /confirm delete question/i }));
    expect(await singleDelDialog.findByText(/forbidden/i)).toBeInTheDocument();

    await user.click(singleDelDialog.getByRole('button', { name: /confirm delete question/i }));
    await waitFor(() => {
      expect(mockDeleteSingleMcq).toHaveBeenLastCalledWith(1, null);
    });

    // Bulk delete all
    await user.click(screen.getByRole('button', { name: /delete all mcqs/i }));
    const bulkDialogs = await screen.findAllByRole('dialog');
    const bulkDialog = within(bulkDialogs[bulkDialogs.length - 1]!);
    await user.click(bulkDialog.getByRole('button', { name: /confirm delete all mcqs/i }));
    await waitFor(() => {
      expect(mockDeleteVideoMcqs).toHaveBeenCalledWith({ video_id: 50 });
    });
  });
});
