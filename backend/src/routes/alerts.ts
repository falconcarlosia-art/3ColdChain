import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { query } from '../models/db';
import { alertService } from '../services/alertService';
import type { AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const { status = 'active', limit = '50' } = req.query;
    const limitNum = Math.min(parseInt(limit as string), 200);
    const result = await query(`
      SELECT
        a.*,
        u1.name as acknowledged_by_name,
        u2.name as resolved_by_name
      FROM alerts a
      LEFT JOIN users u1 ON a.acknowledged_by = u1.id
      LEFT JOIN users u2 ON a.resolved_by = u2.id
      WHERE ($1 = 'all' OR a.status = $1)
      ORDER BY a.created_at DESC
      LIMIT $2
    `, [status, limitNum]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/stats', authenticate, async (req, res) => {
  try {
    const result = await query(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'active')::int as active_count,
        COUNT(*) FILTER (WHERE status = 'acknowledged')::int as acknowledged_count,
        COUNT(*) FILTER (WHERE status = 'resolved' AND resolved_at > NOW() - INTERVAL '24 hours')::int as resolved_today,
        ROUND(AVG(response_time_minutes) FILTER (WHERE response_time_minutes IS NOT NULL), 1) as avg_response_time,
        COUNT(*) FILTER (WHERE severity = 'critical' AND status = 'active')::int as critical_active
      FROM alerts
      WHERE created_at > NOW() - INTERVAL '7 days'
    `);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/acknowledge', authenticate, async (req: AuthRequest, res) => {
  try {
    await alertService.acknowledgeAlert(parseInt(req.params.id), req.user!.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/resolve', authenticate, async (req: AuthRequest, res) => {
  try {
    await alertService.resolveAlert(parseInt(req.params.id), req.user!.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
