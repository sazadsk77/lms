import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { teacherService } from '@/api/services/teacherService';
import { SubjectsPage } from '@/features/admin/academics/SubjectsPage';

vi.mock('@/app/providers/AuthContext', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    isInitializing: false,
    role: 'admin',
    userId: 50,
    schoolId: 7,
    user: {
      id: 50,
      role: 'admin',
      name: 'Admin User',
      schoolId: 7,
      username: 'admin',
      admId: null,
      raw: {},
    },
    availableRoles: ['admin'],
    login: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
  }),
}));

function renderSubjectsPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <SubjectsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Subject Management API Audit — Read-Only SubjectsPage', () => {
  it('displays backend subjects, associated teachers, search filtering, and details modal without fake CRUD', async () => {
    const spy = vi.spyOn(teacherService, 'getTeacherOnboardingData').mockResolvedValueOnce({
      subjects: [
        { id: 10, name: 'Mathematics' },
        { id: 11, name: 'Physics' },
      ],
      teachers: [
        {
          id: 101,
          name: 'Ms. Rao',
          sctId: 'T01',
          sctNumber: '1',
          subjectId: 10,
          subjectName: 'Mathematics',
          qualification: 'M.Sc',
          mobileNo: null,
          schoolId: 7,
        },
      ],
      nextSctId: 'T02',
      nextSctNumber: '2',
      totalTeachers: 1,
    });

    renderSubjectsPage();

    expect(await screen.findByText('Mathematics')).toBeInTheDocument();
    expect(screen.getByText('Physics')).toBeInTheDocument();
    expect(screen.getByText('Ms. Rao')).toBeInTheDocument();
    expect(screen.getByText('No teachers onboarded')).toBeInTheDocument();

    // No unsupported subject CRUD buttons
    expect(screen.queryByRole('button', { name: /add subject/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete subject/i })).not.toBeInTheDocument();

    // Search filter
    fireEvent.change(screen.getByLabelText(/search subjects/i), { target: { value: 'Math' } });
    expect(screen.getByText('Mathematics')).toBeInTheDocument();
    expect(screen.queryByText('Physics')).not.toBeInTheDocument();

    // Details modal
    fireEvent.click(screen.getByRole('button', { name: /details/i }));
    expect(await screen.findByText(/associated teachers \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText(/staff code: t01/i)).toBeInTheDocument();

    spy.mockRestore();
  });

  it('displays error state when backend subject retrieval fails', async () => {
    const spy = vi
      .spyOn(teacherService, 'getTeacherOnboardingData')
      .mockRejectedValueOnce(new Error('Network down'));

    renderSubjectsPage();
    expect(await screen.findByText(/unable to load subjects/i)).toBeInTheDocument();
    spy.mockRestore();
  });
});
