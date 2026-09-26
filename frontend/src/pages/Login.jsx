import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Leaf, Eye, EyeOff, UtensilsCrossed, Building2, ShoppingBag, Truck, Shield } from 'lucide-react';

const roleRoutes = {
  DONOR: '/donor',
  RECEIVER: '/receiver',
  CUSTOMER: '/customer',
  DELIVERY_PARTNER: '/delivery',
  ADMIN: '/admin',
};

const demoAccounts = [
  { label: 'Restaurant / Hotel', sublabel: 'Post surplus food', email: 'donor@demo.com', icon: UtensilsCrossed, color: 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100' },
  { label: 'NGO / Food Bank', sublabel: 'Receive free food', email: 'receiver@demo.com', icon: Building2, color: 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100' },
  { label: 'Customer', sublabel: 'Buy surplus food', email: 'customer@demo.com', icon: ShoppingBag, color: 'border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100' },
  { label: 'Delivery Partner', sublabel: 'Deliver food', email: 'delivery@demo.com', icon: Truck, color: 'border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100' },
  { label: 'Admin', sublabel: 'Platform control', email: 'admin@demo.com', icon: Shield, color: 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(roleRoutes[user.role] || '/');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid email or password');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-green-600 rounded-2xl mb-4 shadow-lg shadow-green-200">
            <Leaf className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">FoodRescue AI</h1>
          <p className="text-gray-500 mt-2">AI-Powered Smart Food Rescue &amp; Redistribution</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-1">Welcome back</h2>
          <p className="text-sm text-gray-400 mb-6">Sign in to continue to your dashboard</p>

          {error && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center gap-2">
              <span className="text-red-500">⚠</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
              <input
                type="email" required autoComplete="email"
                className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'} required autoComplete="current-password"
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600">
                  {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <button
              type="submit" disabled={loading}
              className="w-full bg-green-600 hover:bg-green-700 active:bg-green-800 text-white py-3 rounded-xl font-semibold text-sm transition disabled:opacity-60 shadow-sm shadow-green-200"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-7">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 border-t border-gray-100" />
              <span className="text-xs text-gray-400 font-medium">DEMO ACCOUNTS · password: Demo@1234</span>
              <div className="flex-1 border-t border-gray-100" />
            </div>
            <div className="grid grid-cols-1 gap-2">
              {demoAccounts.map(a => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.email}
                    onClick={() => setForm({ email: a.email, password: 'Demo@1234' })}
                    className={`flex items-center gap-3 border rounded-xl px-4 py-3 transition text-left ${a.color}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold leading-tight">{a.label}</p>
                      <p className="text-xs opacity-70">{a.sublabel}</p>
                    </div>
                    <span className="text-xs opacity-50 truncate max-w-[140px]">{a.email}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-center text-sm text-gray-500 mt-6">
            No account?{' '}
            <Link to="/register" className="text-green-600 font-semibold hover:underline">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
