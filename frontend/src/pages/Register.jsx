import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import {
  Leaf, Eye, EyeOff, Loader2, CheckCircle, XCircle,
  UtensilsCrossed, Building2, ShoppingBag, Truck, Shield, User, Phone, Mail, Lock
} from 'lucide-react';

const roleRoutes = {
  DONOR: '/donor', RECEIVER: '/receiver', CUSTOMER: '/customer',
  DELIVERY_PARTNER: '/delivery', ADMIN: '/admin',
};

const roles = [
  { value: 'DONOR',            label: 'Restaurant / Hotel / Canteen', sublabel: 'I have surplus food to donate or sell', icon: UtensilsCrossed, color: 'border-green-300 bg-green-50 text-green-800' },
  { value: 'RECEIVER',         label: 'NGO / Food Bank',              sublabel: 'I distribute food to people in need',   icon: Building2,       color: 'border-blue-300 bg-blue-50 text-blue-800' },
  { value: 'CUSTOMER',         label: 'Customer',                     sublabel: 'I want to buy discounted surplus food',  icon: ShoppingBag,     color: 'border-purple-300 bg-purple-50 text-purple-800' },
  { value: 'DELIVERY_PARTNER', label: 'Delivery Partner',             sublabel: 'I pick up and deliver food',             icon: Truck,           color: 'border-orange-300 bg-orange-50 text-orange-800' },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    role: '', organization: '', phone: '', avgCustomers: '',
  });
  const [showPw, setShowPw]         = useState(false);
  const [error, setError]           = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading]       = useState(false);
  const [emailStatus, setEmailStatus] = useState(null); // null | 'checking' | 'taken' | 'free'

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    setFieldErrors(e => ({ ...e, [k]: '' }));
    setError('');
  };

  // Live email uniqueness check
  const handleEmailBlur = async () => {
    const val = form.email.trim().toLowerCase();
    if (!val || !val.includes('@')) return;
    setEmailStatus('checking');
    try {
      const res = await api.post('/auth/check-email', { email: val });
      setEmailStatus(res.data.exists ? 'taken' : 'free');
    } catch {
      setEmailStatus(null);
    }
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim())          errs.name     = 'Name is required';
    if (!form.email.trim())         errs.email    = 'Email is required';
    else if (emailStatus === 'taken') errs.email  = 'This email is already registered';
    if (!form.password)             errs.password = 'Password is required';
    else if (form.password.length < 6) errs.password = 'Minimum 6 characters';
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (!form.role)                 errs.role     = 'Please select your role';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true); setError('');
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: form.role,
        organization: form.organization.trim() || undefined,
        phone: form.phone.trim() || undefined,
        avgCustomers: form.avgCustomers ? Number(form.avgCustomers) : undefined,
      };
      const user = await register(payload);
      navigate(roleRoutes[user.role] || '/');
    } catch (err) {
      const msg = err.response?.data?.error || 'Registration failed';
      if (msg.toLowerCase().includes('email')) {
        setFieldErrors(e => ({ ...e, email: msg }));
        setEmailStatus('taken');
      } else {
        setError(msg);
      }
    } finally { setLoading(false); }
  };

  const selectedRole = roles.find(r => r.value === form.role);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-100 flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-lg">
        {/* Brand */}
        <div className="text-center mb-7">
          <Link to="/" className="inline-flex flex-col items-center gap-1">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-green-600 rounded-2xl shadow-lg shadow-green-200">
              <Leaf className="w-8 h-8 text-white" />
            </div>
            <span className="text-2xl font-extrabold text-gray-900 mt-2">FoodRescue <span className="text-green-600">AI</span></span>
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-7">
          <h2 className="text-xl font-bold text-gray-900 mb-1">Create your account</h2>
          <p className="text-sm text-gray-400 mb-6">Join the food rescue platform — takes 60 seconds.</p>

          {error && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center gap-2">
              <XCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>

            {/* ── Role selector ── */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">I am a… <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-1 gap-2">
                {roles.map(r => {
                  const Icon = r.icon;
                  const selected = form.role === r.value;
                  return (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => set('role', r.value)}
                      className={`flex items-center gap-3 border-2 rounded-xl px-4 py-3 text-left transition ${
                        selected ? r.color + ' ring-2 ring-offset-1 ring-green-400' : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <Icon className={`w-5 h-5 shrink-0 ${selected ? '' : 'text-gray-400'}`} />
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-semibold ${selected ? '' : 'text-gray-700'}`}>{r.label}</p>
                        <p className={`text-xs ${selected ? 'opacity-70' : 'text-gray-400'}`}>{r.sublabel}</p>
                      </div>
                      {selected && <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              {fieldErrors.role && <p className="text-xs text-red-600 mt-1">{fieldErrors.role}</p>}
            </div>

            {/* ── Name ── */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                {form.role === 'DONOR' ? 'Restaurant / Business Name' : form.role === 'RECEIVER' ? 'Organization / NGO Name' : 'Full Name'} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                <input
                  className={`w-full border rounded-xl pl-9 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition ${fieldErrors.name ? 'border-red-400' : 'border-gray-300'}`}
                  placeholder={form.role === 'DONOR' ? 'e.g. Taj Hotel Kitchen' : form.role === 'RECEIVER' ? 'e.g. Bangalore Food Bank' : 'e.g. Rahul Sharma'}
                  value={form.name}
                  onChange={e => set('name', e.target.value)}
                />
              </div>
              {fieldErrors.name && <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>}
            </div>

            {/* ── Email ── */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address <span className="text-red-500">*</span></label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  className={`w-full border rounded-xl pl-9 pr-10 py-3 text-sm focus:outline-none focus:ring-2 transition ${
                    fieldErrors.email ? 'border-red-400 focus:ring-red-400' :
                    emailStatus === 'free' ? 'border-green-400 focus:ring-green-500' :
                    emailStatus === 'taken' ? 'border-red-400 focus:ring-red-400' :
                    'border-gray-300 focus:ring-green-500'
                  }`}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={e => { set('email', e.target.value); setEmailStatus(null); }}
                  onBlur={handleEmailBlur}
                />
                <div className="absolute right-3 top-3.5">
                  {emailStatus === 'checking' && <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />}
                  {emailStatus === 'free'     && <CheckCircle className="w-4 h-4 text-green-500" />}
                  {emailStatus === 'taken'    && <XCircle className="w-4 h-4 text-red-500" />}
                </div>
              </div>
              {emailStatus === 'taken' && !fieldErrors.email && (
                <p className="text-xs text-red-600 mt-1">
                  Email already registered.{' '}
                  <Link to="/login" className="underline font-semibold">Sign in instead?</Link>
                </p>
              )}
              {emailStatus === 'free' && (
                <p className="text-xs text-green-600 mt-1">✓ Email is available</p>
              )}
              {fieldErrors.email && <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>}
            </div>

            {/* ── Password ── */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Password <span className="text-red-500">*</span></label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    minLength={6}
                    className={`w-full border rounded-xl pl-9 pr-10 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition ${fieldErrors.password ? 'border-red-400' : 'border-gray-300'}`}
                    placeholder="Min. 6 chars"
                    value={form.password}
                    onChange={e => set('password', e.target.value)}
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600">
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.password && <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm password <span className="text-red-500">*</span></label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    className={`w-full border rounded-xl pl-9 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition ${fieldErrors.confirmPassword ? 'border-red-400' : 'border-gray-300'}`}
                    placeholder="Re-enter"
                    value={form.confirmPassword}
                    onChange={e => set('confirmPassword', e.target.value)}
                  />
                </div>
                {fieldErrors.confirmPassword && <p className="text-xs text-red-600 mt-1">{fieldErrors.confirmPassword}</p>}
              </div>
            </div>

            {/* ── Organization (DONOR / RECEIVER only) ── */}
            {(form.role === 'DONOR' || form.role === 'RECEIVER') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {form.role === 'DONOR' ? 'Restaurant / Hotel brand name' : 'NGO / Organization name'}
                </label>
                <input
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition"
                  placeholder={form.role === 'DONOR' ? 'e.g. Taj Group Catering' : 'e.g. Akshaya Patra Foundation'}
                  value={form.organization}
                  onChange={e => set('organization', e.target.value)}
                />
              </div>
            )}

            {/* ── Avg customers (DONOR only) ── */}
            {form.role === 'DONOR' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Average daily customers <span className="text-gray-400 font-normal">(optional — for AI Cook Planner)</span>
                </label>
                <input
                  type="number" min="0"
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition"
                  placeholder="e.g. 150"
                  value={form.avgCustomers}
                  onChange={e => set('avgCustomers', e.target.value)}
                />
              </div>
            )}

            {/* ── Phone ── */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone number <span className="text-gray-400 font-normal">(optional)</span></label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-3.5 text-gray-400" />
                <input
                  type="tel"
                  className="w-full border border-gray-300 rounded-xl pl-9 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 transition"
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={e => set('phone', e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || emailStatus === 'taken'}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-bold text-sm transition disabled:opacity-60 shadow-sm shadow-green-200"
            >
              {loading
                ? <span className="flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Creating account…</span>
                : `Create ${selectedRole ? selectedRole.label : ''} account`}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-green-600 font-bold hover:underline">Sign in</Link>
          </p>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          <Link to="/" className="hover:text-gray-600 underline">← Back to home</Link>
        </p>
      </div>
    </div>
  );
}
