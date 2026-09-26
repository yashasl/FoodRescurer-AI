import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Leaf, Bell, LogOut, Menu, X, MessageCircle } from 'lucide-react';
import { useState, useEffect, useRef, useCallback } from 'react';
import api from '../api';

// ── helpers ────────────────────────────────────────────────────────────────
const roleRoutes = {
  DONOR: '/donor', RECEIVER: '/receiver', CUSTOMER: '/customer',
  DELIVERY_PARTNER: '/delivery', ADMIN: '/admin',
};
const rolePill = {
  DONOR: 'bg-green-100 text-green-800',
  RECEIVER: 'bg-blue-100 text-blue-800',
  CUSTOMER: 'bg-purple-100 text-purple-800',
  DELIVERY_PARTNER: 'bg-orange-100 text-orange-800',
  ADMIN: 'bg-red-100 text-red-800',
};
const typeIcon = {
  MATCH: '🤝', DELIVERY: '🚚', URGENT: '⚠️', SYSTEM: '📢', AI: '🤖', ORDER: '🛍️',
};

// ── ChatToast — visible popup when a message arrives while chat is closed ──
function ChatToast({ toast, onDismiss, onOpen }) {
  if (!toast) return null;
  return (
    <div className="fixed bottom-6 right-6 z-[100] bg-gray-900 text-white rounded-2xl shadow-2xl px-4 py-3 flex items-start gap-3 max-w-[280px] animate-fade-in">
      <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center text-sm font-bold shrink-0">
        {(toast.from?.[0] || '?').toUpperCase()}
      </div>
      <div className="flex-1 min-w-0 cursor-pointer" onClick={onOpen}>
        <p className="text-xs font-semibold text-green-300 truncate">{toast.from}</p>
        <p className="text-xs text-gray-200 truncate">{toast.text}</p>
        <p className="text-xs text-gray-500 mt-0.5">{toast.roleLabel} · tap to open</p>
      </div>
      <button onClick={onDismiss} className="text-gray-400 hover:text-white mt-0.5 shrink-0">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default function Navbar() {
  const { user, logout, socket } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  // ── System notifications ──────────────────────────────────────────────────
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  // ── Chat ──────────────────────────────────────────────────────────────────
  const [chatUnread, setChatUnread] = useState(0);
  const [chatToast, setChatToast] = useState(null); // { from, fromRole, text, roomId }
  const toastTimer = useRef(null);

  // ── Poll system notifications ─────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    const fetch = () => {
      api.get('/notifications').then(r => {
        const notifs = r.data.notifications || [];
        setNotifications(notifs.slice(0, 6));
        setUnread(notifs.filter(n => !n.read).length);
      }).catch(() => {});
    };
    fetch();
    const id = setInterval(fetch, 30000);
    return () => clearInterval(id);
  }, [user]);

  // ── Poll chat unread count ────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    const fetch = () => {
      api.get('/chat/unread/count').then(r => setChatUnread(r.data.count || 0)).catch(() => {});
    };
    fetch();
    const id = setInterval(fetch, 30000);
    return () => clearInterval(id);
  }, [user]);

  // ── Socket: single listener for chat:notification ─────────────────────────
  // Uses the shared socket from AuthContext — no new socket created here.
  // The cleanup function removes the exact handler added, preventing duplicates.
  const showToast = useCallback((data) => {
    const roleLabel = {
      DONOR: 'Restaurant', RECEIVER: 'NGO', CUSTOMER: 'Customer',
      DELIVERY_PARTNER: 'Delivery', ADMIN: 'Admin',
    }[data.fromRole] || data.fromRole || '';
    setChatUnread(n => n + 1);
    setChatToast({ from: data.from, fromRole: data.fromRole, roleLabel, text: data.text, roomId: data.roomId });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setChatToast(null), 5000);
  }, []);

  useEffect(() => {
    if (!socket || !user) return;
    // Attach once; cleanup removes exactly this handler
    socket.on('chat:notification', showToast);
    return () => {
      socket.off('chat:notification', showToast);
    };
  }, [socket, user, showToast]); // showToast is stable (useCallback)

  const handleLogout = () => { logout(); navigate('/login'); };
  if (!user) return null;

  const homeRoute = roleRoutes[user.role] || '/';

  const markAllRead = async () => {
    await api.patch('/notifications/read-all').catch(() => {});
    setUnread(0);
    setNotifications(n => n.map(x => ({ ...x, read: true })));
  };

  const dismissToast = () => {
    clearTimeout(toastTimer.current);
    setChatToast(null);
  };

  const openChatFromToast = () => {
    dismissToast();
    setChatUnread(0);
    navigate('/messages');
  };

  return (
    <>
      {/* ── Toast — rendered outside nav so it doesn't get clipped ── */}
      <ChatToast
        toast={chatToast}
        onDismiss={dismissToast}
        onOpen={openChatFromToast}
      />

      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">

            {/* ── Logo ── */}
            <Link to={homeRoute} className="flex items-center gap-2">
              <div className="bg-green-600 p-1.5 rounded-lg">
                <Leaf className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-gray-900 text-lg">
                FoodRescue <span className="text-green-600">AI</span>
              </span>
            </Link>

            {/* ── Desktop nav ── */}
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

              <Link to="/chat" className="text-sm text-gray-600 hover:text-green-600 transition">AI Chat</Link>

              {/* ── System notifications bell ── */}
              <div className="relative">
                <button
                  onClick={() => { setShowNotifPanel(v => !v); if (!showNotifPanel) markAllRead(); }}
                  className="relative p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-0.5 leading-none">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </button>

                {showNotifPanel && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-50">
                      <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                      <button onClick={() => setShowNotifPanel(false)} className="text-gray-400 hover:text-gray-600">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-sm text-gray-400 text-center py-8">No notifications yet</p>
                    ) : (
                      <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
                        {notifications.map(n => (
                          <div key={n._id} className={`px-4 py-3 ${!n.read ? 'bg-blue-50' : ''}`}>
                            <div className="flex items-start gap-2">
                              <span className="text-base shrink-0 mt-0.5">{typeIcon[n.type] || '📢'}</span>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-900 leading-tight">{n.title}</p>
                                <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                                <p className="text-xs text-gray-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* ── Chat messages icon ── */}
              <Link
                to="/messages"
                onClick={() => setChatUnread(0)}
                className="relative p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
                aria-label="Messages"
              >
                <MessageCircle className="w-5 h-5" />
                {chatUnread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 bg-green-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-0.5 leading-none">
                    {chatUnread > 9 ? '9+' : chatUnread}
                  </span>
                )}
              </Link>

              {/* ── Role pill + name + logout ── */}
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full whitespace-nowrap ${rolePill[user.role] || 'bg-gray-100 text-gray-700'}`}>
                {user.role.replace('_', ' ')}
              </span>
              <span className="text-sm text-gray-700 max-w-[100px] truncate">{user.name}</span>
              <button onClick={handleLogout}
                className="flex items-center gap-1 text-sm text-gray-500 hover:text-red-600 transition">
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>

            {/* ── Mobile hamburger ── */}
            <button
              className="md:hidden p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg"
              onClick={() => setOpen(v => !v)}
              aria-label="Menu"
            >
              {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* ── Mobile menu ── */}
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
            <Link to="/messages" className="block text-sm text-gray-700 py-2 border-b border-gray-50" onClick={() => { setOpen(false); setChatUnread(0); }}>
              Messages {chatUnread > 0 && <span className="ml-1 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded-full">{chatUnread}</span>}
            </Link>
            <div className="pt-2">
              <p className="text-xs text-gray-400">{user.name} · {user.role.replace('_', ' ')}</p>
              <button onClick={handleLogout} className="mt-1 text-sm text-red-600 font-medium">Logout</button>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}
