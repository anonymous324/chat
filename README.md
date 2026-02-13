# Full-Stack Realtime 1:1 Chat (React + Express + Socket.IO + MySQL)

This project implements a JWT-authenticated one-to-one chat platform with **client** and **staff** roles, persistent chat history, and realtime Socket.IO messaging.

## Features
- Register/Login with bcrypt + JWT
- Roles: `client`, `staff`
- Enforced 1 client ↔ 1 staff mapping
- MySQL persistence for users, assignments, and messages
- Protected APIs with role-aware behavior
- Socket.IO realtime private messaging with JWT handshake auth
- Online/offline user indicators
- Typing indicator event

## Project Structure
- `backend/` Express API + Socket.IO server + MySQL queries
- `frontend/` React + Vite chat interface

## Environment Variables
### Backend (`backend/.env`)
Copy from `backend/.env.example`:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
JWT_SECRET=super-secret-key
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=chat_app
```

### Frontend (`frontend/.env`)
Copy from `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000
```

## Database Setup (MySQL)
1. Create database:
   ```sql
   CREATE DATABASE chat_app;
   ```
2. Apply schema:
   ```bash
   mysql -u root -p chat_app < backend/sql/schema.sql
   ```

## Install & Run
### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## API Endpoints
- `POST /auth/register`
- `POST /auth/login`
- `GET /staff/list` (JWT required)
- `GET /chat/history/:userId` (JWT required)

Additional helper endpoint for registration UI:
- `GET /staff/options` (public list of staff users)

## Socket Events
- `join`
- `private_message`
- `typing`
- `disconnect`
- `user_status` (online/offline notifications)

## Security Rules Enforced
- Socket auth uses JWT
- Messages are inserted into DB **before** being emitted
- Clients can only message assigned staff and vice versa
- No group chat, no broadcast chat channel

