import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, assignedStaffId } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'name, email, password, role are required' });
    }

    if (!['client', 'staff'].includes(role)) {
      return res.status(400).json({ message: 'role must be client or staff' });
    }

    if (role === 'client' && !assignedStaffId) {
      return res.status(400).json({ message: 'client must select exactly one staff member' });
    }

    const [existingRows] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingRows.length > 0) {
      return res.status(409).json({ message: 'Email already in use' });
    }

    if (role === 'client') {
      const [staffRows] = await pool.query('SELECT id, role FROM users WHERE id = ?', [assignedStaffId]);
      if (staffRows.length === 0 || staffRows[0].role !== 'staff') {
        return res.status(400).json({ message: 'Selected staff user is invalid' });
      }
    }

    const hashed = await bcrypt.hash(password, 10);
    const [insertResult] = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashed, role]
    );

    const newUserId = insertResult.insertId;

    if (role === 'client') {
      await pool.query(
        'INSERT INTO staff_clients (client_id, staff_id) VALUES (?, ?)',
        [newUserId, assignedStaffId]
      );
    }

    return res.status(201).json({ message: 'Registration successful' });
  } catch (error) {
    return res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'email and password are required' });
    }

    const [rows] = await pool.query('SELECT id, name, email, password, role FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = rows[0];
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    let assignment = null;
    if (user.role === 'client') {
      const [assignmentRows] = await pool.query('SELECT staff_id FROM staff_clients WHERE client_id = ?', [user.id]);
      assignment = assignmentRows[0] || null;
    }

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        assignedStaffId: assignment?.staff_id || null
      }
    });
  } catch (error) {
    return res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

export default router;
