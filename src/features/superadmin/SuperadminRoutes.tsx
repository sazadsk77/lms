import { Navigate, Route, Routes } from 'react-router-dom';
import { PortalShell } from '@/layouts/PortalShell';

function SuperadminSection({ title }: { title: string }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
        Route architecture initialized. Feature implementation is scheduled for later phases.
      </p>
    </section>
  );
}

export default function SuperadminRoutes() {
  return (
    <Routes>
      <Route element={<PortalShell portalName="Superadmin Portal" role="Superadmin" />}>
        <Route path="dashboard" element={<SuperadminSection title="Superadmin Dashboard" />} />
        <Route path="schools" element={<SuperadminSection title="Schools Management" />} />
        <Route path="library" element={<SuperadminSection title="Master Library" />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
}
