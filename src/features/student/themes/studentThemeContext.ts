import { createContext, useContext } from 'react';
import type { StudentThemeId } from '@/features/student/themes/studentThemeResolver';
import {
  STUDENT_THEMES,
  type StudentThemeTokens,
} from '@/features/student/themes/studentThemeTokens';

export interface StudentThemeContextValue {
  themeId: StudentThemeId;
  classNumber: number | null;
  theme: StudentThemeTokens;
}

export const StudentThemeContext = createContext<StudentThemeContextValue>({
  themeId: 'neutral',
  classNumber: null,
  theme: STUDENT_THEMES.neutral,
});

export function useStudentTheme(): StudentThemeContextValue {
  return useContext(StudentThemeContext);
}
