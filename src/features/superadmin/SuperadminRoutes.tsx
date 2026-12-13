import { Navigate, Route, Routes } from 'react-router-dom';
import { MasterLibraryPage } from '@/features/superadmin/MasterLibraryPage';
import { SchoolsManagementPage } from '@/features/superadmin/SchoolsManagementPage';
import { SuperadminDashboardPage } from '@/features/superadmin/SuperadminDashboardPage';
import { PortalShell } from '@/layouts/PortalShell';

export default function SuperadminRoutes() {
  return (
    <Routes>
      <Route element={<PortalShell portalName="Superadmin Portal" role="Superadmin" />}>
        <Route path="dashboard" element={<SuperadminDashboardPage />} />
        <Route path="schools" element={<SchoolsManagementPage />} />
        <Route path="library" element={<MasterLibraryPage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
}
