import { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import {
  Leaf, Eye, EyeOff, Loader2, CheckCircle,
  UtensilsCrossed, Building2, ShoppingBag, Truck, Shield, UserCircle
} from 'lucide-react';

const roleRoutes = {
  DONOR: '/donor', RECEIVER: '/receiver', CUSTOMER: '/customer',
  DELIVERY_PARTNER: '/delivery', ADMIN: '/admin',
};

const roleInfo = {
  DONOR:            { label: 'Restaurant / Hotel',  icon: UtensilsCrossed, color: 'text-green-600',  bg: 'bg-green-50 border-green-200' },
  RECEIVER:         { label: 'NGO / Food Bank',      icon: Building2,       color: 'text-blue-600',   bg: 'bg-blue-50 border-blue-200' },
  CUSTOMER:         { label: 'Customer',             icon: ShoppingBag,     color: 'text-purple-600', bg: 'bg-purple-50 border-purple-200' },
  DELIVERY_PARTNER: { label: 'Delivery Partner',     icon: Truck,           color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200' },
  ADMIN:            { label: 'Administrator',        icon: Shield,          color: 'text-red-600',    bg: 'bg-red-50 border-red-200' },
};

export default function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const passwordRef = useRef(null);

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  const [emailChecking, setEmailChecking] = useState(false);
  const [emailMeta, setEmailMeta]         = useState(null);
  const [emailChecked, setEmailChecked]   = useState(false);

  const handleEmailBlur = async () => {
    const val = email.trim().toLowerCase();
    if (!val || !val.includes('@')) return;
    setEmailChecking(true);
    setEmailMeta(null);
    setEmailChecked(false);
    try {
      const res = await api.post('/auth/check-email', { email: val });
      setEmailMeta(res.data);
      setEmailChecked(true);
      if (res.data.exists) setTimeout(() => passwordRef.current?.focus(), 50);
    } catch {
      setEmailChecked(true);
      setEmailMeta({ exists: false });
    } finally {
      setEmailChecking(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const user = await login(email.trim().toLowerCase(), password);
      navigate(roleRoutes[user.role] || '/');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid email or password');
    } finally { setLoading(false); }
  };

  const ri = emailMeta?.role ? roleInfo[emailMeta.role] : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-7">
          <Link to="/" className="inline-flex flex-col items-center gap-1">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-green-600 rounded-2xl shadow-lg shadow-green-200">
              <Leaf className="w-8 h-8 text-white" />
            </div>
            <span className="text-2xl font-extrabold text-gray-900 mt-2">FoodRescue <span className="text-green-600">AI</span></span>
            <span className="text-sm text-gray-400">Smart Food Rescue Platform</span>
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-7">
          <h2 className="text-xl font-bold text-gray-900 mb-1">Welcome back</h2>
          <p className="text-sm text-gray-400 mb-6">
            Enter your email — we'll detect your account automatically.
          </p>

          {error && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center gap-2">
              <span>⚠</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  className={`w-full border rounded-xl px-4 py-3 pr-10 text-sm focus:outline-none focus:ring-2 transition ${
                    emailChecked && emailMeta?.exists
                      ? 'border-green-400 focus:ring-green-500'
                      : emailChecked && !emailMeta?.exists
                        ? 'border-orange-300 focus:ring-orange-400'
                        : 'border-gray-300 focus:ring-green-500'
                  }`}
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setEmailChecked(false); setEmailMeta(null); setError(''); }}
                  onBlur={handleEmailBlur}
                />
                <div className="absolute right-3 top-3">
                  {emailChecking
                    ? <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
                    : emailChecked && emailMeta?.exists
                      ? <CheckCircle className="w-5 h-5 text-green-500" />
                      : <UserCircle className="w-5 h-5 text-gray-300" />}
                </div>
              </div>

              {emailChecked && emailMeta?.exists && ri && (
                <div className={`mt-2 flex items-center gap-2 px-3 py-2 rounded-xl border text-sm ${ri.bg}`}>
                  <ri.icon className={`w-4 h-4 ${ri.color} shrink-0`} />
                  <span className="font-semibold text-gray-800">{emailMeta.name || ri.label}</span>
                  {emailMeta.organization && <span className="text-gray-500">· {emailMeta.organization}</span>}
                  <span className={`ml-auto text-xs font-bold ${ri.color}`}>{emailMeta.role?.replace('_', ' ')}</span>
                </div>
              )}

              {emailChecked && !emailMeta?.exists && email.includes('@') && (
                <p className="mt-2 text-sm text-orange-600 flex items-center gap-1.5">
                  No account found for this email.{' '}
                  <Link to="/register" className="font-semibold underline text-orange-700">Register instead?</Link>
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  ref={passwordRef}
                  type={showPw ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setError(''); }}
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600">
                  {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold text-sm transition disabled:opacity-60 shadow-sm shadow-green-200"
            >
              {loading ? <span className="flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Signing in…</span> : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            No account?{' '}
            <Link to="/register" className="text-green-600 font-bold hover:underline">Register free</Link>
          </p>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          <Link to="/" className="hover:text-gray-600 underline">← Back to home</Link>
        </p>
      </div>
    </div>
  );
}
