import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Leaf, Bell, LogOut, Menu, X, MessageCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import api from '../api';

const roleRoutes = {
  DONOR: '/donor',
  RECEIVER: '/receiver',
  CUSTOMER: '/customer',
  DELIVERY_PARTNER: '/delivery',
  ADMIN: '/admin',
};

const roleColors = {
  DONOR: 'bg-green-100 text-green-800',
  RECEIVER: 'bg-blue-100 text-blue-800',
  CUSTOMER: 'bg-purple-100 text-purple-800',
  DELIVERY_PARTNER: 'bg-orange-100 text-orange-800',
  ADMIN: 'bg-red-100 text-red-800',
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [chatNotif, setChatNotif] = useState(0);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [notifications, setNotifications] = useState([]);

  // Poll notifications every 30s
  useEffect(() => {
    if (!user) return;
    const fetchNotifs = () => {
      api.get('/notifications').then(r => {
        const notifs = r.data.notifications || [];
        setNotifications(notifs.slice(0, 6));
        setUnread(notifs.filter(n => !n.read).length);
      }).catch(() => {});
    };
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 30000);
    return () => clearInterval(interval);
  }, [user]);

  // Listen for real-time chat notifications
  useEffect(() => {
    if (!user) return;
    const socket = io(import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000', {
      autoConnect: false, transports: ['websocket', 'polling'],
    });
    socket.connect();
    socket.emit('join', String(user.id || user._id));
    socket.on('chat:notification', () => {
      setChatNotif(n => n + 1);
    });
    return () => { socket.off('chat:notification'); socket.disconnect(); };
  }, [user]);

  const handleLogout = () => { logout(); navigate('/login'); };
  if (!user) return null;

  const homeRoute = roleRoutes[user.role] || '/';

  const markAllRead = async () => {
    await api.patch('/notifications/read-all').catch(() => {});
    setUnread(0);
    setNotifications(n => n.map(x => ({ ...x, read: true })));
  };

  const typeIcon = {
    MATCH: '🤝', DELIVERY: '🚚', URGENT: '⚠️', SYSTEM: '📢', AI: '🤖', ORDER: '🛍️',
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo */}
          <Link to={homeRoute} className="flex items-center gap-2">
            <div className="bg-green-600 p-1.5 rounded-lg">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-gray-900 text-lg">
              FoodRescue <span className="text-green-600">AI</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-4">
            {user.role === 'DONOR' && (
              <>
                <Link to="/donor" className="text-sm text-gray-600 hover:text-green-600 transition">Dashboard</Link>
                <Link to="/donor/post" className="text-sm text-gray-600 hover:text-green-600 transition">Post Food</Link>
                <Link to="/donor/cooking-plan" className="text-sm text-gray-600 hover:text-green-600 transition">AI Cook Planner</Link>
              </>
            )}
            {user.role === 'RECEIVER' && (
              <>
                <Link to="/receiver" className="text-sm text-gray-600 hover:text-blue-600 transition">Dashboard</Link>
                <Link to="/receiver/request" className="text-sm text-gray-600 hover:text-blue-600 transition">Request Food</Link>
              </>
            )}
            {user.role === 'CUSTOMER' && (
              <>
                <Link to="/customer" className="text-sm text-gray-600 hover:text-purple-600 transition">Dashboard</Link>
                <Link to="/marketplace" className="text-sm text-gray-600 hover:text-purple-600 transition">Marketplace</Link>
                <Link to="/customer/orders" className="text-sm text-gray-600 hover:text-purple-600 transition">My Orders</Link>
              </>
            )}
            {user.role === 'DELIVERY_PARTNER' && (
              <Link to="/delivery" className="text-sm text-gray-600 hover:text-orange-600 transition">Dashboard</Link>
            )}
            {user.role === 'ADMIN' && (
              <>
                <Link to="/admin" className="text-sm text-gray-600 hover:text-red-600 transition">Dashboard</Link>
                <Link to="/admin/users" className="text-sm text-gray-600 hover:text-red-600 transition">Users</Link>
              </>
            )}

            <Link to="/chat" className="text-sm text-gray-600 hover:text-green-600 transition flex items-center gap-1">
              AI Chat
            </Link>

            {/* Notifications bell */}
            <div className="relative">
              <button
                onClick={() => { setShowNotifPanel(v => !v); setUnread(0); markAllRead(); }}
                className="relative p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
              >
                <Bell className="w-5 h-5" />
                {unread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center leading-none">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </button>

              {showNotifPanel && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-50">
                    <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                    <button onClick={() => setShowNotifPanel(false)} className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-6">No notifications yet</p>
                  ) : (
                    <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
                      {notifications.map(n => (
                        <div key={n._id} className={`px-4 py-3 ${!n.read ? 'bg-blue-50' : ''}`}>
                          <div className="flex items-start gap-2">
                            <span className="text-base shrink-0">{typeIcon[n.type] || '📢'}</span>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900">{n.title}</p>
                              <p className="text-xs text-gray-500 truncate">{n.message}</p>
                              <p className="text-xs text-gray-400 mt-0.5">{new Date(n.createdAt).toLocaleString()}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Chat notif badge */}
            <Link to="/chat" className="relative p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition" onClick={() => setChatNotif(0)}>
              <MessageCircle className="w-5 h-5" />
              {chatNotif > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-green-500 text-white text-xs rounded-full flex items-center justify-center leading-none">
                  {chatNotif > 9 ? '9+' : chatNotif}
                </span>
              )}
            </Link>

            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${roleColors[user.role]}`}>
              {user.role.replace('_', ' ')}
            </span>
            <span className="text-sm text-gray-700 max-w-[100px] truncate">{user.name}</span>
            <button onClick={handleLogout} className="flex items-center gap-1 text-sm text-gray-500 hover:text-red-600 transition">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>

          {/* Mobile hamburger */}
          <button className="md:hidden p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg" onClick={() => setOpen(!open)}>
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-gray-200 bg-white px-4 py-3 space-y-1">
          <Link to={homeRoute} className="block text-sm text-gray-700 py-2 border-b border-gray-50" onClick={() => setOpen(false)}>Dashboard</Link>
          {user.role === 'DONOR' && (
            <>
              <Link to="/donor/post" className="block text-sm text-gray-700 py-2 border-b border-gray-50" onClick={() => setOpen(false)}>Post Food</Link>
              <Link to="/donor/cooking-plan" className="block text-sm text-gray-700 py-2 border-b border-gray-50" onClick={() => setOpen(false)}>AI Cook Planner</Link>
            </>
          )}
          {user.role === 'RECEIVER' && (
            <Link to="/receiver/request" className="block text-sm text-gray-700 py-2 border-b border-gray-50" onClick={() => setOpen(false)}>Request Food</Link>
          )}
          {user.role === 'CUSTOMER' && (
            <>
              <Link to="/marketplace" className="block text-sm text-gray-700 py-2 border-b border-gray-50" onClick={() => setOpen(false)}>Marketplace</Link>
              <Link to="/customer/orders" className="block text-sm text-gray-700 py-2 border-b border-gray-50" onClick={() => setOpen(false)}>My Orders</Link>
            </>
          )}
          {user.role === 'ADMIN' && (
            <Link to="/admin/users" className="block text-sm text-gray-700 py-2 border-b border-gray-50" onClick={() => setOpen(false)}>Users</Link>
          )}
          <Link to="/chat" className="block text-sm text-gray-700 py-2 border-b border-gray-50" onClick={() => setOpen(false)}>AI Chat</Link>
          <div className="pt-2">
            <p className="text-xs text-gray-400">{user.name} · {user.role.replace('_', ' ')}</p>
            <button onClick={handleLogout} className="mt-1 text-sm text-red-600 font-medium">Logout</button>
          </div>
        </div>
      )}
    </nav>
  );
}
