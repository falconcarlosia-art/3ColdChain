import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { query } from '../models/db';

const router = Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const { resolved, limit = '50' } = req.query;
    const limitNum = Math.min(parseInt(limit as string), 200);
    const result = await query(`
      SELECT *, max_temp::float8, min_temp::float8 FROM temperature_excursions
      WHERE ($1::text IS NULL OR resolved = ($1 = 'true'))
      ORDER BY started_at DESC
      LIMIT $2
    `, [resolved as string ?? null, limitNum]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await query(
      'SELECT *, max_temp::float8, min_temp::float8 FROM temperature_excursions WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Excursion not found' });
      return;
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/:id', authenticate, async (req, res) => {
  try {
    const { corrective_action } = req.body;
    const result = await query(
      `UPDATE temperature_excursions
       SET corrective_action = $1,
           resolved = true,
           ended_at = COALESCE(ended_at, NOW()),
           duration_minutes = COALESCE(
             duration_minutes,
             ROUND(EXTRACT(EPOCH FROM (NOW() - started_at)) / 60)::int
           )
       WHERE id = $2 RETURNING *`,
      [corrective_action, req.params.id]
    );
    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Excursion not found' });
      return;
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
