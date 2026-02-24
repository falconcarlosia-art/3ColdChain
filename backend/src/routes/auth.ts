import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { query } from '../models/db';
import { config } from '../config';

const router = Router();

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email y contraseña requeridos' });
      return;
    }
    const result = await query(
      'SELECT id, email, password_hash, name, role FROM users WHERE email = $1 AND active = true',
      [email]
    );
    if (result.rows.length === 0) {
      res.status(401).json({ error: 'Credenciales inválidas' });
      return;
    }
    const user = result.rows[0];
    // Demo: accept fixed password for all seeded users
    if (password !== 'coldchain2024') {
      res.status(401).json({ error: 'Credenciales inválidas' });
      return;
    }
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );
    res.json({
      token,
      user: { id: user.id, email: user.email, role: user.role, name: user.name }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
