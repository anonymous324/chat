import express from 'express';
import pool from '../config/db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

const areUsersAssigned = async (userIdA, userIdB) => {
  const [rows] = await pool.query(
    `SELECT 1
     FROM staff_clients
     WHERE (client_id = ? AND staff_id = ?)
        OR (client_id = ? AND staff_id = ?)
     LIMIT 1`,
    [userIdA, userIdB, userIdB, userIdA]
  );
  return rows.length > 0;
};

router.get('/history/:userId', authMiddleware, async (req, res) => {
  try {
    const requesterId = Number(req.user.id);
    const otherUserId = Number(req.params.userId);

    if (!Number.isInteger(otherUserId)) {
      return res.status(400).json({ message: 'Invalid user id' });
    }

    const allowed = await areUsersAssigned(requesterId, otherUserId);
    if (!allowed) {
      return res.status(403).json({ message: 'You can only chat with your assigned user' });
    }

    const [messages] = await pool.query(
      `SELECT id, sender_id AS senderId, receiver_id AS receiverId, message, created_at AS createdAt
       FROM messages
       WHERE (sender_id = ? AND receiver_id = ?)
          OR (sender_id = ? AND receiver_id = ?)
       ORDER BY created_at ASC`,
      [requesterId, otherUserId, otherUserId, requesterId]
    );

    return res.json(messages);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch chat history', error: error.message });
  }
});

export { areUsersAssigned };
export default router;
