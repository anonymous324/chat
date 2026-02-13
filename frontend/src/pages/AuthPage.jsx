import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const AuthPage = () => {
  const { login } = useAuth();
  const [mode, setMode] = useState('login');
  const [staffList, setStaffList] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'client',
    assignedStaffId: ''
  });
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/staff/options').then((res) => setStaffList(res.data)).catch(() => setStaffList([]));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'register') {
        await api.post('/auth/register', {
          ...form,
          assignedStaffId: form.role === 'client' ? Number(form.assignedStaffId) : undefined
        });
        setMode('login');
        return;
      }

      const response = await api.post('/auth/login', { email: form.email, password: form.password });
      login(response.data.token, response.data.user);
    } catch (err) {
      setError(err.response?.data?.message || 'Request failed');
    }
  };

  return (
    <div className="auth-shell">
      <h1>Realtime Private Chat</h1>
      <form onSubmit={submit} className="auth-form">
        {mode === 'register' && (
          <>
            <input placeholder="Full name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
            <select value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}>
              <option value="client">Client</option>
              <option value="staff">Staff</option>
            </select>
            {form.role === 'client' && (
              <select value={form.assignedStaffId} onChange={(e) => setForm((p) => ({ ...p, assignedStaffId: e.target.value }))} required>
                <option value="">Select your staff member</option>
                {staffList.map((staff) => (
                  <option key={staff.id} value={staff.id}>{staff.name}</option>
                ))}
              </select>
            )}
          </>
        )}

        <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required />
        <input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} required />
        {error && <p className="error">{error}</p>}
        <button type="submit">{mode === 'login' ? 'Login' : 'Register'}</button>
      </form>
      <button className="link-button" onClick={() => setMode((m) => (m === 'login' ? 'register' : 'login'))}>
        {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Login'}
      </button>
    </div>
  );
};

export default AuthPage;
