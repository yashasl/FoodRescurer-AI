import { useState, useEffect, useRef, useCallback } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { Send, X, MessageCircle, Loader2, ChevronLeft, Users } from 'lucide-react';

const roleBadge = {
  DONOR:            'bg-green-100 text-green-800',
  RECEIVER:         'bg-blue-100 text-blue-800',
  CUSTOMER:         'bg-purple-100 text-purple-800',
  DELIVERY_PARTNER: 'bg-orange-100 text-orange-800',
  ADMIN:            'bg-red-100 text-red-800',
};

const roleLabel = {
  DONOR: 'Restaurant', RECEIVER: 'NGO', CUSTOMER: 'Customer',
  DELIVERY_PARTNER: 'Delivery', ADMIN: 'Admin',
};

function getInitial(name) {
  if (!name || !name.trim()) return '?';
  return name.trim()[0].toUpperCase();
}

function displayName(c) {
  return c?.name || c?.organization || 'Unknown';
}

function getRoomId(a, b) {
  return [String(a), String(b)].sort().join('_');
}

export default function ChatWindow({ recipientId, recipientName, recipientRole, onClose, inline = false }) {
  const { user, socket } = useAuth();
  const myId = String(user._id || user.id);

  const [contacts, setContacts]               = useState([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [activeContact, setActiveContact]     = useState(
    recipientId ? { _id: recipientId, name: recipientName, role: recipientRole } : null
  );
  const [messages, setMessages]     = useState([]);
  const [msgLoading, setMsgLoading] = useState(false);
  const [input, setInput]           = useState('');
  const [sending, setSending]       = useState(false);
  const [toast, setToast]           = useState(null);
  const bottomRef  = useRef(null);
  const inputRef   = useRef(null);
  const toastTimer = useRef(null);

  const roomId = activeContact ? getRoomId(myId, String(activeContact._id)) : null;

  const wrapCls = inline
    ? 'w-full bg-white rounded-2xl shadow-sm border border-gray-200 flex flex-col overflow-hidden'
    : 'fixed bottom-4 right-4 z-50 w-80 bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden';
  const wrapStyle = inline ? {} : { maxHeight: '480px' };
  const contactsH = inline ? { minHeight: '400px', maxHeight: '60vh' } : { minHeight: '200px', maxHeight: '400px' };
  const messagesH = inline ? { minHeight: '400px', maxHeight: '55vh' } : { minHeight: '260px', maxHeight: '300px' };

  // ── Load contacts ─────────────────────────────────────────────────────────
  const loadContacts = useCallback(() => {
    if (recipientId) return;
    setContactsLoading(true);
    api.get('/chat/contacts')
      .then(r => setContacts(r.data.contacts || []))
      .catch(() => {})
      .finally(() => setContactsLoading(false));
  }, [recipientId]);

  useEffect(() => { loadContacts(); }, [loadContacts]);

  // ── Load messages when room changes ───────────────────────────────────────
  useEffect(() => {
    if (!roomId) return;
    setMsgLoading(true);
    setMessages([]);
    api.get(`/chat/${roomId}`)
      .then(r => setMessages(r.data.messages || []))
      .catch(() => {})
      .finally(() => { setMsgLoading(false); setTimeout(() => inputRef.current?.focus(), 50); });
  }, [roomId]);

  // ── Socket listeners ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;
    if (!socket.connected) socket.connect();
    socket.emit('join', myId);
    if (roomId) socket.emit('chat:join', roomId);

    const handleMsg = (msg) => {
      if (msg.roomId === roomId) {
        setMessages(prev => {
          // Already have this exact id — skip
          if (prev.find(m => String(m.id) === String(msg.id))) return prev;
          // Socket echo of our own send — replace the optimistic placeholder
          if (String(msg.senderId) === myId) {
            const optIdx = prev.findIndex(m => m.id.startsWith('opt_') && m.text === msg.text);
            if (optIdx !== -1) {
              const next = [...prev];
              next[optIdx] = { ...msg, id: String(msg.id) };
              return next;
            }
          }
          return [...prev, msg];
        });
      }
      // Update contact's last message preview + unread badge
      if (String(msg.senderId) !== myId) {
        setContacts(prev => {
          const exists = prev.some(c => getRoomId(myId, String(c._id)) === msg.roomId);
          if (!exists) {
            // Unknown sender — reload contacts so they appear in the list
            loadContacts();
            return prev;
          }
          return prev.map(c =>
            getRoomId(myId, String(c._id)) === msg.roomId
              ? {
                  ...c,
                  lastMessage: msg.text,
                  lastAt: msg.createdAt,
                  unread: msg.roomId === roomId ? 0 : (c.unread || 0) + 1,
                }
              : c
          );
        });
      }
    };

    const handleNotif = (data) => {
      // Show in-window toast only when this room is not the active one
      if (data.roomId !== roomId) {
        setToast({ from: data.from, text: data.text, roomId: data.roomId });
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), 4000);
        // Also bump unread on the matching contact row
        setContacts(prev => {
          const exists = prev.some(c => getRoomId(myId, String(c._id)) === data.roomId);
          if (!exists) { loadContacts(); return prev; }
          return prev.map(c =>
            getRoomId(myId, String(c._id)) === data.roomId
              ? { ...c, lastMessage: data.text, unread: (c.unread || 0) + 1 }
              : c
          );
        });
      }
    };

    socket.on('chat:message', handleMsg);
    socket.on('chat:notification', handleNotif);
    return () => {
      socket.off('chat:message', handleMsg);
      socket.off('chat:notification', handleNotif);
      if (roomId) socket.emit('chat:leave', roomId);
    };
  }, [socket, roomId, myId, loadContacts]);

  // ── Scroll to bottom ──────────────────────────────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Send ──────────────────────────────────────────────────────────────────
  const sendMessage = async () => {
    const text = input.trim();
    if (!text || !activeContact) return;
    setInput('');
    const optimistic = {
      id: `opt_${Date.now()}`, roomId, senderId: myId,
      senderName: user.name, senderRole: user.role,
      text, read: false, createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, optimistic]);
    setSending(true);
    try {
      await api.post(`/chat/${roomId}`, { text, recipientId: String(activeContact._id) });
      // Socket chat:message handler replaces the optimistic entry with the real one
    } catch { /* keep optimistic */ }
    finally { setSending(false); }
  };

  const isMe = (msg) => String(msg.senderId) === myId;

  const selectContact = (c) => {
    setActiveContact(c);
    setContacts(prev => prev.map(x => String(x._id) === String(c._id) ? { ...x, unread: 0 } : x));
  };

  // ── In-window toast (only shown when ChatWindow is open) ──────────────────
  const ToastBanner = toast && (
    <div className="fixed bottom-[500px] right-4 z-[60] bg-gray-900 text-white text-sm px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-3 max-w-xs">
      <MessageCircle className="w-4 h-4 text-green-400 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-xs text-green-300">{toast.from}</p>
        <p className="truncate text-xs text-gray-200">{toast.text}</p>
      </div>
      <button onClick={() => setToast(null)} className="text-gray-400 hover:text-white shrink-0">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  // ── Contacts list view ────────────────────────────────────────────────────
  if (!activeContact) {
    return (
      <>
        {ToastBanner}
        <div className={wrapCls} style={wrapStyle}>
          <div className="flex items-center gap-3 px-4 py-3 bg-green-600 text-white">
            <Users className="w-5 h-5" />
            <span className="flex-1 text-sm font-semibold">Messages</span>
            {onClose && (
              <button onClick={onClose} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto" style={contactsH}>
            {contactsLoading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="w-5 h-5 animate-spin text-gray-300" />
              </div>
            ) : contacts.length === 0 ? (
              <div className="text-center py-10 px-4 text-gray-400 text-sm">
                <MessageCircle className="w-8 h-8 mx-auto mb-2 text-gray-200" />
                <p className="font-medium">No contacts yet</p>
                <p className="text-xs mt-1 text-gray-300">
                  Contacts appear once you have active matches, deliveries, or orders.
                </p>
              </div>
            ) : (
              contacts.map(c => (
                <button
                  key={String(c._id)}
                  onClick={() => selectContact(c)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 border-b border-gray-100 text-left transition"
                >
                  <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center text-sm font-bold text-green-700 shrink-0">
                    {getInitial(displayName(c))}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-sm font-semibold text-gray-900 truncate">{displayName(c)}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded-full shrink-0 font-medium ${roleBadge[c.role] || 'bg-gray-100 text-gray-600'}`}>
                        {roleLabel[c.role] || c.role}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 truncate">
                      {c.lastMessage || 'No messages yet'}
                    </p>
                  </div>
                  {c.unread > 0 && (
                    <span className="shrink-0 min-w-[20px] h-5 bg-green-500 text-white text-xs rounded-full flex items-center justify-center font-bold px-1">
                      {c.unread > 9 ? '9+' : c.unread}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      </>
    );
  }

  // ── Chat view ─────────────────────────────────────────────────────────────
  return (
    <>
      {ToastBanner}
      <div className={wrapCls} style={wrapStyle}>
        {/* Header */}
        <div className="flex items-center gap-2 px-3 py-3 bg-green-600 text-white">
          {!recipientId && (
            <button onClick={() => setActiveContact(null)} className="text-white/80 hover:text-white p-0.5 shrink-0">
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <div className="w-8 h-8 bg-white/25 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0">
            {getInitial(displayName(activeContact))}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white truncate leading-tight">{displayName(activeContact)}</p>
            <p className="text-xs text-green-100 leading-tight">{roleLabel[activeContact.role] || activeContact.role || ''}</p>
          </div>
          {onClose && (
            <button onClick={onClose} className="text-white/80 hover:text-white ml-1 shrink-0">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 bg-gray-50" style={messagesH}>
          {msgLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-gray-300" />
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">
              <MessageCircle className="w-8 h-8 mx-auto mb-2 text-gray-200" />
              <p>Start the conversation</p>
            </div>
          ) : (
            messages.map((m) => (
              <div key={String(m.id)} className={`flex ${isMe(m) ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] ${isMe(m) ? '' : 'flex gap-2'}`}>
                  {!isMe(m) && (
                    <div className="shrink-0 w-6 h-6 rounded-full bg-green-100 flex items-center justify-center text-xs font-bold text-green-700">
                      {getInitial(m.senderName)}
                    </div>
                  )}
                  <div>
                    {!isMe(m) && (
                      <p className="text-xs text-gray-500 mb-0.5 ml-0.5 font-medium">
                        {m.senderName || displayName(activeContact)}
                      </p>
                    )}
                    <div className={`px-3 py-2 rounded-2xl text-sm leading-snug ${
                      isMe(m)
                        ? 'bg-green-600 text-white rounded-br-sm'
                        : 'bg-white border border-gray-100 text-gray-800 rounded-bl-sm shadow-sm'
                    }`}>
                      {m.text}
                    </div>
                    <p className={`text-xs text-gray-400 mt-0.5 ${isMe(m) ? 'text-right' : ''}`}>
                      {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="flex gap-2 items-center p-3 border-t border-gray-100 bg-white">
          <input
            ref={inputRef}
            className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
            placeholder="Type a message…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
          />
          <button
            onClick={sendMessage}
            disabled={sending || !input.trim()}
            className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-xl transition disabled:opacity-50 shrink-0"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </>
  );
}
