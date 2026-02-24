import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import { useStore } from '../store';
import { getTempStatus, TEMP_STATUS_COLORS } from '../types';
import { Droplets, DoorOpen, Battery, Clock, Navigation } from 'lucide-react';
import { format, parseISO } from 'date-fns';

// Fix Leaflet default icon path issue with bundlers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function createTruckIcon(color: string, pulse = false) {
  const pulseEl = pulse
    ? `<span style="position:absolute;inset:-5px;border-radius:50%;background:${color};opacity:0.4;animation:ping 1.2s cubic-bezier(0,0,0.2,1) infinite;"></span>`
    : '';
  const html = `
    <div style="position:relative;width:36px;height:36px;cursor:pointer;">
      ${pulseEl}
      <div style="width:36px;height:36px;border-radius:50%;background:${color};border:3px solid white;
        display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 2px 8px rgba(0,0,0,0.3);">
        🚛
      </div>
    </div>
    <style>@keyframes ping{75%,100%{transform:scale(2);opacity:0;}}</style>`;
  return L.divIcon({
    html,
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -20],
  });
}

function createWarehouseIcon() {
  const html = `<div style="width:34px;height:34px;border-radius:8px;background:#1e3a5f;border:2px solid white;
    display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 2px 6px rgba(0,0,0,0.3);">
    🏭</div>`;
  return L.divIcon({ html, className: '', iconSize: [34, 34], iconAnchor: [17, 17] });
}

export default function MapPage() {
  const units = useStore((s) => s.units);
  const warehouses = useStore((s) => s.warehouses);
  const liveGPS = useStore((s) => s.liveGPS);
  const liveTemps = useStore((s) => s.liveTemps);
  const selectedUnitId = useStore((s) => s.selectedUnitId);
  const setSelectedUnit = useStore((s) => s.setSelectedUnit);
  const [filter, setFilter] = useState<'all' | 'alert' | 'ok'>('all');

  const getPos = (unit: typeof units[0]) => {
    const live = liveGPS[unit.id];
    if (live) return { lat: live.lat, lng: live.lng };
    if (unit.last_gps) return { lat: unit.last_gps.latitude, lng: unit.last_gps.longitude };
    return null;
  };

  const getTemp = (unit: typeof units[0]) => {
    return liveTemps[unit.id]?.temperature ?? unit.last_reading?.temperature;
  };

  const getStatus = (unit: typeof units[0]) => {
    const t = getTemp(unit);
    if (t === undefined) return 'unknown' as const;
    return getTempStatus(t, unit.temp_min, unit.temp_max);
  };

  const filtered = units.filter((u) => {
    const s = getStatus(u);
    if (filter === 'alert') return s !== 'ok' && s !== 'unknown';
    if (filter === 'ok') return s === 'ok';
    return true;
  });

  const selectedUnit = units.find((u) => u.id === selectedUnitId);

  return (
    <div className="h-full flex gap-4" style={{ height: 'calc(100vh - 9rem)' }}>
      {/* Unit List Panel */}
      <div className="w-72 flex-shrink-0 bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Unidades Activas</h2>
          <p className="text-xs text-gray-400 mt-0.5">{units.length} en operacion</p>
          <div className="flex gap-1.5 mt-3">
            {(['all', 'alert', 'ok'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 text-xs py-1.5 rounded-lg font-medium transition-colors ${
                  filter === f
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {f === 'all' ? 'Todos' : f === 'alert' ? 'Alertas' : 'OK'}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {filtered.map((unit) => {
            const temp = getTemp(unit);
            const status = getStatus(unit);
            const color = TEMP_STATUS_COLORS[status];
            const isSelected = selectedUnitId === unit.id;

            return (
              <div
                key={unit.id}
                onClick={() => setSelectedUnit(isSelected ? null : unit.id)}
                className={`p-3 rounded-lg mb-1.5 cursor-pointer transition-all border ${
                  isSelected
                    ? 'border-blue-400 bg-blue-50'
                    : 'border-transparent hover:bg-gray-50'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="relative mt-1 w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }}>
                    {status === 'critical' && (
                      <span
                        className="absolute inset-0 rounded-full animate-ping"
                        style={{ backgroundColor: color, opacity: 0.5 }}
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-gray-800">{unit.id}</span>
                      {temp !== undefined && (
                        <span className="font-mono text-sm font-bold" style={{ color }}>
                          {temp.toFixed(1)}C
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 truncate mt-0.5">{unit.name}</div>
                    <div className="text-xs text-gray-400">{unit.product_type}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Map */}
      <div className="flex-1 relative min-w-0">
        <MapContainer
          center={[-34.5975, -58.426]}
          zoom={10}
          style={{ width: '100%', height: '100%', borderRadius: '12px' }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />

          {/* Warehouse markers */}
          {warehouses.map((wh) => (
            <Marker
              key={wh.id}
              position={[wh.latitude, wh.longitude]}
              icon={createWarehouseIcon()}
            >
              <Popup>
                <div className="text-sm font-semibold">{wh.name}</div>
                <div className="text-xs text-gray-500 mt-1">{wh.address}</div>
                <div className="text-xs text-gray-400 mt-1">
                  {wh.cold_rooms?.length || 0} camaras frigorificas
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Geofences */}
          {warehouses.map((wh) => (
            <Circle
              key={`geo-${wh.id}`}
              center={[wh.latitude, wh.longitude]}
              radius={600}
              pathOptions={{
                color: '#1e3a5f',
                fillColor: '#1e3a5f',
                fillOpacity: 0.04,
                weight: 1.5,
                dashArray: '6,4',
              }}
            />
          ))}

          {/* Truck markers */}
          {filtered.map((unit) => {
            const pos = getPos(unit);
            if (!pos) return null;
            const status = getStatus(unit);
            const color = TEMP_STATUS_COLORS[status];
            const temp = getTemp(unit);
            const liveTemp = liveTemps[unit.id];
            const liveGPSData = liveGPS[unit.id];

            return (
              <Marker
                key={unit.id}
                position={[pos.lat, pos.lng]}
                icon={createTruckIcon(color, status === 'critical')}
                eventHandlers={{ click: () => setSelectedUnit(unit.id) }}
              >
                <Popup>
                  <div style={{ minWidth: '180px' }}>
                    <div className="font-bold text-gray-800 mb-2">
                      {unit.id} — {unit.name}
                    </div>
                    <table style={{ fontSize: '12px', width: '100%' }}>
                      <tbody>
                        <tr>
                          <td className="text-gray-500 pr-2">Temperatura</td>
                          <td className="font-bold" style={{ color }}>
                            {temp !== undefined ? `${temp.toFixed(1)}C` : '--'}
                          </td>
                        </tr>
                        <tr>
                          <td className="text-gray-500 pr-2">Humedad</td>
                          <td>{(liveTemp?.humidity || unit.last_reading?.humidity || 0).toFixed(0)}%</td>
                        </tr>
                        <tr>
                          <td className="text-gray-500 pr-2">Velocidad</td>
                          <td>{(liveGPSData?.speed || unit.last_gps?.speed || 0).toFixed(0)} km/h</td>
                        </tr>
                        <tr>
                          <td className="text-gray-500 pr-2">Puerta</td>
                          <td style={{ color: liveTemp?.door_open ? '#ef4444' : '#22c55e', fontWeight: 600 }}>
                            {liveTemp?.door_open ? 'ABIERTA' : 'CERRADA'}
                          </td>
                        </tr>
                        <tr>
                          <td className="text-gray-500 pr-2">Producto</td>
                          <td>{unit.product_type}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>

        {/* Stats bar */}
        <div
          className="absolute bottom-4 left-4 right-4 bg-white rounded-xl p-3 flex items-center justify-around shadow-lg border border-gray-200"
          style={{ zIndex: 1000 }}
        >
          {[
            { label: 'Unidades', value: units.length, color: 'text-gray-800' },
            { label: 'En rango', value: units.filter((u) => getStatus(u) === 'ok').length, color: 'text-green-600' },
            { label: 'Advertencia', value: units.filter((u) => getStatus(u) === 'warning').length, color: 'text-yellow-500' },
            { label: 'Excursion', value: units.filter((u) => getStatus(u) === 'critical').length, color: 'text-red-500' },
            { label: 'Almacenes', value: warehouses.length, color: 'text-blue-600' },
          ].map(({ label, value, color }, i, arr) => (
            <div key={label} className="flex items-center">
              <div className="text-center px-2">
                <div className={`text-xl font-bold ${color}`}>{value}</div>
                <div className="text-xs text-gray-400">{label}</div>
              </div>
              {i < arr.length - 1 && <div className="w-px h-8 bg-gray-200" />}
            </div>
          ))}
        </div>
      </div>

      {/* Unit Detail Panel */}
      {selectedUnit && (() => {
        const temp = getTemp(selectedUnit);
        const status = getStatus(selectedUnit);
        const color = TEMP_STATUS_COLORS[status];
        const liveTemp = liveTemps[selectedUnit.id];
        const gpsData = liveGPS[selectedUnit.id];

        return (
          <div className="w-72 flex-shrink-0 bg-white rounded-xl shadow-sm border border-gray-100 p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-bold text-gray-800">{selectedUnit.id}</h3>
                <div className="text-xs text-gray-500">{selectedUnit.name}</div>
              </div>
              <button
                onClick={() => setSelectedUnit(null)}
                className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 text-lg"
              >
                &times;
              </button>
            </div>

            {/* Temperature display */}
            <div className="bg-gray-50 rounded-xl p-4 text-center mb-3">
              <div className="text-4xl font-bold font-mono" style={{ color }}>
                {temp !== undefined ? `${temp.toFixed(1)}C` : '--'}
              </div>
              <div className="text-xs text-gray-400 mt-1">
                Rango: {selectedUnit.temp_min}C / {selectedUnit.temp_max}C
              </div>
              <div
                className={`mt-2 inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                  status === 'ok'
                    ? 'bg-green-100 text-green-700'
                    : status === 'warning'
                    ? 'bg-yellow-100 text-yellow-700'
                    : status === 'critical'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-gray-100 text-gray-500'
                }`}
              >
                {status === 'ok'
                  ? 'Dentro de rango'
                  : status === 'warning'
                  ? 'Cerca del limite'
                  : status === 'critical'
                  ? 'EXCURSION'
                  : 'Sin datos'}
              </div>
            </div>

            {/* Metrics grid */}
            <div className="grid grid-cols-2 gap-2 mb-3">
              {[
                {
                  icon: Droplets,
                  label: 'Humedad',
                  value: `${(liveTemp?.humidity ?? selectedUnit.last_reading?.humidity ?? 0).toFixed(0)}%`,
                },
                {
                  icon: Navigation,
                  label: 'Velocidad',
                  value: `${(gpsData?.speed ?? selectedUnit.last_gps?.speed ?? 0).toFixed(0)} km/h`,
                },
                {
                  icon: DoorOpen,
                  label: 'Puerta',
                  value: (liveTemp?.door_open ?? selectedUnit.last_reading?.door_open) ? 'ABIERTA' : 'CERRADA',
                  valueClass: (liveTemp?.door_open ?? selectedUnit.last_reading?.door_open)
                    ? 'text-red-600'
                    : 'text-green-600',
                },
                {
                  icon: Battery,
                  label: 'Bateria',
                  value: `${(liveTemp?.battery_level ?? selectedUnit.last_reading?.battery_level ?? 0).toFixed(0)}%`,
                },
              ].map(({ icon: Icon, label, value, valueClass }) => (
                <div key={label} className="bg-gray-50 rounded-lg p-2.5">
                  <Icon className="w-4 h-4 text-gray-400 mb-1" />
                  <div className="text-xs text-gray-400">{label}</div>
                  <div className={`font-semibold text-sm mt-0.5 ${valueClass || 'text-gray-800'}`}>
                    {value}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-gray-50 rounded-lg p-3 mb-3">
              <div className="flex items-center gap-1.5 text-xs text-gray-400">
                <Clock className="w-3.5 h-3.5" />
                Ultimo reporte
              </div>
              <div className="text-sm font-medium text-gray-700 mt-1">
                {gpsData?.timestamp
                  ? format(new Date(gpsData.timestamp), 'HH:mm:ss')
                  : selectedUnit.last_gps?.time
                  ? format(parseISO(selectedUnit.last_gps.time), 'HH:mm:ss')
                  : 'Sin datos'}
              </div>
            </div>

            <div className="bg-blue-50 rounded-lg p-3">
              <div className="text-xs text-blue-500 font-medium">Producto</div>
              <div className="font-semibold text-blue-800 mt-0.5">{selectedUnit.product_type}</div>
              <div className="text-xs text-blue-500 mt-0.5 capitalize">
                {selectedUnit.type.replace(/_/g, ' ')} &bull; {selectedUnit.plate}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
