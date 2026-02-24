import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { query } from '../models/db';

const router = Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const result = await query(`
      SELECT w.*,
        COALESCE(json_agg(
          json_build_object(
            'id', cr.id,
            'name', cr.name,
            'product_type', cr.product_type,
            'temp_setpoint', cr.temp_setpoint,
            'temp_min', cr.temp_min,
            'temp_max', cr.temp_max,
            'capacity_m3', cr.capacity_m3,
            'sensor_count', cr.sensor_count,
            'last_reading', (
              SELECT row_to_json(lr) FROM (
                SELECT temperature::float8, humidity::float8, door_open, compressor_on, time
                FROM cold_room_readings WHERE room_id = cr.id
                ORDER BY time DESC LIMIT 1
              ) lr
            ),
            'active_alerts', (
              SELECT COUNT(*)::int FROM alerts
              WHERE source_id = cr.id AND status = 'active'
            )
          )
        ) FILTER (WHERE cr.id IS NOT NULL), '[]') as cold_rooms
      FROM warehouses w
      LEFT JOIN cold_rooms cr ON w.id = cr.warehouse_id AND cr.active = true
      WHERE w.active = true
      GROUP BY w.id
      ORDER BY w.id
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Warehouses error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:warehouseId/rooms/:roomId/history', authenticate, async (req, res) => {
  try {
    const { roomId } = req.params;
    const hours = Math.min(parseInt((req.query.hours as string) || '24'), 720);
    const result = await query(`
      SELECT
        time_bucket('10 minutes', time) as bucket,
        AVG(temperature)::float8 as avg_temp,
        MIN(temperature)::float8 as min_temp,
        MAX(temperature)::float8 as max_temp,
        AVG(humidity)::float8 as avg_humidity,
        BOOL_OR(door_open) as door_opened,
        BOOL_OR(compressor_on) as compressor_on
      FROM cold_room_readings
      WHERE room_id = $1 AND time > NOW() - ($2 || ' hours')::interval
      GROUP BY bucket ORDER BY bucket
    `, [roomId, hours]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:warehouseId/rooms/:roomId/heatmap', authenticate, async (req, res) => {
  try {
    const { roomId } = req.params;
    const result = await query(`
      SELECT
        sensor_index,
        AVG(temperature)::float8 as avg_temp,
        MAX(temperature)::float8 as max_temp,
        MIN(temperature)::float8 as min_temp
      FROM cold_room_readings
      WHERE room_id = $1 AND time > NOW() - INTERVAL '1 hour'
      GROUP BY sensor_index
      ORDER BY sensor_index
    `, [roomId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
