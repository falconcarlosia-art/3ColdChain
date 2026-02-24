import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { warehousesAPI } from '../services/api';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer, Legend,
} from 'recharts';
import { DoorOpen, Wind, Snowflake } from 'lucide-react';
import { getTempStatus, TEMP_STATUS_COLORS } from '../types';
import type { ColdRoom } from '../types';

export default function WarehousePage() {
  const {
    warehouses, liveColdRooms,
    selectedWarehouseId, selectedRoomId,
    setSelectedWarehouse, setSelectedRoom,
  } = useStore();

  const [roomHistory, setRoomHistory] = useState<any[]>([]);
  const [heatmapData, setHeatmapData] = useState<any[]>([]);
  const [hoursFilter, setHoursFilter] = useState(24);

  const selectedWarehouse =
    warehouses.find((w) => w.id === selectedWarehouseId) || warehouses[0];
  const selectedRoom =
    selectedWarehouse?.cold_rooms?.find((r) => r.id === selectedRoomId) ||
    selectedWarehouse?.cold_rooms?.[0];

  useEffect(() => {
    if (warehouses.length > 0 && !selectedWarehouseId) {
      setSelectedWarehouse(warehouses[0].id);
    }
  }, [warehouses]);

  useEffect(() => {
    if (selectedWarehouse && selectedRoom) loadRoomData();
  }, [selectedRoom?.id, hoursFilter]);

  const loadRoomData = async () => {
    if (!selectedWarehouse || !selectedRoom) return;
    try {
      const [hist, hmap] = await Promise.all([
        warehousesAPI.getRoomHistory(selectedWarehouse.id, selectedRoom.id, hoursFilter),
        warehousesAPI.getRoomHeatmap(selectedWarehouse.id, selectedRoom.id),
      ]);
      setRoomHistory(hist.data);
      setHeatmapData(hmap.data);
    } catch {}
  };

  const getRoomTemp = (room: ColdRoom) => {
    const live = liveColdRooms[room.id];
    if (live?.length) return live.reduce((s, d) => s + d.temperature, 0) / live.length;
    return room.last_reading?.temperature;
  };

  const getRoomStatus = (room: ColdRoom) => {
    const t = getRoomTemp(room);
    if (t === undefined) return 'unknown' as const;
    return getTempStatus(t, Number(room.temp_min), Number(room.temp_max));
  };

  const doorOpen = (room: ColdRoom) =>
    liveColdRooms[room.id]?.some((d) => d.door_open) ?? room.last_reading?.door_open ?? false;

  const compressorOn = (room: ColdRoom) =>
    liveColdRooms[room.id]?.some((d) => d.compressor_on) ?? room.last_reading?.compressor_on ?? true;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Almacenes y Camaras Frigorificas</h1>
        <p className="text-gray-500 text-sm mt-1">Estado en tiempo real</p>
      </div>

      {/* Warehouse tabs */}
      <div className="flex gap-2">
        {warehouses.map((wh) => (
          <button
            key={wh.id}
            onClick={() => setSelectedWarehouse(wh.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedWarehouse?.id === wh.id
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {wh.name}
          </button>
        ))}
      </div>

      {selectedWarehouse && (
        <>
          {/* Camera grid */}
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {selectedWarehouse.cold_rooms?.map((room) => {
              const temp = getRoomTemp(room);
              const status = getRoomStatus(room);
              const color = TEMP_STATUS_COLORS[status];
              const isDoorOpen = doorOpen(room);
              const isCompOn = compressorOn(room);
              const isSelected = selectedRoom?.id === room.id;

              return (
                <div
                  key={room.id}
                  onClick={() => setSelectedRoom(room.id)}
                  className={`bg-white rounded-xl p-4 shadow-sm cursor-pointer transition-all border-2 ${
                    isSelected ? 'border-blue-400 shadow-md' : 'border-gray-100 hover:border-gray-300'
                  }`}
                  style={{ borderLeftColor: color, borderLeftWidth: 4 }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Snowflake className="w-5 h-5" style={{ color }} />
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                  </div>
                  <div className="font-semibold text-gray-800 text-sm leading-tight">{room.name}</div>
                  <div className="text-xs text-gray-400 mb-3">{room.product_type}</div>
                  <div className="font-mono text-2xl font-bold" style={{ color }}>
                    {temp !== undefined ? `${temp.toFixed(1)}C` : '--'}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">SP: {room.temp_setpoint}C</div>
                  <div className="flex items-center gap-3 mt-3 pt-3 border-t border-gray-100">
                    <div className={`flex items-center gap-1 text-xs ${isDoorOpen ? 'text-red-500' : 'text-gray-400'}`}>
                      <DoorOpen className="w-3.5 h-3.5" />
                      {isDoorOpen ? 'Abierta' : 'Cerrada'}
                    </div>
                    <div className={`flex items-center gap-1 text-xs ${isCompOn ? 'text-blue-500' : 'text-gray-300'}`}>
                      <Wind className="w-3.5 h-3.5" />
                      {isCompOn ? 'ON' : 'OFF'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected room detail */}
          {selectedRoom && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Chart */}
              <div className="lg:col-span-2 bg-white rounded-xl p-5 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-800">{selectedRoom.name}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Historial de temperatura</p>
                  </div>
                  <div className="flex gap-1.5">
                    {([6, 24, 168] as const).map((h) => (
                      <button
                        key={h}
                        onClick={() => setHoursFilter(h)}
                        className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors ${
                          hoursFilter === h ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {h < 24 ? `${h}h` : h === 24 ? '24h' : '7d'}
                      </button>
                    ))}
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={roomHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis
                      dataKey="bucket"
                      tick={{ fontSize: 10 }}
                      tickFormatter={(v) =>
                        new Date(v).toLocaleTimeString('es-AR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      }
                    />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      labelFormatter={(v) => new Date(v).toLocaleString('es-AR')}
                      formatter={(v: number) => [`${parseFloat(v.toString()).toFixed(2)}C`, '']}
                    />
                    <Legend />
                    <ReferenceLine
                      y={Number(selectedRoom.temp_max)}
                      stroke="#ef4444"
                      strokeDasharray="4 4"
                      label={{ value: 'Max', fill: '#ef4444', fontSize: 10 }}
                    />
                    <ReferenceLine
                      y={Number(selectedRoom.temp_min)}
                      stroke="#ef4444"
                      strokeDasharray="4 4"
                      label={{ value: 'Min', fill: '#ef4444', fontSize: 10 }}
                    />
                    <ReferenceLine
                      y={Number(selectedRoom.temp_setpoint)}
                      stroke="#3b82f6"
                      strokeDasharray="6 4"
                      label={{ value: 'SP', fill: '#3b82f6', fontSize: 10 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="avg_temp"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={false}
                      name="Temp Media"
                    />
                    <Line
                      type="monotone"
                      dataKey="max_temp"
                      stroke="#ef4444"
                      strokeWidth={1}
                      dot={false}
                      strokeDasharray="4 2"
                      name="Temp Max"
                    />
                    <Line
                      type="monotone"
                      dataKey="min_temp"
                      stroke="#22c55e"
                      strokeWidth={1}
                      dot={false}
                      strokeDasharray="4 2"
                      name="Temp Min"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Heatmap */}
              <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
                <h3 className="font-semibold text-gray-800 mb-1">Distribucion de Temperatura</h3>
                <p className="text-xs text-gray-400 mb-4">
                  {selectedRoom.sensor_count} sensores en {selectedRoom.name}
                </p>
                {(() => {
                  const liveSensors = liveColdRooms[selectedRoom.id] || [];
                  const sensors =
                    liveSensors.length > 0
                      ? liveSensors
                      : heatmapData.map((d) => ({
                          sensor_index: d.sensor_index,
                          temperature: parseFloat(d.avg_temp),
                        }));

                  const count = selectedRoom.sensor_count || 4;
                  const cols = count <= 4 ? 2 : 3;
                  const rows = Math.ceil(count / cols);

                  const tMin = Number(selectedRoom.temp_min);
                  const tMax = Number(selectedRoom.temp_max);

                  const getColor = (t: number) => {
                    const ratio = Math.max(0, Math.min(1, (t - tMin) / (tMax - tMin)));
                    if (ratio < 0.35) return '#60a5fa';
                    if (ratio < 0.55) return '#34d399';
                    if (ratio < 0.75) return '#fbbf24';
                    return '#f87171';
                  };

                  return (
                    <div>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: `repeat(${cols}, 1fr)`,
                          gap: '8px',
                        }}
                      >
                        {Array.from({ length: count }).map((_, idx) => {
                          const s = sensors.find((x) => x.sensor_index === idx);
                          const t = s?.temperature ?? Number(selectedRoom.temp_setpoint);
                          return (
                            <div
                              key={idx}
                              style={{
                                aspectRatio: '1',
                                borderRadius: '8px',
                                backgroundColor: getColor(t),
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'white',
                                fontSize: '12px',
                                fontWeight: 'bold',
                              }}
                            >
                              <div style={{ fontFamily: 'monospace' }}>{t.toFixed(1)}C</div>
                              <div style={{ opacity: 0.8, fontSize: '10px' }}>S{idx + 1}</div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex items-center gap-2 mt-4">
                        <span className="text-xs text-gray-400">Frio</span>
                        <div
                          className="flex-1 h-2 rounded-full"
                          style={{
                            background: 'linear-gradient(to right, #60a5fa, #34d399, #fbbf24, #f87171)',
                          }}
                        />
                        <span className="text-xs text-gray-400">Caliente</span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
