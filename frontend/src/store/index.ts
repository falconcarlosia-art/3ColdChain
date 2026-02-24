import { create } from 'zustand';
import type { User, TransportUnit, Warehouse, Alert, KPIData } from '../types';

interface LiveGPSData {
  lat: number;
  lng: number;
  speed: number;
  timestamp: string;
}
interface LiveTempData {
  temperature: number;
  humidity: number;
  door_open: boolean;
  battery_level?: number;
  timestamp: string;
}
interface LiveColdRoomData {
  temperature: number;
  humidity: number;
  door_open: boolean;
  compressor_on: boolean;
  sensor_index: number;
  timestamp: string;
}

interface AppState {
  user: User | null;
  token: string | null;
  units: TransportUnit[];
  warehouses: Warehouse[];
  alerts: Alert[];
  kpis: KPIData | null;
  selectedUnitId: string | null;
  selectedWarehouseId: string | null;
  selectedRoomId: string | null;
  liveGPS: Record<string, LiveGPSData>;
  liveTemps: Record<string, LiveTempData>;
  liveColdRooms: Record<string, LiveColdRoomData[]>;

  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  setUnits: (units: TransportUnit[]) => void;
  setWarehouses: (warehouses: Warehouse[]) => void;
  setAlerts: (alerts: Alert[]) => void;
  setKPIs: (kpis: KPIData) => void;
  setSelectedUnit: (id: string | null) => void;
  setSelectedWarehouse: (id: string | null) => void;
  setSelectedRoom: (id: string | null) => void;
  updateLiveGPS: (unitId: string, data: LiveGPSData) => void;
  updateLiveTemp: (unitId: string, data: LiveTempData) => void;
  updateLiveColdRoom: (roomId: string, data: LiveColdRoomData) => void;
  addAlert: (alert: Alert) => void;
}

export const useStore = create<AppState>((set) => ({
  user: null,
  token: localStorage.getItem('token'),
  units: [],
  warehouses: [],
  alerts: [],
  kpis: null,
  selectedUnitId: null,
  selectedWarehouseId: null,
  selectedRoomId: null,
  liveGPS: {},
  liveTemps: {},
  liveColdRooms: {},

  setUser: (user) => set({ user }),
  setToken: (token) => {
    if (token) localStorage.setItem('token', token);
    else localStorage.removeItem('token');
    set({ token });
  },
  setUnits: (units) => set({ units }),
  setWarehouses: (warehouses) => set({ warehouses }),
  setAlerts: (alerts) => set({ alerts }),
  setKPIs: (kpis) => set({ kpis }),
  setSelectedUnit: (id) => set({ selectedUnitId: id }),
  setSelectedWarehouse: (id) => set({ selectedWarehouseId: id }),
  setSelectedRoom: (id) => set({ selectedRoomId: id }),

  updateLiveGPS: (unitId, data) =>
    set((state) => ({
      liveGPS: { ...state.liveGPS, [unitId]: data },
    })),

  updateLiveTemp: (unitId, data) =>
    set((state) => ({
      liveTemps: { ...state.liveTemps, [unitId]: data },
    })),

  updateLiveColdRoom: (roomId, data) =>
    set((state) => ({
      liveColdRooms: {
        ...state.liveColdRooms,
        [roomId]: [
          ...(state.liveColdRooms[roomId] || []).filter(
            (r) => r.sensor_index !== data.sensor_index
          ),
          data,
        ],
      },
    })),

  addAlert: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts].slice(0, 200),
    })),
}));
