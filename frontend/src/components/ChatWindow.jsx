import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { Send, X, MessageCircle, Loader2, Bot } from 'lucide-react';

let socketInstance = null;

function getSocket() {
  if (!socketInstance) {
    socketInstance = io(import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000', {
      autoConnect: true,
      transports: ['websocket', 'polling'],
    });
  }
  return socketInstance;
}

const roleBadgeColors = {
  DONOR: 'bg-green-100 text-green-800',
  RECEIVER: 'bg-blue-100 text-blue-800',
  CUSTOMER: 'bg-purple-100 text-purple-800',
  DELIVERY_PARTNER: 'bg-orange-100 text-orange-800',
  ADMIN: 'bg-red-100 text-red-800',
};

/**
 * ChatWindow — in-app real-time chat between users
 *
 * Props:
 *   recipientId: string  (MongoDB user _id)
 *   recipientName: string
 *   recipientRole: string
 *   onClose: function
 */
export default function ChatWindow({ recipientId, recipientName, recipientRole, onClose }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const roomId = [String(user._id), String(recipientId)].sort().join('_');

  // Fetch history
  useEffect(() => {
    api.get(`/chat/${roomId}`)
      .then(r => setMessages(r.data.messages || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [roomId]);

  // Socket.IO setup
  useEffect(() => {
    const socket = getSocket();
    socket.emit('join', String(user._id));
    socket.emit('chat:join', roomId);

    const handleMsg = (msg) => {
      setMessages(prev => {
        // Avoid duplicate if we already added it optimistically
        if (prev.find(m => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    };

    socket.on('chat:message', handleMsg);

    return () => {
      socket.off('chat:message', handleMsg);
      socket.emit('chat:leave', roomId);
    };
  }, [roomId, user._id]);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text) return;
    setInput('');

    // Optimistic UI
    const optimistic = {
      id: `opt_${Date.now()}`,
      senderId: String(user._id),
      senderName: user.name,
      senderRole: user.role,
      text,
      read: false,
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, optimistic]);

    setSending(true);
    try {
      await api.post(`/chat/${roomId}`, { text, recipientId });
    } catch {
      // Keep optimistic message but could show error
    } finally {
      setSending(false);
    }
  };

  const isMe = (msg) => msg.senderId === String(user._id);

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80 bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden"
         style={{ maxHeight: '480px' }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-green-600 text-white">
        <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
          <MessageCircle className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold truncate">{recipientName}</p>
          <span className={`text-xs px-1.5 py-0.5 rounded-full ${roleBadgeColors[recipientRole] || 'bg-gray-100 text-gray-700'}`}>
            {recipientRole?.replace('_', ' ')}
          </span>
        </div>
        <button onClick={onClose} className="text-white/80 hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 bg-gray-50" style={{ minHeight: '260px', maxHeight: '300px' }}>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">
            <MessageCircle className="w-8 h-8 mx-auto mb-2 text-gray-200" />
            Start the conversation
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`flex ${isMe(m) ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] ${isMe(m) ? '' : 'flex gap-2'}`}>
                {!isMe(m) && (
                  <div className="shrink-0 w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-500">
                    {m.senderName?.[0]?.toUpperCase() || '?'}
                  </div>
                )}
                <div>
                  {!isMe(m) && (
                    <p className="text-xs text-gray-400 mb-0.5 ml-0.5">{m.senderName}</p>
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
      <div className="flex gap-2 items-end p-3 border-t border-gray-100 bg-white">
        <input
          className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
          placeholder="Type a message…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') sendMessage(); }}
        />
        <button
          onClick={sendMessage}
          disabled={sending || !input.trim()}
          className="bg-green-600 hover:bg-green-700 text-white p-2 rounded-xl transition disabled:opacity-50"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
