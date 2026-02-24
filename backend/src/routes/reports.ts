import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { query } from '../models/db';

const router = Router();

router.get('/kpis', authenticate, async (req, res) => {
  try {
    const result = await query(`
      SELECT
        (SELECT COUNT(*)::int FROM transport_units WHERE active = true) as active_units,
        (SELECT COUNT(*)::int FROM temperature_excursions
          WHERE created_at > NOW() - INTERVAL '30 days') as excursions_30d,
        (SELECT ROUND(
          CASE WHEN COUNT(*) > 0 THEN
            100.0 - (
              COUNT(*) FILTER (WHERE tr.temperature < tu.temp_min OR tr.temperature > tu.temp_max)::decimal /
              COUNT(*) * 100
            )
          ELSE 100.0 END, 2
        )::float8
        FROM transport_readings tr
        JOIN transport_units tu ON tr.unit_id = tu.id
        WHERE tr.time > NOW() - INTERVAL '30 days') as delivery_compliance_pct,
        (SELECT ROUND(AVG(response_time_minutes), 1)::float8
          FROM alerts
          WHERE resolved_at IS NOT NULL
          AND created_at > NOW() - INTERVAL '30 days') as avg_response_time,
        (SELECT COUNT(*)::int FROM alerts WHERE status = 'active') as active_alerts
    `);
    res.json(result.rows[0]);
  } catch (err) {
    console.error('KPIs error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/daily', authenticate, async (req, res) => {
  try {
    const targetDate = req.query.date
      ? new Date(req.query.date as string)
      : new Date();

    const [unitStats, alertStats, excursionStats, complianceStats] = await Promise.all([
      query(`
        SELECT
          tu.id,
          tu.name,
          COUNT(DISTINCT DATE_TRUNC('hour', tr.time))::int as hours_monitored,
          ROUND(AVG(tr.temperature), 2)::float8 as avg_temp,
          COUNT(*) FILTER (WHERE tr.temperature < tu.temp_min OR tr.temperature > tu.temp_max)::int as out_of_range_readings,
          COUNT(*)::int as total_readings
        FROM transport_units tu
        LEFT JOIN transport_readings tr ON tu.id = tr.unit_id
          AND tr.time::date = $1::date
        GROUP BY tu.id, tu.name, tu.temp_min, tu.temp_max
        ORDER BY tu.id
      `, [targetDate]),
      query(`
        SELECT
          severity,
          COUNT(*)::int as count,
          ROUND(AVG(response_time_minutes), 1)::float8 as avg_response
        FROM alerts
        WHERE created_at::date = $1::date
        GROUP BY severity
      `, [targetDate]),
      query(`
        SELECT
          COUNT(*)::int as count,
          ROUND(AVG(duration_minutes), 1)::float8 as avg_duration
        FROM temperature_excursions
        WHERE created_at::date = $1::date
      `, [targetDate]),
      query(`
        SELECT
          COUNT(*) FILTER (WHERE status = 'pass')::int as pass_count,
          COUNT(*) FILTER (WHERE status = 'fail')::int as fail_count,
          COUNT(*)::int as total_count
        FROM haccp_verifications
        WHERE verified_at::date = $1::date
      `, [targetDate]),
    ]);

    res.json({
      date: targetDate,
      units: unitStats.rows,
      alerts: alertStats.rows,
      excursions: excursionStats.rows[0],
      compliance: complianceStats.rows[0],
    });
  } catch (err) {
    console.error('Daily report error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
