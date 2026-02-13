import { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

const ChatLayout = () => {
  const { user, token, logout } = useAuth();
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusMap, setStatusMap] = useState({});
  const [typing, setTyping] = useState(false);
  const socketRef = useRef(null);
  const selectedUserIdRef = useRef(null);

  useEffect(() => {
    selectedUserIdRef.current = selectedUserId;
  }, [selectedUserId]);

  useEffect(() => {
    const loadUsers = async () => {
      const response = await api.get('/staff/list');
      setUsers(response.data.users);
      if (response.data.users.length > 0) {
        setSelectedUserId(response.data.users[0].id);
      }
      setLoading(false);
    };

    loadUsers().catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!token) return;
    const socket = io(API_URL, { auth: { token } });
    socketRef.current = socket;

    socket.on('private_message', (msg) => {
      const activeUserId = selectedUserIdRef.current;
      if (msg.senderId === activeUserId || msg.receiverId === activeUserId) {
        setMessages((prev) => [...prev, msg]);
      }
    });

    socket.on('user_status', ({ userId: changedUserId, online }) => {
      setStatusMap((prev) => ({ ...prev, [changedUserId]: online }));
    });

    socket.on('typing', ({ fromUserId, isTyping }) => {
      if (fromUserId === selectedUserIdRef.current) {
        setTyping(isTyping);
      }
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [token]);

  useEffect(() => {
    if (!selectedUserId) return;
    setTyping(false);
    const loadHistory = async () => {
      const response = await api.get(`/chat/history/${selectedUserId}`);
      setMessages(response.data);
    };

    loadHistory().catch(() => setMessages([]));
  }, [selectedUserId]);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId),
    [users, selectedUserId]
  );

  const sendMessage = (e) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedUserId || !socketRef.current) return;

    socketRef.current.emit('private_message', {
      receiverId: selectedUserId,
      message: messageText
    });
    socketRef.current.emit('typing', { receiverId: selectedUserId, isTyping: false });
    setMessageText('');
  };

  const handleTyping = (next) => {
    setMessageText(next);
    if (socketRef.current && selectedUserId) {
      socketRef.current.emit('typing', { receiverId: selectedUserId, isTyping: next.length > 0 });
    }
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h3>{user.role === 'staff' ? 'Assigned Clients' : 'Assigned Staff'}</h3>
        {users.map((u) => (
          <button key={u.id} className={`user-item ${selectedUserId === u.id ? 'active' : ''}`} onClick={() => setSelectedUserId(u.id)}>
            {u.name} <span className={statusMap[u.id] ? 'online' : 'offline'}>{statusMap[u.id] ? '●' : '○'}</span>
          </button>
        ))}
        <button className="logout" onClick={logout}>Logout</button>
      </aside>

      <main className="chat-panel">
        {loading && <div>Loading conversations...</div>}
        {!loading && users.length === 0 && <div>No assigned user yet.</div>}
        {!loading && selectedUser && (
          <>
            <header>{selectedUser.name} ({statusMap[selectedUser.id] ? 'Online' : 'Offline'})</header>
            <div className="messages">
              {messages.length === 0 && <div className="empty">No messages yet. Start the conversation.</div>}
              {messages.map((msg) => (
                <div key={`${msg.id}-${msg.createdAt}`} className={`bubble ${msg.senderId === user.id ? 'self' : ''}`}>
                  {msg.message}
                </div>
              ))}
            </div>
            {typing && <div className="typing">Typing...</div>}
            <form onSubmit={sendMessage} className="composer">
              <input value={messageText} onChange={(e) => handleTyping(e.target.value)} placeholder="Type a message" />
              <button type="submit">Send</button>
            </form>
          </>
        )}
      </main>
    </div>
  );
};

export default ChatLayout;
