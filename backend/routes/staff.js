import express from 'express';
import pool from '../config/db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.get('/options', async (_req, res) => {
  try {
    const [staff] = await pool.query('SELECT id, name, email FROM users WHERE role = ? ORDER BY name', ['staff']);
    return res.json(staff);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch staff options', error: error.message });
  }
});

router.get('/list', authMiddleware, async (req, res) => {
  try {
    if (req.user.role === 'staff') {
      const [clients] = await pool.query(
        `SELECT u.id, u.name, u.email
         FROM staff_clients sc
         JOIN users u ON u.id = sc.client_id
         WHERE sc.staff_id = ?
         ORDER BY u.name`,
        [req.user.id]
      );
      return res.json({ role: 'staff', users: clients });
    }

    const [staffRows] = await pool.query(
      `SELECT u.id, u.name, u.email
       FROM staff_clients sc
       JOIN users u ON u.id = sc.staff_id
       WHERE sc.client_id = ?`,
      [req.user.id]
    );

    return res.json({ role: 'client', users: staffRows });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch list', error: error.message });
  }
});

export default router;
