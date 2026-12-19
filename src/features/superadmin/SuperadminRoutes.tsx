import { Navigate, Route, Routes } from 'react-router-dom';
import { SuperadminPortalLayout } from '@/features/superadmin/components/SuperadminPortalLayout';
import { MasterLibraryPage } from '@/features/superadmin/MasterLibraryPage';
import { SchoolsManagementPage } from '@/features/superadmin/SchoolsManagementPage';
import { SuperadminDashboardPage } from '@/features/superadmin/SuperadminDashboardPage';
import { SuperadminProfilePage } from '@/features/superadmin/SuperadminProfilePage';

export default function SuperadminRoutes() {
  return (
    <Routes>
      <Route element={<SuperadminPortalLayout />}>
        <Route path="dashboard" element={<SuperadminDashboardPage />} />
        <Route path="schools" element={<SchoolsManagementPage />} />
        <Route path="library" element={<MasterLibraryPage />} />
        <Route path="profile" element={<SuperadminProfilePage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
}
