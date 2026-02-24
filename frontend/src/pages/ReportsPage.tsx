import { useEffect, useState } from 'react';
import { reportsAPI } from '../services/api';
import { useStore } from '../store';
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { TrendingUp, Truck, AlertTriangle, CheckCircle, Download, Calendar } from 'lucide-react';

export default function ReportsPage() {
  const kpis = useStore((s) => s.kpis);
  const [dailyReport, setDailyReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportsAPI.getDaily()
      .then((r) => setDailyReport(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Generate mock trend data for charts
  const trendData = Array.from({ length: 30 }, (_, i) => ({
    day: `${i + 1}`,
    cumplimiento: parseFloat((95 + Math.random() * 4.5).toFixed(1)),
    excursiones: Math.floor(Math.random() * 3),
    alertas: Math.floor(Math.random() * 5) + 1,
  }));

  const compliancePct = kpis?.delivery_compliance_pct ?? 98.5;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Reportes y Analytics</h1>
          <p className="text-gray-500 text-sm mt-1">Analisis operacional y KPIs de cadena de frio</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
          <Download className="w-4 h-4" />
          Exportar PDF
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Cumplimiento Entregas',
            value: `${compliancePct.toFixed(1)}%`,
            icon: CheckCircle,
            color: 'text-green-600',
            bg: 'bg-green-50',
            sub: 'Ultimos 30 dias',
          },
          {
            label: 'Unidades Activas',
            value: kpis?.active_units ?? 0,
            icon: Truck,
            color: 'text-blue-600',
            bg: 'bg-blue-50',
            sub: 'En operacion',
          },
          {
            label: 'Excursiones 30d',
            value: kpis?.excursions_30d ?? 0,
            icon: AlertTriangle,
            color: 'text-red-600',
            bg: 'bg-red-50',
            sub: 'Eventos registrados',
          },
          {
            label: 'T. Resp. Alertas',
            value: `${(kpis?.avg_response_time ?? 4.2).toFixed(1)} min`,
            icon: TrendingUp,
            color: 'text-purple-600',
            bg: 'bg-purple-50',
            sub: 'Promedio mensual',
          },
        ].map(({ label, value, icon: Icon, color, bg, sub }) => (
          <div key={label} className="kpi-card">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-500">{label}</span>
              <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center`}>
                <Icon className={`w-5 h-5 ${color}`} />
              </div>
            </div>
            <div className={`text-3xl font-bold ${color}`}>{value}</div>
            <div className="text-xs text-gray-400 mt-1">{sub}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-800 mb-1">Cumplimiento - Ultimos 30 dias</h3>
          <p className="text-xs text-gray-400 mb-4">% de lecturas dentro de rango</p>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 10 }} />
              <YAxis domain={[90, 100]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
              <Tooltip formatter={(v: number) => [`${v.toFixed(1)}%`, 'Cumplimiento']} />
              <Line
                type="monotone"
                dataKey="cumplimiento"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
                name="Cumplimiento %"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-800 mb-1">Excursiones y Alertas - Ultimas 2 semanas</h3>
          <p className="text-xs text-gray-400 mb-4">Eventos diarios</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={trendData.slice(-14)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="day" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="excursiones" fill="#ef4444" name="Excursiones" radius={[3, 3, 0, 0]} />
              <Bar dataKey="alertas" fill="#f59e0b" name="Alertas" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Daily operation report table */}
      {loading ? (
        <div className="text-center py-8 text-gray-400">Cargando reporte...</div>
      ) : dailyReport ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-800">Reporte Diario de Operacion</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                {new Date().toLocaleDateString('es-AR', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
            <Calendar className="w-5 h-5 text-gray-400" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    'Unidad', 'Horas Monitor.', 'Temp. Prom.',
                    'Lecturas OK', 'Fuera Rango', '% Cumplimiento',
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(dailyReport.units || []).map((unit: any) => {
                  const total = parseInt(unit.total_readings) || 0;
                  const out = parseInt(unit.out_of_range_readings) || 0;
                  const ok = Math.max(0, total - out);
                  const compliance = total > 0
                    ? ((ok / total) * 100).toFixed(1)
                    : '100.0';
                  const compNum = parseFloat(compliance);

                  return (
                    <tr key={unit.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-semibold text-gray-800">{unit.id}</td>
                      <td className="px-4 py-3 text-gray-600">{unit.hours_monitored || 0}h</td>
                      <td className="px-4 py-3 font-mono text-gray-700">
                        {unit.avg_temp ? parseFloat(unit.avg_temp).toFixed(1) : '--'}C
                      </td>
                      <td className="px-4 py-3 text-green-600 font-medium">{ok}</td>
                      <td className="px-4 py-3 text-red-600 font-medium">{out}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-bold ${
                            compNum >= 98
                              ? 'text-green-600'
                              : compNum >= 95
                              ? 'text-yellow-600'
                              : 'text-red-600'
                          }`}
                        >
                          {compliance}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Summary footer */}
          {dailyReport.excursions && (
            <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-xl">
              <div className="flex items-center gap-6 text-sm text-gray-600">
                <span>
                  Excursiones hoy:{' '}
                  <strong className="text-red-600">{dailyReport.excursions.count || 0}</strong>
                </span>
                {dailyReport.excursions.avg_duration && (
                  <span>
                    Duracion prom.:{' '}
                    <strong>{parseFloat(dailyReport.excursions.avg_duration).toFixed(0)} min</strong>
                  </span>
                )}
                <span>
                  Alertas activas:{' '}
                  <strong className="text-orange-600">{kpis?.active_alerts || 0}</strong>
                </span>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Score by unit (mock) */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
        <h3 className="font-semibold text-gray-800 mb-4">Score de Calidad por Unidad</h3>
        <div className="space-y-3">
          {[
            { id: 'TK-001', score: 97, excursions: 1, driver: 'Juan Perez' },
            { id: 'TK-002', score: 89, excursions: 3, driver: 'Roberto Silva' },
            { id: 'TK-003', score: 99, excursions: 0, driver: 'Diego Torres' },
            { id: 'TK-004', score: 95, excursions: 1, driver: 'Sin asignar' },
            { id: 'TK-005', score: 92, excursions: 2, driver: 'Sin asignar' },
          ].map((u) => (
            <div key={u.id} className="flex items-center gap-4">
              <div className="w-16 text-sm font-bold text-gray-700">{u.id}</div>
              <div className="w-36 text-xs text-gray-400 truncate">{u.driver}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div
                      className="h-2 rounded-full transition-all"
                      style={{
                        width: `${u.score}%`,
                        backgroundColor:
                          u.score >= 95 ? '#22c55e' : u.score >= 85 ? '#f59e0b' : '#ef4444',
                      }}
                    />
                  </div>
                  <span
                    className={`text-sm font-bold w-10 text-right ${
                      u.score >= 95
                        ? 'text-green-600'
                        : u.score >= 85
                        ? 'text-yellow-600'
                        : 'text-red-600'
                    }`}
                  >
                    {u.score}
                  </span>
                </div>
              </div>
              <div className="text-xs text-gray-400 w-24 text-right">
                {u.excursions} excursion{u.excursions !== 1 ? 'es' : ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
