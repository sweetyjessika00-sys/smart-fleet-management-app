import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { FleetProvider } from '@/lib/condense/FleetProvider';
import AppLayout from '@/components/AppLayout';
import DashboardPage from '@/pages/DashboardPage';
import TrackingPage from '@/pages/TrackingPage';
import TelemetryPage from '@/pages/TelemetryPage';
import RouteMonitoringPage from '@/pages/RouteMonitoringPage';
import FuelMonitoringPage from '@/pages/FuelMonitoringPage';
import MaintenancePage from '@/pages/MaintenancePage';
import AlertsPage from '@/pages/AlertsPage';
import AnalyticsPage from '@/pages/AnalyticsPage';
import CondensePage from '@/pages/CondensePage';

export default function App() {
  return (
    <BrowserRouter>
      <FleetProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="/tracking" element={<TrackingPage />} />
            <Route path="/telemetry" element={<TelemetryPage />} />
            <Route path="/condense" element={<CondensePage />} />
            <Route path="/routes" element={<RouteMonitoringPage />} />
            <Route path="/fuel" element={<FuelMonitoringPage />} />
            <Route path="/maintenance" element={<MaintenancePage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="*" element={<DashboardPage />} />
          </Route>
        </Routes>
      </FleetProvider>
    </BrowserRouter>
  );
}
