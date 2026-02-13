import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import pool from './config/db.js';
import authRoutes from './routes/auth.js';
import staffRoutes from './routes/staff.js';
import chatRoutes, { areUsersAssigned } from './routes/chat.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    methods: ['GET', 'POST']
  }
});

const onlineUsers = new Map();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/auth', authRoutes);
app.use('/staff', staffRoutes);
app.use('/chat', chatRoutes);

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Missing auth token'));
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = payload;
    return next();
  } catch (error) {
    return next(new Error('Invalid socket token'));
  }
});

io.on('connection', (socket) => {
  const userId = String(socket.user.id);
  onlineUsers.set(userId, socket.id);

  socket.emit('join', { userId: Number(userId) });
  io.emit('user_status', { userId: Number(userId), online: true });

  socket.on('private_message', async ({ receiverId, message }) => {
    try {
      if (!receiverId || !message?.trim()) return;

      const senderId = Number(socket.user.id);
      const receiverUserId = Number(receiverId);

      const allowed = await areUsersAssigned(senderId, receiverUserId);
      if (!allowed) {
        socket.emit('error_message', { message: 'Messaging is only allowed with your assigned user' });
        return;
      }

      const [result] = await pool.query(
        'INSERT INTO messages (sender_id, receiver_id, message) VALUES (?, ?, ?)',
        [senderId, receiverUserId, message.trim()]
      );

      const payload = {
        id: result.insertId,
        senderId,
        receiverId: receiverUserId,
        message: message.trim(),
        createdAt: new Date().toISOString()
      };

      socket.emit('private_message', payload);
      const targetSocketId = onlineUsers.get(String(receiverUserId));
      if (targetSocketId) {
        io.to(targetSocketId).emit('private_message', payload);
      }
    } catch (error) {
      socket.emit('error_message', { message: 'Failed to send message' });
    }
  });

  socket.on('typing', async ({ receiverId, isTyping }) => {
    const receiverSocketId = onlineUsers.get(String(receiverId));
    if (!receiverSocketId) return;

    const allowed = await areUsersAssigned(Number(socket.user.id), Number(receiverId));
    if (!allowed) return;

    io.to(receiverSocketId).emit('typing', {
      fromUserId: Number(socket.user.id),
      isTyping: Boolean(isTyping)
    });
  });

  socket.on('disconnect', () => {
    onlineUsers.delete(userId);
    io.emit('user_status', { userId: Number(userId), online: false });
  });
});

const port = Number(process.env.PORT || 5000);
server.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
