import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useStore } from './store';
import Layout from './components/Layout/Layout';
import LoginPage from './pages/LoginPage';
import MapPage from './pages/MapPage';
import WarehousePage from './pages/WarehousePage';
import ColdChainPage from './pages/ColdChainPage';
import AlertsPage from './pages/AlertsPage';
import CompliancePage from './pages/CompliancePage';
import ReportsPage from './pages/ReportsPage';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const token = useStore((s) => s.token);
  return token ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { borderRadius: '8px', fontSize: '14px' },
        }}
      />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }
        >
          <Route index element={<Navigate to="/mapa" replace />} />
          <Route path="mapa" element={<MapPage />} />
          <Route path="almacenes" element={<WarehousePage />} />
          <Route path="cadena-fria" element={<ColdChainPage />} />
          <Route path="alertas" element={<AlertsPage />} />
          <Route path="cumplimiento" element={<CompliancePage />} />
          <Route path="reportes" element={<ReportsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
