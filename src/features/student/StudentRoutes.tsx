import { Navigate, Route, Routes } from 'react-router-dom';
import { StudentDashboardPage } from '@/features/student/pages/StudentDashboardPage';
import { StudentFolderPage } from '@/features/student/pages/StudentFolderPage';
import { StudentLearningPage } from '@/features/student/pages/StudentLearningPage';
import { StudentProfilePage } from '@/features/student/pages/StudentProfilePage';
import { StudentTimetablePage } from '@/features/student/pages/StudentTimetablePage';
import { StudentVideoLearningPage } from '@/features/student/pages/StudentVideoLearningPage';
import { StudentDashboardLayout } from '@/features/student/themes/StudentDashboardLayout';
import { StudentThemeProvider } from '@/features/student/themes/StudentThemeProvider';

export default function StudentRoutes() {
  return (
    <StudentThemeProvider>
      <Routes>
        <Route element={<StudentDashboardLayout />}>
          <Route path="dashboard" element={<StudentDashboardPage />} />
          <Route path="learning" element={<StudentLearningPage />} />
          <Route path="learning/folders/:folderId" element={<StudentFolderPage />} />
          <Route path="learning/videos/:videoId" element={<StudentVideoLearningPage />} />
          <Route path="courses" element={<Navigate to="/student/learning" replace />} />
          <Route path="timetable" element={<StudentTimetablePage />} />
          <Route path="profile" element={<StudentProfilePage />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>
      </Routes>
    </StudentThemeProvider>
  );
}
