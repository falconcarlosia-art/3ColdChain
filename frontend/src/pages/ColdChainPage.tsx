import { useEffect, useState } from 'react';
import { excursionsAPI } from '../services/api';
import { CheckCircle, Edit3 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import toast from 'react-hot-toast';
import type { Excursion } from '../types';

const PRODUCT_RANGES = [
  { name: 'Congelados', min: -22, max: -18, color: '#0ea5e9' },
  { name: 'Refrigerados', min: 2, max: 8, color: '#22c55e' },
  { name: 'Frescos', min: 10, max: 15, color: '#84cc16' },
  { name: 'Farmaceuticos', min: 2, max: 8, color: '#a855f7', strict: true },
];

export default function ColdChainPage() {
  const [excursions, setExcursions] = useState<Excursion[]>([]);
  const [filter, setFilter] = useState<'unresolved' | 'all'>('unresolved');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');

  const load = async () => {
    const res = await excursionsAPI.getAll(filter === 'all' ? undefined : false);
    setExcursions(res.data);
  };

  useEffect(() => { load(); }, [filter]);

  const saveAction = async (id: number) => {
    try {
      await excursionsAPI.update(id, { corrective_action: editText });
      toast.success('Accion correctiva guardada');
      setEditingId(null);
      load();
    } catch { toast.error('Error al guardar'); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Control de Cadena de Frio</h1>
        <p className="text-gray-500 text-sm mt-1">Excursiones de temperatura y rangos por producto</p>
      </div>

      {/* Product type reference */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {PRODUCT_RANGES.map((pt) => (
          <div key={pt.name} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: pt.color }} />
              <span className="font-medium text-gray-800 text-sm">{pt.name}</span>
              {pt.strict && (
                <span className="text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded font-medium">
                  Estricto
                </span>
              )}
            </div>
            <div className="font-mono text-lg font-bold" style={{ color: pt.color }}>
              {pt.min}C / {pt.max}C
            </div>
            <div className="text-xs text-gray-400 mt-1">Rango permitido</div>
          </div>
        ))}
      </div>

      {/* Excursion log */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-gray-800">Registro de Excursiones</h3>
            <p className="text-xs text-gray-400 mt-0.5">Historial de eventos fuera de rango</p>
          </div>
          <div className="flex gap-2">
            {(['unresolved', 'all'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filter === f ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {f === 'all' ? 'Todas' : 'Sin resolver'}
              </button>
            ))}
          </div>
        </div>

        {excursions.length === 0 ? (
          <div className="py-12 text-center">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
            <div className="text-gray-500">
              No hay excursiones {filter === 'unresolved' ? 'pendientes' : ''}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {excursions.map((exc) => (
              <div key={exc.id} className="p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start gap-3">
                  <div
                    className="mt-1 w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor:
                        exc.severity === 'critical'
                          ? '#ef4444'
                          : exc.severity === 'moderate'
                          ? '#f59e0b'
                          : '#f97316',
                    }}
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <span className="font-semibold text-gray-800 text-sm">
                        {exc.source_type === 'transport' ? 'Unidad' : 'Camara'}{' '}
                        {exc.source_id}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          exc.severity === 'critical'
                            ? 'bg-red-100 text-red-700'
                            : exc.severity === 'moderate'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-orange-100 text-orange-700'
                        }`}
                      >
                        {exc.severity === 'critical'
                          ? 'CRITICO'
                          : exc.severity === 'moderate'
                          ? 'MODERADO'
                          : 'MENOR'}
                      </span>
                      {exc.resolved && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                          Resuelto
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-2">
                      <div>
                        <div className="text-xs text-gray-400">Inicio</div>
                        <div className="text-sm text-gray-700">
                          {format(parseISO(exc.started_at), 'dd/MM/yy HH:mm', { locale: es })}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">Duracion</div>
                        <div className="text-sm text-gray-700 font-medium">
                          {exc.duration_minutes ? `${exc.duration_minutes} min` : 'En curso'}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">Temp. Max.</div>
                        <div className="text-sm font-mono font-bold text-red-600">
                          {exc.max_temp?.toFixed(1)}C
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400">Lote</div>
                        <div className="text-sm text-gray-700">{exc.batch_lot || 'N/A'}</div>
                      </div>
                    </div>
                    {/* Corrective action */}
                    <div>
                      {editingId === exc.id ? (
                        <div className="flex gap-2">
                          <input
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            placeholder="Describir accion correctiva..."
                            className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                          <button
                            onClick={() => saveAction(exc.id)}
                            className="px-3 py-1.5 bg-green-600 text-white text-xs rounded-lg"
                          >
                            Guardar
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1.5 bg-gray-100 text-gray-600 text-xs rounded-lg"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2">
                          <p className="flex-1 text-xs text-gray-400 italic">
                            {exc.corrective_action || 'Sin accion correctiva registrada'}
                          </p>
                          {!exc.resolved && (
                            <button
                              onClick={() => {
                                setEditingId(exc.id);
                                setEditText(exc.corrective_action || '');
                              }}
                              className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 flex-shrink-0"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Registrar accion
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
