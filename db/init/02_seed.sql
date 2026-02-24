-- Seed data for Cold Chain IIoT Platform

-- Users (password: coldchain2024 for all)
INSERT INTO users (email, password_hash, name, role) VALUES
  ('admin@coldchain.com', '$2b$10$rOIRsimulatedhashADMIN', 'Administrador Sistema', 'admin'),
  ('calidad@coldchain.com', '$2b$10$rOIRsimulatedhashQUALITY', 'María González', 'quality'),
  ('almacen1@coldchain.com', '$2b$10$rOIRsimulatedhashWAREH1', 'Carlos López', 'warehouse_operator'),
  ('almacen2@coldchain.com', '$2b$10$rOIRsimulatedhashWAREH2', 'Ana Martínez', 'warehouse_operator'),
  ('conductor1@coldchain.com', '$2b$10$rOIRsimulatedhashDRIV1', 'Juan Pérez', 'driver'),
  ('conductor2@coldchain.com', '$2b$10$rOIRsimulatedhashDRIV2', 'Roberto Silva', 'driver'),
  ('conductor3@coldchain.com', '$2b$10$rOIRsimulatedhashDRIV3', 'Diego Torres', 'driver');

-- Warehouses (Buenos Aires area)
INSERT INTO warehouses (id, name, address, latitude, longitude) VALUES
  ('WH-001', 'Almacén Central CABA', 'Av. Córdoba 1234, CABA', -34.5975, -58.4260),
  ('WH-002', 'Depósito Zona Norte', 'Ruta 9 km 45, Pilar', -34.4596, -58.9145);

-- Cold rooms
INSERT INTO cold_rooms (id, warehouse_id, name, product_type, temp_setpoint, temp_min, temp_max, capacity_m3, sensor_count) VALUES
  ('CAM-001', 'WH-001', 'Cámara Congelados A', 'Congelados', -20.0, -22.0, -18.0, 150.0, 6),
  ('CAM-002', 'WH-001', 'Cámara Refrigerados B', 'Refrigerados', 5.0, 2.0, 8.0, 120.0, 4),
  ('CAM-003', 'WH-001', 'Cámara Farmacéuticos', 'Farmacéuticos', 5.0, 2.0, 8.0, 80.0, 6),
  ('CAM-004', 'WH-002', 'Cámara Congelados Norte', 'Congelados', -20.0, -22.0, -18.0, 200.0, 6),
  ('CAM-005', 'WH-002', 'Cámara Frescos Norte', 'Frescos', 12.0, 10.0, 15.0, 100.0, 4),
  ('CAM-006', 'WH-002', 'Cámara Refrigerados Norte', 'Refrigerados', 5.0, 2.0, 8.0, 130.0, 4);

-- Transport units
INSERT INTO transport_units (id, name, type, plate, driver_id, temp_min, temp_max, product_type) VALUES
  ('TK-001', 'Camión Frigorífico 1', 'refrigerated_truck', 'AB-123-CD', 5, -22.0, -18.0, 'Congelados'),
  ('TK-002', 'Camión Frigorífico 2', 'refrigerated_truck', 'EF-456-GH', 6, -22.0, -18.0, 'Congelados'),
  ('TK-003', 'Van Refrigerada 1', 'van', 'IJ-789-KL', 7, 2.0, 8.0, 'Refrigerados'),
  ('TK-004', 'Camión Farmacéutico', 'refrigerated_truck', 'MN-012-OP', NULL, 2.0, 8.0, 'Farmacéuticos'),
  ('TK-005', 'Contenedor Frigorífico', 'container', 'QR-345-ST', NULL, -22.0, -18.0, 'Congelados');

-- HACCP Checkpoints
INSERT INTO haccp_checkpoints (name, description, category, responsible_role, frequency_hours) VALUES
  ('Control Temperatura Transporte', 'Verificar temperatura dentro de rango en todas las unidades activas', 'Transporte', 'driver', 4),
  ('Registro Temperatura Cámaras', 'Verificar y registrar temperatura de todas las cámaras', 'Almacén', 'warehouse_operator', 2),
  ('Verificación Estado Puertas', 'Comprobar sellado y estado de puertas en cámaras y unidades', 'General', 'warehouse_operator', 8),
  ('Calibración Sensores', 'Verificar calibración de sensores de temperatura y humedad', 'Mantenimiento', 'admin', 168),
  ('Reporte Diario Operación', 'Generar y revisar reporte diario de operaciones', 'Calidad', 'quality', 24),
  ('Verificación Productos', 'Revisar estado y fechas de vencimiento de productos almacenados', 'Calidad', 'quality', 24),
  ('Control de Accesos', 'Verificar registro de accesos a cámaras y áreas restringidas', 'Seguridad', 'admin', 24);

-- Inventory
INSERT INTO inventory (room_id, product_name, batch_lot, quantity, unit, entry_date, expiry_date, supplier) VALUES
  ('CAM-001', 'Helado Premium Vainilla', 'LOT-2024-001', 500.0, 'kg', NOW() - INTERVAL '3 days', NOW() + INTERVAL '180 days', 'Helados SA'),
  ('CAM-001', 'Pollo Congelado', 'LOT-2024-002', 1200.0, 'kg', NOW() - INTERVAL '1 day', NOW() + INTERVAL '30 days', 'Avícola Norte'),
  ('CAM-002', 'Yogur Natural', 'LOT-2024-003', 800.0, 'litros', NOW() - INTERVAL '2 days', NOW() + INTERVAL '15 days', 'Lácteos Sur'),
  ('CAM-002', 'Queso Fresco', 'LOT-2024-004', 300.0, 'kg', NOW() - INTERVAL '1 day', NOW() + INTERVAL '20 days', 'Quesería Del Valle'),
  ('CAM-003', 'Insulina Tipo A', 'LOT-FARM-001', 50.0, 'cajas', NOW() - INTERVAL '5 days', NOW() + INTERVAL '365 days', 'Lab Pharma'),
  ('CAM-003', 'Vacuna Influenza', 'LOT-FARM-002', 200.0, 'dosis', NOW() - INTERVAL '2 days', NOW() + INTERVAL '90 days', 'BioMed SA');

-- Historical GPS data (simulate 1 week of data for TK-001)
INSERT INTO gps_readings (time, unit_id, latitude, longitude, speed)
SELECT
  NOW() - (i * INTERVAL '30 seconds'),
  'TK-001',
  -34.5975 + (sin(i * 0.01) * 0.15),
  -58.4260 + (cos(i * 0.01) * 0.20),
  50 + (random() * 40)
FROM generate_series(1, 20160) AS i; -- 7 days * 24h * 120 readings/h = 20160

-- Historical temperature data for TK-001 (1 week)
INSERT INTO transport_readings (time, unit_id, temperature, humidity, door_open, battery_level)
SELECT
  NOW() - (i * INTERVAL '30 seconds'),
  'TK-001',
  -19.5 + (sin(i * 0.05) * 0.4) + (random() - 0.5) * 0.3,
  70 + (random() * 15),
  (random() < 0.05),
  95 - (i * 0.001)
FROM generate_series(1, 20160) AS i;

-- Historical temperature data for CAM-001 (1 week)
INSERT INTO cold_room_readings (time, room_id, temperature, humidity, door_open, compressor_on, sensor_index)
SELECT
  NOW() - (i * INTERVAL '10 seconds'),
  'CAM-001',
  -20.0 + (sin(i * 0.03) * 0.4) + (random() - 0.5) * 0.2,
  75 + (random() * 10),
  (random() < 0.02),
  (MOD(i, 120) < 90),
  s.idx
FROM generate_series(1, 60480) AS i, (VALUES (0),(1),(2),(3),(4),(5)) AS s(idx);

-- Simulate some excursions in history
INSERT INTO temperature_excursions (source_type, source_id, started_at, ended_at, max_temp, min_temp, duration_minutes, product_affected, batch_lot, corrective_action, severity, resolved) VALUES
  ('transport', 'TK-002', NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days' + INTERVAL '25 minutes', -15.2, -17.1, 25, 'Pollo Congelado', 'LOT-2024-002', 'Se ajustó temperatura del equipo. Producto evaluado por calidad.', 'moderate', true),
  ('cold_room', 'CAM-001', NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days' + INTERVAL '45 minutes', -16.8, -21.5, 45, 'Helado Premium Vainilla', 'LOT-2024-001', 'Falla en compresor. Técnico intervino. Producto descartado parcialmente.', 'critical', true),
  ('transport', 'TK-004', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day' + INTERVAL '12 minutes', 9.8, 7.2, 12, 'Insulina Tipo A', 'LOT-FARM-001', 'Puerta mal cerrada. Corregida inmediatamente. Producto bajo observación.', 'minor', true),
  ('cold_room', 'CAM-002', NOW() - INTERVAL '6 hours', NULL, 10.1, 7.8, NULL, 'Yogur Natural', 'LOT-2024-003', NULL, 'moderate', false);

-- Historical resolved alerts
INSERT INTO alerts (type, severity, source_type, source_id, title, description, value, threshold, status, escalation_level, resolved_at, response_time_minutes, created_at) VALUES
  ('temperature_excursion', 'critical', 'transport', 'TK-002', 'Excursión de temperatura en TK-002', 'Temperatura -15.2°C fuera de rango [-22°C, -18°C]', -15.2, -18.0, 'resolved', 2, NOW() - INTERVAL '4 days 23 hours', 8, NOW() - INTERVAL '5 days'),
  ('door_open', 'warning', 'cold_room', 'CAM-001', 'Puerta abierta >3 min en Cámara Congelados A', 'Puerta de CAM-001 abierta por 8 minutos', 480, 180, 'resolved', 1, NOW() - INTERVAL '2 days 23 hours', 3, NOW() - INTERVAL '3 days'),
  ('temperature_excursion', 'critical', 'cold_room', 'CAM-001', 'Excursión temperatura en Cámara Congelados A', 'Temperatura -16.8°C fuera de rango [-22°C, -18°C]', -16.8, -18.0, 'resolved', 3, NOW() - INTERVAL '2 days 23 hours', 45, NOW() - INTERVAL '3 days');
