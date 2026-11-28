import { Routes, Route } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout.jsx';
import Overview from './pages/Overview.jsx';
import CameraFleet from './pages/CameraFleet.jsx';
import Locations from './pages/Locations.jsx';
import Alerts from './pages/Alerts.jsx';
import DeviceHealth from './pages/DeviceHealth.jsx';
import Reports from './pages/Reports.jsx';
import Settings from './pages/Settings.jsx';
import NotFound from './pages/NotFound.jsx';

// URL → page mapping. Every page renders inside AppLayout's <Outlet />.
export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Overview />} />
        <Route path="fleet" element={<CameraFleet />} />
        <Route path="locations" element={<Locations />} />
        <Route path="alerts" element={<Alerts />} />
        <Route path="health" element={<DeviceHealth />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
