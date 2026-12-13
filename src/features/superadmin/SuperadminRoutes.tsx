import { Navigate, Route, Routes } from 'react-router-dom';
import { SchoolsManagementPage } from '@/features/superadmin/SchoolsManagementPage';
import { SuperadminDashboardPage } from '@/features/superadmin/SuperadminDashboardPage';
import { PortalShell } from '@/layouts/PortalShell';

function SuperadminFutureSection({ title }: { title: string }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Route architecture initialized. Feature implementation is scheduled for later phases.
      </p>
    </section>
  );
}

export default function SuperadminRoutes() {
  return (
    <Routes>
      <Route element={<PortalShell portalName="Superadmin Portal" role="Superadmin" />}>
        <Route path="dashboard" element={<SuperadminDashboardPage />} />
        <Route path="schools" element={<SchoolsManagementPage />} />
        <Route path="library" element={<SuperadminFutureSection title="Master Library" />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
}
