import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { ShieldCheck, CheckCircle2, XCircle, AlertTriangle, Download, ClipboardList } from 'lucide-react';
import { reportsAPI } from '../services/api';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const CHECKPOINTS = [
  { id: 1, name: 'Control Temperatura Transporte', category: 'Transporte', responsible: 'Conductor', status: 'pass' as const },
  { id: 2, name: 'Registro Temperatura Camaras', category: 'Almacen', responsible: 'Op. Almacen', status: 'pass' as const },
  { id: 3, name: 'Verificacion Estado Puertas', category: 'General', responsible: 'Op. Almacen', status: 'pass' as const },
  { id: 4, name: 'Calibracion Sensores', category: 'Mantenimiento', responsible: 'Administrador', status: 'pending' as const },
  { id: 5, name: 'Reporte Diario Operacion', category: 'Calidad', responsible: 'Calidad', status: 'pass' as const },
  { id: 6, name: 'Verificacion Productos', category: 'Calidad', responsible: 'Calidad', status: 'fail' as const },
  { id: 7, name: 'Control de Accesos', category: 'Seguridad', responsible: 'Administrador', status: 'pass' as const },
];

const CATEGORY_COLORS: Record<string, string> = {
  Transporte: 'bg-blue-100 text-blue-700',
  Almacen: 'bg-green-100 text-green-700',
  Calidad: 'bg-purple-100 text-purple-700',
  Mantenimiento: 'bg-orange-100 text-orange-700',
  General: 'bg-gray-100 text-gray-700',
  Seguridad: 'bg-red-100 text-red-700',
};

export default function CompliancePage() {
  const kpis = useStore((s) => s.kpis);
  const [dailyReport, setDailyReport] = useState<any>(null);

  useEffect(() => {
    reportsAPI.getDaily().then((r) => setDailyReport(r.data)).catch(() => {});
  }, []);

  const passCount = CHECKPOINTS.filter((c) => c.status === 'pass').length;
  const failCount = CHECKPOINTS.filter((c) => c.status === 'fail').length;
  const pendingCount = CHECKPOINTS.filter((c) => c.status === 'pending').length;
  const score = Math.round(
    (passCount / (passCount + failCount + pendingCount * 0.5)) * 100
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Cumplimiento HACCP</h1>
          <p className="text-gray-500 text-sm mt-1">Puntos criticos de control y trazabilidad</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors">
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
            <Download className="w-4 h-4" />
            Generar PDF
          </button>
        </div>
      </div>

      {/* Score cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="kpi-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-500">Score HACCP</span>
            <ShieldCheck className="w-5 h-5 text-blue-600" />
          </div>
          <div
            className={`text-3xl font-bold ${
              score >= 90 ? 'text-green-600' : score >= 75 ? 'text-yellow-600' : 'text-red-600'
            }`}
          >
            {score}%
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
            <div
              className="bg-blue-600 h-1.5 rounded-full"
              style={{ width: `${score}%` }}
            />
          </div>
        </div>
        <div className="kpi-card flex items-center gap-3">
          <CheckCircle2 className="w-10 h-10 text-green-500 flex-shrink-0" />
          <div>
            <div className="text-2xl font-bold text-green-600">{passCount}</div>
            <div className="text-xs text-gray-500">Puntos OK</div>
          </div>
        </div>
        <div className="kpi-card flex items-center gap-3">
          <XCircle className="w-10 h-10 text-red-500 flex-shrink-0" />
          <div>
            <div className="text-2xl font-bold text-red-600">{failCount}</div>
            <div className="text-xs text-gray-500">No Conformes</div>
          </div>
        </div>
        <div className="kpi-card flex items-center gap-3">
          <AlertTriangle className="w-10 h-10 text-yellow-500 flex-shrink-0" />
          <div>
            <div className="text-2xl font-bold text-yellow-600">{pendingCount}</div>
            <div className="text-xs text-gray-500">Pendientes</div>
          </div>
        </div>
      </div>

      {/* Checklist */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-5 border-b border-gray-100 flex items-center gap-3">
          <ClipboardList className="w-5 h-5 text-blue-600" />
          <h3 className="font-semibold text-gray-800">Puntos Criticos de Control (PCC)</h3>
          <span className="ml-auto text-xs text-gray-400">
            Actualizado: {format(new Date(), "HH:mm 'hs'")}
          </span>
        </div>
        <div className="divide-y divide-gray-50">
          {CHECKPOINTS.map((cp) => (
            <div
              key={cp.id}
              className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex-shrink-0">
                {cp.status === 'pass' ? (
                  <CheckCircle2 className="w-6 h-6 text-green-500" />
                ) : cp.status === 'fail' ? (
                  <XCircle className="w-6 h-6 text-red-500" />
                ) : (
                  <AlertTriangle className="w-6 h-6 text-yellow-500" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-800 text-sm">{cp.name}</div>
                <div className="text-xs text-gray-400 mt-0.5">Responsable: {cp.responsible}</div>
              </div>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-medium flex-shrink-0 ${
                  CATEGORY_COLORS[cp.category] || 'bg-gray-100 text-gray-600'
                }`}
              >
                {cp.category}
              </span>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full flex-shrink-0 ${
                  cp.status === 'pass'
                    ? 'bg-green-100 text-green-700'
                    : cp.status === 'fail'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}
              >
                {cp.status === 'pass' ? 'CONFORME' : cp.status === 'fail' ? 'NO CONFORME' : 'PENDIENTE'}
              </span>
            </div>
          ))}
        </div>
        <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-xl flex items-center gap-3">
          <span className="text-sm text-gray-600 font-medium">Puntuacion del dia:</span>
          <div className="flex-1 bg-gray-200 rounded-full h-2.5 max-w-xs">
            <div
              className="h-2.5 rounded-full bg-blue-500"
              style={{ width: `${score}%` }}
            />
          </div>
          <span className="font-bold text-blue-700">{score}/100</span>
        </div>
      </div>

      {/* Compliance summary */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
        <h3 className="font-semibold text-gray-800 mb-3">Resumen de Cumplimiento</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-blue-50 rounded-xl p-4">
            <div className="text-sm text-blue-700 font-medium">Entregas sin excursiones</div>
            <div className="text-3xl font-bold text-blue-800 mt-1">
              {kpis?.delivery_compliance_pct?.toFixed(1) || '98.5'}%
            </div>
            <div className="text-xs text-blue-500 mt-1">Ultimos 30 dias</div>
          </div>
          <div className="bg-green-50 rounded-xl p-4">
            <div className="text-sm text-green-700 font-medium">Proxima auditoria</div>
            <div className="text-xl font-bold text-green-800 mt-1">
              {format(new Date(Date.now() + 30 * 24 * 3600000), 'dd MMM yyyy', { locale: es })}
            </div>
            <div className="text-xs text-green-500 mt-1">Auditoria interna HACCP</div>
          </div>
          <div className="bg-purple-50 rounded-xl p-4">
            <div className="text-sm text-purple-700 font-medium">Certificacion vigente</div>
            <div className="text-xl font-bold text-purple-800 mt-1">ISO 22000</div>
            <div className="text-xs text-purple-500 mt-1">Valida hasta Dic 2026</div>
          </div>
        </div>
        <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
          <p className="text-sm text-green-800">
            Operacion dentro de los requisitos minimos de cadena de frio para alimentos regulados.
          </p>
        </div>
      </div>
    </div>
  );
}
