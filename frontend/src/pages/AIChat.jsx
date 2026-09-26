import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { Bot, Send, Loader2, User, Sparkles, AlertCircle } from 'lucide-react';

const roleSuggestions = {
  DONOR: [
    "How should I handle 80 surplus meals today?",
    "What does CRITICAL urgency mean?",
    "How do I price my surplus food for the marketplace?",
    "What are best practices for food storage before donation?",
  ],
  RECEIVER: [
    "Find vegetarian food for 50 people tonight",
    "How does the AI matching score work?",
    "What should I check when receiving donated food?",
    "How do I cancel an accepted match?",
  ],
  CUSTOMER: [
    "What is the safest surplus food to buy?",
    "How fresh is the food on the marketplace?",
    "Can I order food for pickup?",
    "What does the risk level mean?",
  ],
  DELIVERY_PARTNER: [
    "Which job should I take first?",
    "What do I do if the recipient isn't available?",
    "How is ETA calculated?",
    "How does urgency affect delivery priority?",
  ],
  ADMIN: [
    "Where are the biggest supply-demand gaps right now?",
    "Which areas have highest food waste?",
    "How can we improve matching rates?",
    "What does the historical pattern analysis show?",
  ],
};

export default function AIChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hi ${user?.name?.split(' ')[0] || 'there'}! I'm your FoodRescue AI assistant. I'm here to help with anything related to the platform. What can I help you with?`,
      aiUsed: true,
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg) return;
    setInput('');
    setMessages(m => [...m, { role: 'user', content: msg }]);
    setLoading(true);
    try {
      const res = await api.post('/ai/chat', { message: msg });
      setMessages(m => [...m, {
        role: 'assistant',
        content: res.data.answer,
        aiUsed: res.data.aiUsed,
        fallback: res.data.fallback,
      }]);
    } catch {
      setMessages(m => [...m, {
        role: 'assistant',
        content: 'Sorry, I had trouble responding. Please try again.',
        fallback: true,
        aiUsed: false,
      }]);
    } finally { setLoading(false); }
  };

  const suggestions = roleSuggestions[user?.role] || roleSuggestions.DONOR;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 h-[calc(100vh-4rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100">
        <div className="bg-purple-100 p-2.5 rounded-xl">
          <Bot className="w-6 h-6 text-purple-600" />
        </div>
        <div>
          <h1 className="font-bold text-gray-900">AI Assistant</h1>
          <p className="text-xs text-gray-400">Role-aware · {user?.role?.replace('_', ' ')}</p>
        </div>
        <div className="ml-auto">
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1 ${messages[messages.length-1]?.fallback === false ? 'bg-purple-100 text-purple-700' : 'bg-yellow-100 text-yellow-700'}`}>
            <Sparkles className="w-3 h-3" />
            {messages[messages.length-1]?.aiUsed ? 'Llama AI' : 'Rule-based'}
          </span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : ''}`}>
            {m.role === 'assistant' && (
              <div className="shrink-0 w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                <Bot className="w-4 h-4 text-purple-600" />
              </div>
            )}
            <div className={`max-w-[80%] ${m.role === 'user' ? 'order-first' : ''}`}>
              <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                m.role === 'user'
                  ? 'bg-purple-600 text-white rounded-br-sm'
                  : 'bg-white border border-gray-100 text-gray-800 shadow-sm rounded-bl-sm'
              }`}>
                {m.content}
              </div>
              {m.role === 'assistant' && m.fallback && (
                <p className="text-xs text-yellow-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> AI service unavailable — rule-based response
                </p>
              )}
            </div>
            {m.role === 'user' && (
              <div className="shrink-0 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-gray-500" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-purple-600" />
            </div>
            <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-bl-sm px-4 py-3">
              <div className="flex gap-1 items-center">
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      {messages.length <= 2 && (
        <div className="mb-3">
          <p className="text-xs text-gray-400 mb-2">Try asking:</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.slice(0, 3).map((s, i) => (
              <button key={i} onClick={() => sendMessage(s)} className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1.5 rounded-full transition">
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="flex gap-3 items-end">
        <textarea
          className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-400 max-h-32"
          rows={1}
          placeholder="Ask me anything about the platform…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
        />
        <button
          onClick={() => sendMessage()}
          disabled={loading || !input.trim()}
          className="bg-purple-600 hover:bg-purple-700 text-white p-3 rounded-xl transition disabled:opacity-50 shrink-0"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
}
