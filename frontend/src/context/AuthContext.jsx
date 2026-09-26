import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import api from '../api';

const AuthContext = createContext(null);

let _socket = null;

function getSocket() {
  if (!_socket) {
    _socket = io(import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000', {
      autoConnect: false,
      transports: ['websocket', 'polling'],
    });
  }
  return _socket;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  // Connect socket and join personal room when user is set
  useEffect(() => {
    if (user) {
      const socket = getSocket();
      if (!socket.connected) socket.connect();
      socket.emit('join', String(user.id || user._id));
    }
  }, [user]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.get('/auth/me')
        .then(res => setUser(res.data.user))
        .catch(() => {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    // Connect socket after login
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    socket.emit('join', String(res.data.user.id));
    return res.data.user;
  };

  const register = async (data) => {
    const res = await api.post('/auth/register', data);
    localStorage.setItem('token', res.data.token);
    localStorage.setItem('user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    socket.emit('join', String(res.data.user.id));
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    if (_socket?.connected) {
      _socket.disconnect();
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
