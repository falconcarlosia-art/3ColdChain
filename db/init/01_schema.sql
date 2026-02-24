-- Enable TimescaleDB
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Users and authentication
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'quality', 'warehouse_operator', 'driver')),
  assigned_unit_id VARCHAR(50),
  assigned_warehouse_id VARCHAR(50),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transport units
CREATE TABLE transport_units (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('refrigerated_truck', 'van', 'container')),
  plate VARCHAR(20) UNIQUE NOT NULL,
  driver_id INTEGER REFERENCES users(id),
  temp_min DECIMAL(5,2) NOT NULL DEFAULT -22.0,
  temp_max DECIMAL(5,2) NOT NULL DEFAULT -18.0,
  temp_warning_threshold DECIMAL(5,2) DEFAULT 0.1,
  product_type VARCHAR(100),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- GPS readings (time-series)
CREATE TABLE gps_readings (
  time TIMESTAMPTZ NOT NULL,
  unit_id VARCHAR(50) NOT NULL REFERENCES transport_units(id),
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  speed DECIMAL(5,2),
  heading DECIMAL(5,2),
  altitude DECIMAL(8,2)
);
SELECT create_hypertable('gps_readings', 'time');

-- Temperature readings for transport (time-series)
CREATE TABLE transport_readings (
  time TIMESTAMPTZ NOT NULL,
  unit_id VARCHAR(50) NOT NULL REFERENCES transport_units(id),
  temperature DECIMAL(6,3) NOT NULL,
  humidity DECIMAL(5,2),
  door_open BOOLEAN DEFAULT false,
  battery_level DECIMAL(5,2),
  signal_strength INTEGER
);
SELECT create_hypertable('transport_readings', 'time');

-- Warehouses
CREATE TABLE warehouses (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  address TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cold rooms/cameras
CREATE TABLE cold_rooms (
  id VARCHAR(50) PRIMARY KEY,
  warehouse_id VARCHAR(50) NOT NULL REFERENCES warehouses(id),
  name VARCHAR(255) NOT NULL,
  product_type VARCHAR(100) NOT NULL,
  temp_setpoint DECIMAL(5,2) NOT NULL,
  temp_min DECIMAL(5,2) NOT NULL,
  temp_max DECIMAL(5,2) NOT NULL,
  capacity_m3 DECIMAL(8,2),
  sensor_count INTEGER DEFAULT 4,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cold room readings (time-series)
CREATE TABLE cold_room_readings (
  time TIMESTAMPTZ NOT NULL,
  room_id VARCHAR(50) NOT NULL REFERENCES cold_rooms(id),
  temperature DECIMAL(6,3) NOT NULL,
  humidity DECIMAL(5,2),
  door_open BOOLEAN DEFAULT false,
  door_open_duration INTEGER DEFAULT 0,
  compressor_on BOOLEAN DEFAULT true,
  sensor_index INTEGER DEFAULT 0
);
SELECT create_hypertable('cold_room_readings', 'time');

-- Routes
CREATE TABLE routes (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  unit_id VARCHAR(50) REFERENCES transport_units(id),
  origin_warehouse_id VARCHAR(50) REFERENCES warehouses(id),
  planned_route JSONB,
  waypoints JSONB,
  status VARCHAR(50) DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'completed', 'cancelled')),
  planned_departure TIMESTAMPTZ,
  actual_departure TIMESTAMPTZ,
  planned_arrival TIMESTAMPTZ,
  actual_arrival TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Temperature excursions
CREATE TABLE temperature_excursions (
  id SERIAL PRIMARY KEY,
  source_type VARCHAR(20) NOT NULL CHECK (source_type IN ('transport', 'cold_room')),
  source_id VARCHAR(50) NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  max_temp DECIMAL(6,3),
  min_temp DECIMAL(6,3),
  duration_minutes INTEGER,
  product_affected VARCHAR(255),
  batch_lot VARCHAR(100),
  corrective_action TEXT,
  severity VARCHAR(20) DEFAULT 'minor' CHECK (severity IN ('minor', 'moderate', 'critical')),
  resolved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Alerts
CREATE TABLE alerts (
  id SERIAL PRIMARY KEY,
  type VARCHAR(50) NOT NULL,
  severity VARCHAR(20) NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
  source_type VARCHAR(20) NOT NULL,
  source_id VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  value DECIMAL(10,3),
  threshold DECIMAL(10,3),
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'acknowledged', 'resolved')),
  escalation_level INTEGER DEFAULT 1,
  acknowledged_by INTEGER REFERENCES users(id),
  acknowledged_at TIMESTAMPTZ,
  resolved_by INTEGER REFERENCES users(id),
  resolved_at TIMESTAMPTZ,
  response_time_minutes INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- HACCP checkpoints
CREATE TABLE haccp_checkpoints (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(100),
  responsible_role VARCHAR(50),
  frequency_hours INTEGER DEFAULT 24,
  active BOOLEAN DEFAULT true
);

-- HACCP verification records
CREATE TABLE haccp_verifications (
  id SERIAL PRIMARY KEY,
  checkpoint_id INTEGER REFERENCES haccp_checkpoints(id),
  verified_by INTEGER REFERENCES users(id),
  status VARCHAR(20) NOT NULL CHECK (status IN ('pass', 'fail', 'pending')),
  notes TEXT,
  verified_at TIMESTAMPTZ DEFAULT NOW()
);

-- Inventory
CREATE TABLE inventory (
  id SERIAL PRIMARY KEY,
  room_id VARCHAR(50) REFERENCES cold_rooms(id),
  product_name VARCHAR(255) NOT NULL,
  batch_lot VARCHAR(100) NOT NULL,
  quantity DECIMAL(10,2),
  unit VARCHAR(50),
  entry_date TIMESTAMPTZ DEFAULT NOW(),
  expiry_date TIMESTAMPTZ,
  supplier VARCHAR(255),
  remaining_shelf_life_hours DECIMAL(10,2),
  accumulated_excursion_minutes INTEGER DEFAULT 0
);

-- Continuous aggregates for fast queries
CREATE MATERIALIZED VIEW transport_readings_hourly
WITH (timescaledb.continuous) AS
SELECT
  time_bucket('1 hour', time) AS bucket,
  unit_id,
  AVG(temperature) AS avg_temp,
  MIN(temperature) AS min_temp,
  MAX(temperature) AS max_temp,
  AVG(humidity) AS avg_humidity,
  BOOL_OR(door_open) AS door_opened
FROM transport_readings
GROUP BY bucket, unit_id
WITH NO DATA;

CREATE MATERIALIZED VIEW cold_room_readings_hourly
WITH (timescaledb.continuous) AS
SELECT
  time_bucket('1 hour', time) AS bucket,
  room_id,
  AVG(temperature) AS avg_temp,
  MIN(temperature) AS min_temp,
  MAX(temperature) AS max_temp,
  AVG(humidity) AS avg_humidity,
  BOOL_OR(door_open) AS door_opened
FROM cold_room_readings
GROUP BY bucket, room_id
WITH NO DATA;
