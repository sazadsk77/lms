import { useMemo, type ReactNode } from 'react';
import { useStudentIdentity } from '@/features/student/hooks/useStudentLearningQueries';
import {
  StudentThemeContext,
  type StudentThemeContextValue,
} from '@/features/student/themes/studentThemeContext';
import { resolveStudentTheme } from '@/features/student/themes/studentThemeResolver';
import { STUDENT_THEMES } from '@/features/student/themes/studentThemeTokens';

export function StudentThemeProvider({ children }: { children: ReactNode }) {
  const identity = useStudentIdentity();

  const value = useMemo<StudentThemeContextValue>(() => {
    const resolved = resolveStudentTheme(identity?.className);
    return {
      themeId: resolved.themeId,
      classNumber: resolved.classNumber,
      theme: STUDENT_THEMES[resolved.themeId],
    };
  }, [identity?.className]);

  return (
    <StudentThemeContext.Provider value={value}>
      <div
        data-student-theme={value.themeId}
        data-student-class={value.classNumber ?? 'unknown'}
        className="min-h-screen"
      >
        {children}
      </div>
    </StudentThemeContext.Provider>
  );
}
