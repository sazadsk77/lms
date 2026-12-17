import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { AxiosInstance } from 'axios';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import {
  getTimetableCellKey,
  parseAvailableTeachersResponse,
  parseTimetableResponse,
} from '@/api/contracts/timetable';
import { createTimetableService } from '@/api/services/timetableService';
import { ToastProvider } from '@/components/ui/Feedback';
import { evaluateTimetableCapabilities } from '@/features/timetable/capabilities';
import { AssignTimetableSlotDialog } from '@/features/timetable/components/AssignTimetableSlotDialog';
import { RemoveTimetableSlotDialog } from '@/features/timetable/components/RemoveTimetableSlotDialog';
import { TimetableConfigurationDialog } from '@/features/timetable/components/TimetableConfigurationDialog';
import { TimetableDailySchedule } from '@/features/timetable/components/TimetableScheduleViews';

const mockAuthState = {
  isAuthenticated: true,
  isInitializing: false,
  role: 'admin' as const,
  userId: 50,
  schoolId: 7,
  user: {
    id: 50,
    role: 'admin' as const,
    name: 'Admin User',
    schoolId: 7,
    schoolName: 'Sunrise Public School',
  },
  availableRoles: ['admin'] as const,
  login: vi.fn(),
  logout: vi.fn(),
  refreshUser: vi.fn(),
};

vi.mock('@/app/providers/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ToastProvider>{ui}</ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Phase 14 Timetable Contracts & Normalization', () => {
  it('normalizes valid timetable config, subjects, entries, and confirmed empty slots', () => {
    const parsed = parseTimetableResponse(
      {
        school_id: 7,
        class_id: 1,
        section_id: 11,
        config: { num_periods: 2, same_for_all_days: false },
        subjects: [{ subject_id: 10, subject_name: 'Mathematics' }],
        teachers: [{ teacher_id: 20, name: 'Ms. Rao', subject_id: 10 }],
        entries: [
          {
            id: 101,
            school_id: 7,
            class_id: 1,
            section_id: 11,
            day_of_week: 'Monday',
            period_no: 1,
            subject_id: 10,
            teacher_id: 20,
          },
        ],
      },
      { expectedSchoolId: 7, expectedClassId: 1, expectedSectionId: 11 },
    );

    expect(parsed.config.isConfigured).toBe(true);
    expect(parsed.config.numPeriods).toBe(2);
    expect(parsed.entries).toHaveLength(1);
    expect(parsed.cellsByKey[getTimetableCellKey('Monday', 1)]?.status).toBe('assigned');
    expect(parsed.cellsByKey[getTimetableCellKey('Monday', 1)]?.entry?.teacherName).toBe('Ms. Rao');
    expect(parsed.cellsByKey[getTimetableCellKey('Monday', 2)]?.status).toBe('empty');
    expect(parsed.validationIssues).toHaveLength(0);
  });

  it('rejects contradictory school_id and HTTP 200 business failures', () => {
    expect(() =>
      parseTimetableResponse({ school_id: 99, entries: [] }, { expectedSchoolId: 7 }),
    ).toThrow(/contradictory school context/i);

    expect(() =>
      parseTimetableResponse({ success: false, message: 'Unauthorized school' }),
    ).toThrow(/unauthorized school/i);
  });

  it('detects duplicate/conflicting slots, invalid days, invalid periods, and malformed num_periods', () => {
    const parsed = parseTimetableResponse({
      school_id: 7,
      config: { num_periods: 2 },
      entries: [
        {
          id: 1,
          day_of_week: 'Monday',
          period_no: 1,
          subject_id: 10,
          subject_name: 'Math',
          teacher_id: 20,
        },
        {
          id: 2,
          day_of_week: 'Monday',
          period_no: 1,
          subject_id: 11,
          subject_name: 'Science',
          teacher_id: 21,
        },
        {
          id: 3,
          day_of_week: 'Sunday',
          period_no: 1,
          subject_id: 10,
          subject_name: 'Math',
        },
        {
          id: 4,
          day_of_week: 'Tuesday',
          period_no: 9,
          subject_id: 10,
          subject_name: 'Math',
        },
      ],
    });

    expect(parsed.cellsByKey[getTimetableCellKey('Monday', 1)]?.status).toBe('conflict');
    expect(parsed.validationIssues.length).toBeGreaterThanOrEqual(3);

    const badConfig = parseTimetableResponse({ config: { num_periods: 25 }, entries: [] });
    expect(badConfig.config.isConfigured).toBe(false);
    expect(badConfig.validationIssues[0]).toMatch(/invalid num_periods/i);
  });

  it('derives period count from entries when config.num_periods is omitted', () => {
    const parsed = parseTimetableResponse({
      school_id: 7,
      entries: [
        {
          id: 11,
          day_of_week: 'Monday',
          period_no: 4,
          subject_id: 10,
          subject_name: 'Physics',
        },
      ],
    });
    expect(parsed.config.isConfigured).toBe(true);
    expect(parsed.config.numPeriods).toBe(4);
    expect(parsed.entries).toHaveLength(1);
  });

  it('unwraps nested data envelope and periods_per_day config aliases (BUG-001)', () => {
    const parsed = parseTimetableResponse({
      success: true,
      data: {
        school_id: 7,
        config: { periods_per_day: 6, same_for_all_days: true },
        subjects: [{ subject_id: 10, subject_name: 'Mathematics' }],
        entries: [],
      },
    });
    expect(parsed.config.isConfigured).toBe(true);
    expect(parsed.config.numPeriods).toBe(6);
    expect(parsed.config.sameForAllDays).toBe(true);
    expect(parsed.subjects).toHaveLength(1);
  });

  it('distinguishes bookedCount 0 from missing in available_teachers response', () => {
    const res = parseAvailableTeachersResponse({
      available_teachers: [{ teacher_id: 5, name: 'Mr. Das', sct_id: 'T05' }],
      booked_count: 0,
    });
    expect(res.availableTeachers).toHaveLength(1);
    expect(res.bookedCount).toBe(0);

    const missingCount = parseAvailableTeachersResponse({ available_teachers: [] });
    expect(missingCount.bookedCount).toBeNull();
  });
});

describe('Phase 14 Capabilities & Service', () => {
  it('enforces fail-closed role and schoolId permissions', () => {
    expect(
      evaluateTimetableCapabilities({
        role: 'admin',
        schoolId: 7,
        hasValidClassAndSection: true,
      }),
    ).toEqual({
      canReadTimetable: true,
      canReadAvailableTeachers: true,
      canAssignSlots: true,
      canReplaceSlots: false,
      canRemoveSlots: true,
      canReadConfig: true,
      canSaveConfig: true,
    });

    expect(
      evaluateTimetableCapabilities({
        role: 'student',
        schoolId: 7,
        hasValidClassAndSection: true,
      }),
    ).toEqual({
      canReadTimetable: true,
      canReadAvailableTeachers: false,
      canAssignSlots: false,
      canReplaceSlots: false,
      canRemoveSlots: false,
      canReadConfig: false,
      canSaveConfig: false,
    });

    expect(
      evaluateTimetableCapabilities({
        role: 'admin',
        schoolId: null,
        hasValidClassAndSection: true,
      }).canReadTimetable,
    ).toBe(false);

    expect(
      evaluateTimetableCapabilities({
        role: 'Superadmin',
        schoolId: 7,
        hasValidClassAndSection: true,
      }).canAssignSlots,
    ).toBe(false);
  });

  it('sends exact documented parameters and payloads through createTimetableService', async () => {
    const get = vi.fn().mockResolvedValue({ data: { school_id: 7, config: { num_periods: 4 } } });
    const post = vi.fn().mockResolvedValue({ data: { success: true, id: 55 } });
    const del = vi.fn().mockResolvedValue({ data: { success: true } });
    const service = createTimetableService({ get, post, delete: del } as unknown as AxiosInstance);

    const controller = new AbortController();
    await service.getTimetable({ school_id: 7, class_id: 1, section_id: 2 }, {}, controller.signal);
    expect(get).toHaveBeenCalledWith('/timetable.php', {
      params: { school_id: 7, class_id: 1, section_id: 2 },
      signal: controller.signal,
    });

    get.mockResolvedValueOnce({ data: { available_teachers: [], booked_count: 1 } });
    await service.getAvailableTeachers({
      school_id: 7,
      period_no: 2,
      subject_id: 10,
      day_of_week: 'Tuesday',
      same_for_all_days: 0,
    });
    expect(get).toHaveBeenLastCalledWith('/timetable.php?action=available_teachers', {
      params: {
        school_id: 7,
        period_no: 2,
        subject_id: 10,
        same_for_all_days: 0,
        day_of_week: 'Tuesday',
      },
    });

    await service.assignTimetableSlot({
      school_id: 7,
      class_id: 1,
      section_id: 2,
      day_of_week: 'Tuesday',
      period_no: 2,
      subject_id: 10,
      teacher_id: 20,
      same_for_all_days: false,
    });
    expect(post).toHaveBeenCalledWith('/timetable.php', {
      school_id: 7,
      class_id: 1,
      section_id: 2,
      day_of_week: 'Tuesday',
      period_no: 2,
      subject_id: 10,
      teacher_id: 20,
      same_for_all_days: false,
    });

    await service.removeTimetableSlot({ id: 55, school_id: 7, all_days: 0 });
    expect(del).toHaveBeenCalledWith('/timetable.php', {
      params: { id: 55, school_id: 7, all_days: 0 },
    });

    await service.saveTimetableConfig({ school_id: 7, num_periods: 6, same_for_all_days: true });
    expect(post).toHaveBeenLastCalledWith('/timetable.php?action=save_config', {
      school_id: 7,
      num_periods: 6,
      same_for_all_days: true,
    });
  });
});

describe('Phase 14 Timetable Dialogs & Daily View', () => {
  it('requires confirmation when changing existing timetable configuration', async () => {
    const onSaveConfig = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(
      <TimetableConfigurationDialog
        open
        onOpenChange={vi.fn()}
        schoolId={7}
        currentConfig={{
          schoolId: 7,
          numPeriods: 6,
          sameForAllDays: false,
          days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
          periods: [],
          isConfigured: true,
        }}
        isSubmitting={false}
        onSaveConfig={onSaveConfig}
        onRefreshState={vi.fn()}
      />,
    );

    const input = screen.getByLabelText(/periods per day/i);
    fireEvent.change(input, { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: /save configuration/i }));

    expect(await screen.findByText(/confirm configuration change/i)).toBeInTheDocument();
    expect(onSaveConfig).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /confirm & save config/i }));
    await waitFor(() => {
      expect(onSaveConfig).toHaveBeenCalledWith({
        school_id: 7,
        num_periods: 5,
        same_for_all_days: false,
      });
    });
  });

  it('requires subject before teacher availability and handles slot removal confirmation', async () => {
    const onAssignSlot = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(
      <AssignTimetableSlotDialog
        open
        onOpenChange={vi.fn()}
        schoolId={7}
        classId={1}
        className="Grade 6"
        sectionId={11}
        sectionName="A"
        day="Monday"
        periodNo={1}
        numPeriods={6}
        defaultSameForAllDays={false}
        subjects={[{ id: 10, name: 'Mathematics' }]}
        isSubmitting={false}
        onAssignSlot={onAssignSlot}
      />,
    );

    expect(screen.getByRole('button', { name: /assign slot/i })).toBeDisabled();
    expect(screen.getByText(/choose a subject above/i)).toBeInTheDocument();

    const onConfirmRemove = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(
      <RemoveTimetableSlotDialog
        open
        onOpenChange={vi.fn()}
        schoolId={7}
        className="Grade 6"
        sectionName="A"
        entry={{
          id: 99,
          schoolId: 7,
          classId: 1,
          sectionId: 11,
          dayOfWeek: 'Monday',
          periodNo: 1,
          subjectId: 10,
          subjectName: 'Mathematics',
          teacherId: 20,
          teacherName: 'Ms. Rao',
          sameForAllDays: false,
          startTime: null,
          endTime: null,
        }}
        isSubmitting={false}
        onConfirmRemove={onConfirmRemove}
        onRefreshState={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /remove slot/i }));
    await waitFor(() => {
      expect(onConfirmRemove).toHaveBeenCalledWith({
        id: 99,
        school_id: 7,
        all_days: 0,
      });
    });
  });

  it('switches weekdays in Daily View without additional requests', () => {
    const timetable = parseTimetableResponse({
      school_id: 7,
      config: { num_periods: 2 },
      entries: [
        {
          id: 1,
          day_of_week: 'Tuesday',
          period_no: 1,
          subject_id: 10,
          subject_name: 'Science',
          teacher_id: 21,
          teacher_name: 'Mr. Sen',
        },
      ],
    });

    const onSelectDay = vi.fn();
    renderWithProviders(
      <TimetableDailySchedule
        timetable={timetable}
        selectedDay="Tuesday"
        onSelectDay={onSelectDay}
        canAssignSlots={false}
        canRemoveSlots={false}
      />,
    );

    expect(screen.getByText('Science')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Wednesday' }));
    expect(onSelectDay).toHaveBeenCalledWith('Wednesday');
  });
});
