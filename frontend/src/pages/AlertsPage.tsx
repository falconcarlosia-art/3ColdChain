import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { alertsAPI } from '../services/api';
import { Bell, CheckCircle, Clock, AlertTriangle } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import toast from 'react-hot-toast';
import type { Alert } from '../types';

type StatusFilter = 'active' | 'acknowledged' | 'resolved' | 'all';

const ESCALATION_LABELS: Record<number, string> = {
  1: 'Operador',
  2: 'Supervisor',
  3: 'Gerente Calidad',
};

export default function AlertsPage() {
  const { alerts, setAlerts } = useStore();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [alertsRes, statsRes] = await Promise.all([
        alertsAPI.getAll(statusFilter, 100),
        alertsAPI.getStats(),
      ]);
      setAlerts(alertsRes.data);
      setStats(statsRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [statusFilter]);

  const handleAck = async (id: number) => {
    try {
      await alertsAPI.acknowledge(id);
      toast.success('Alerta reconocida');
      load();
    } catch { toast.error('Error al reconocer'); }
  };

  const handleResolve = async (id: number) => {
    try {
      await alertsAPI.resolve(id);
      toast.success('Alerta resuelta');
      load();
    } catch { toast.error('Error al resolver'); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Sistema de Alertas</h1>
        <p className="text-gray-500 text-sm mt-1">Gestion y seguimiento en tiempo real</p>
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Alertas Activas',
              value: stats.active_count,
              icon: Bell,
              color: 'text-red-600',
              bg: 'bg-red-50',
            },
            {
              label: 'Criticas Activas',
              value: stats.critical_active,
              icon: AlertTriangle,
              color: 'text-red-600',
              bg: 'bg-red-50',
            },
            {
              label: 'Resueltas Hoy',
              value: stats.resolved_today,
              icon: CheckCircle,
              color: 'text-green-600',
              bg: 'bg-green-50',
            },
            {
              label: 'T. Resp. Prom.',
              value: `${parseFloat(stats.avg_response_time || '0').toFixed(1)} min`,
              icon: Clock,
              color: 'text-blue-600',
              bg: 'bg-blue-50',
            },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className="kpi-card flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl ${bg} flex items-center justify-center flex-shrink-0`}>
                <Icon className={`w-6 h-6 ${color}`} />
              </div>
              <div>
                <div className={`text-2xl font-bold ${color}`}>{value}</div>
                <div className="text-xs text-gray-500 mt-0.5">{label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-2">
        {(['active', 'acknowledged', 'resolved', 'all'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              statusFilter === s
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {s === 'active'
              ? 'Activas'
              : s === 'acknowledged'
              ? 'Reconocidas'
              : s === 'resolved'
              ? 'Resueltas'
              : 'Todas'}
          </button>
        ))}
      </div>

      {/* Alert List */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12 text-gray-400">Cargando alertas...</div>
        ) : alerts.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-100">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
            <div className="text-gray-500">No hay alertas para mostrar</div>
          </div>
        ) : (
          alerts.map((alert: Alert) => (
            <div
              key={alert.id}
              className={`bg-white rounded-xl border border-gray-100 p-4 border-l-4 ${
                alert.severity === 'critical'
                  ? 'border-l-red-500'
                  : alert.severity === 'warning'
                  ? 'border-l-yellow-400'
                  : 'border-l-blue-400'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-sm font-bold ${
                        alert.severity === 'critical'
                          ? 'text-red-700'
                          : alert.severity === 'warning'
                          ? 'text-yellow-700'
                          : 'text-blue-700'
                      }`}
                    >
                      {alert.title}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        alert.severity === 'critical'
                          ? 'bg-red-100 text-red-700'
                          : alert.severity === 'warning'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {alert.severity === 'critical'
                        ? 'CRITICO'
                        : alert.severity === 'warning'
                        ? 'ADVERTENCIA'
                        : 'INFO'}
                    </span>
                    {alert.status === 'active' && alert.escalation_level > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 font-medium">
                        Nivel {alert.escalation_level} —{' '}
                        {ESCALATION_LABELS[alert.escalation_level]}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                    {alert.description}
                  </p>
                  <div className="flex items-center flex-wrap gap-4 mt-2 text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {formatDistanceToNow(parseISO(alert.created_at), {
                        addSuffix: true,
                        locale: es,
                      })}
                    </span>
                    <span>
                      {alert.source_type}: {alert.source_id}
                    </span>
                    {alert.value !== undefined && (
                      <span>
                        Valor: {Number(alert.value).toFixed(1)} | Umbral:{' '}
                        {Number(alert.threshold).toFixed(1)}
                      </span>
                    )}
                  </div>
                  {alert.acknowledged_by_name && (
                    <div className="text-xs text-gray-400 mt-1">
                      Reconocida por: {alert.acknowledged_by_name}
                      {alert.response_time_minutes != null &&
                        ` (${Number(alert.response_time_minutes).toFixed(1)} min)`}
                    </div>
                  )}
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  {alert.status === 'active' && (
                    <>
                      <button
                        onClick={() => handleAck(alert.id)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors"
                      >
                        Reconocer
                      </button>
                      <button
                        onClick={() => handleResolve(alert.id)}
                        className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded-lg transition-colors"
                      >
                        Resolver
                      </button>
                    </>
                  )}
                  {alert.status === 'acknowledged' && (
                    <button
                      onClick={() => handleResolve(alert.id)}
                      className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-lg transition-colors"
                    >
                      Resolver
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
