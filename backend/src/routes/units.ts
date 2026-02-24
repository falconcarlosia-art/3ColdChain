import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { query } from '../models/db';

const router = Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const result = await query(`
      SELECT tu.*,
        (SELECT row_to_json(gr) FROM (
          SELECT latitude, longitude, speed, time FROM gps_readings
          WHERE unit_id = tu.id ORDER BY time DESC LIMIT 1
        ) gr) as last_gps,
        (SELECT row_to_json(tr) FROM (
          SELECT temperature::float8, humidity::float8, door_open, battery_level::float8, time FROM transport_readings
          WHERE unit_id = tu.id ORDER BY time DESC LIMIT 1
        ) tr) as last_reading,
        (SELECT COUNT(*)::int FROM alerts WHERE source_id = tu.id AND status = 'active') as active_alerts
      FROM transport_units tu WHERE tu.active = true
      ORDER BY tu.id
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Units error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await query(
      'SELECT * FROM transport_units WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Unit not found' });
      return;
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id/history', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const hours = Math.min(parseInt((req.query.hours as string) || '24'), 720);
    const result = await query(`
      SELECT
        time_bucket('5 minutes', time) as bucket,
        AVG(temperature)::float8 as avg_temp,
        MIN(temperature)::float8 as min_temp,
        MAX(temperature)::float8 as max_temp,
        AVG(humidity)::float8 as avg_humidity,
        BOOL_OR(door_open) as door_opened
      FROM transport_readings
      WHERE unit_id = $1 AND time > NOW() - ($2 || ' hours')::interval
      GROUP BY bucket ORDER BY bucket
    `, [id, hours]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id/gps', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const hours = Math.min(parseInt((req.query.hours as string) || '8'), 48);
    const result = await query(`
      SELECT latitude, longitude, speed, heading, time
      FROM gps_readings
      WHERE unit_id = $1 AND time > NOW() - ($2 || ' hours')::interval
      ORDER BY time ASC
    `, [id, hours]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
