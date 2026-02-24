export type UserRole = 'admin' | 'quality' | 'warehouse_operator' | 'driver';

export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

export interface TransportUnit {
  id: string;
  name: string;
  type: 'refrigerated_truck' | 'van' | 'container';
  plate: string;
  temp_min: number;
  temp_max: number;
  product_type: string;
  active_alerts: number;
  last_gps?: {
    latitude: number;
    longitude: number;
    speed: number;
    time: string;
  };
  last_reading?: {
    temperature: number;
    humidity: number;
    door_open: boolean;
    battery_level: number;
    time: string;
  };
}

export interface Warehouse {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  cold_rooms: ColdRoom[];
}

export interface ColdRoom {
  id: string;
  warehouse_id: string;
  name: string;
  product_type: string;
  temp_setpoint: number;
  temp_min: number;
  temp_max: number;
  capacity_m3: number;
  sensor_count: number;
  active_alerts: number;
  last_reading?: {
    temperature: number;
    humidity: number;
    door_open: boolean;
    compressor_on: boolean;
    time: string;
  };
}

export type TempStatus = 'ok' | 'warning' | 'critical' | 'unknown';

export interface Alert {
  id: number;
  type: string;
  severity: 'info' | 'warning' | 'critical';
  source_type: string;
  source_id: string;
  title: string;
  description: string;
  value: number;
  threshold: number;
  status: 'active' | 'acknowledged' | 'resolved';
  escalation_level: number;
  created_at: string;
  acknowledged_at?: string;
  resolved_at?: string;
  acknowledged_by_name?: string;
  response_time_minutes?: number;
}

export interface TemperatureReading {
  bucket: string;
  avg_temp: number;
  min_temp: number;
  max_temp: number;
  avg_humidity: number;
  door_opened: boolean;
}

export interface Excursion {
  id: number;
  source_type: string;
  source_id: string;
  started_at: string;
  ended_at?: string;
  max_temp: number;
  min_temp: number;
  duration_minutes?: number;
  product_affected?: string;
  batch_lot?: string;
  corrective_action?: string;
  severity: 'minor' | 'moderate' | 'critical';
  resolved: boolean;
}

export interface KPIData {
  active_units: number;
  excursions_30d: number;
  delivery_compliance_pct: number;
  avg_response_time: number;
  active_alerts: number;
}

export function getTempStatus(temp: number, min: number, max: number): TempStatus {
  if (temp === null || temp === undefined) return 'unknown';
  const warningBuffer = (max - min) * 0.1;
  if (temp < min || temp > max) return 'critical';
  if (temp < min + warningBuffer || temp > max - warningBuffer) return 'warning';
  return 'ok';
}

export const TEMP_STATUS_COLORS: Record<TempStatus, string> = {
  ok: '#22c55e',
  warning: '#eab308',
  critical: '#ef4444',
  unknown: '#94a3b8',
};
