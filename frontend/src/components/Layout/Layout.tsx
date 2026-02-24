import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { useWebSocket } from '../../hooks/useWebSocket';
import { useEffect } from 'react';
import { useStore } from '../../store';
import { unitsAPI, warehousesAPI, alertsAPI, reportsAPI } from '../../services/api';

export default function Layout() {
  useWebSocket();
  const { setUnits, setWarehouses, setAlerts, setKPIs } = useStore();

  useEffect(() => {
    const loadData = async () => {
      try {
        const [units, warehouses, alerts, kpis] = await Promise.all([
          unitsAPI.getAll(),
          warehousesAPI.getAll(),
          alertsAPI.getAll('active', 100),
          reportsAPI.getKPIs(),
        ]);
        setUnits(units.data);
        setWarehouses(warehouses.data);
        setAlerts(alerts.data);
        setKPIs(kpis.data);
      } catch (err) {
        console.error('Failed to load initial data:', err);
      }
    };

    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
