import { NavLink, useNavigate } from 'react-router-dom';
import {
  Map, Warehouse, Thermometer, ShieldCheck,
  Bell, BarChart3, Snowflake, LogOut,
} from 'lucide-react';
import { useStore } from '../../store';
import clsx from 'clsx';

const navItems = [
  { to: '/mapa', icon: Map, label: 'Mapa en Vivo' },
  { to: '/almacenes', icon: Warehouse, label: 'Almacenes' },
  { to: '/cadena-fria', icon: Thermometer, label: 'Cadena de Frio' },
  { to: '/alertas', icon: Bell, label: 'Alertas' },
  { to: '/cumplimiento', icon: ShieldCheck, label: 'Cumplimiento HACCP' },
  { to: '/reportes', icon: BarChart3, label: 'Reportes' },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const { user, setToken, setUser, alerts } = useStore();
  const activeAlerts = alerts.filter((a) => a.status === 'active').length;

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    navigate('/login');
  };

  return (
    <aside
      className="w-64 flex-shrink-0 flex flex-col"
      style={{ backgroundColor: '#1e3a5f' }}
    >
      {/* Logo */}
      <div className="p-6 border-b border-blue-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-400 rounded-xl flex items-center justify-center shadow-md">
            <Snowflake className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="text-white font-bold text-lg leading-none">ColdChain</div>
            <div className="text-blue-300 text-xs mt-0.5">Monitor IIoT</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              clsx('sidebar-link', isActive && 'active')
            }
          >
            <Icon className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm font-medium flex-1">{label}</span>
            {label === 'Alertas' && activeAlerts > 0 && (
              <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold flex-shrink-0">
                {activeAlerts > 99 ? '99+' : activeAlerts}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User section */}
      <div className="p-4 border-t border-blue-800">
        <div className="flex items-center gap-3 mb-3 px-1">
          <div className="w-9 h-9 rounded-full bg-blue-400 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-sm font-medium truncate">
              {user?.name || 'Usuario'}
            </div>
            <div className="text-blue-300 text-xs capitalize">
              {user?.role?.replace(/_/g, ' ')}
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-blue-300 hover:text-white transition-colors text-sm"
          style={{ backgroundColor: 'transparent' }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#2a4f80')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          <LogOut className="w-4 h-4" />
          Cerrar Sesion
        </button>
      </div>
    </aside>
  );
}
