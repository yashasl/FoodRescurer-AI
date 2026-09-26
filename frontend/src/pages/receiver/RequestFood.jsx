import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import AICard from '../../components/AICard';
import UrgencyBadge from '../../components/UrgencyBadge';
import { Loader2, CheckCircle, MapPin } from 'lucide-react';

export default function RequestFood() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    foodType: 'ANY',
    quantity: '',
    unit: 'servings',
    requiredBefore: new Date(Date.now() + 4 * 3600000).toISOString().slice(0, 16),
    location: '',
    specialRequirements: '',
    beneficiaries: '',
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = await api.post('/requests', {
        ...form,
        quantity: Number(form.quantity),
        beneficiaries: Number(form.beneficiaries) || 1,
        requiredBefore: new Date(form.requiredBefore).toISOString(),
      });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit request');
    } finally { setLoading(false); }
  };

  if (result) {
    const matches = result.matchResult?.matches || [];
    const recommended = result.matchResult?.recommendedMatch;

    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-blue-100 rounded-full mb-3">
              <CheckCircle className="w-8 h-8 text-blue-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Request Submitted!</h2>
            <p className="text-gray-500 mt-1">AI matching complete — {matches.length} candidates found</p>
          </div>

          {result.matchResult?.reason && (
            <AICard title="Matching Analysis" content={result.matchResult.reason} type="info" aiUsed={result.matchResult.aiUsed} />
          )}

          {result.matchResult?.warnings?.length > 0 && (
            <div className="mt-3 space-y-1">
              {result.matchResult.warnings.map((w, i) => <p key={i} className="text-sm text-orange-600">⚠ {w}</p>)}
            </div>
          )}

          {matches.length > 0 && (
            <div className="mt-6">
              <h3 className="font-semibold text-gray-900 mb-3">Top Matches</h3>
              <div className="space-y-3">
                {matches.map((m, i) => (
                  <div key={m.foodId} className={`p-4 rounded-xl border ${i === 0 ? 'border-blue-200 bg-blue-50' : 'border-gray-100 bg-gray-50'}`}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900">{m.foodName}</span>
                        <UrgencyBadge level={m.urgency} size="xs" />
                      </div>
                      <span className="text-sm font-bold text-blue-700">{m.score}/100</span>
                    </div>
                    <div className="flex gap-3 text-xs text-gray-500">
                      <span>{m.foodType}</span>
                      <span>·</span>
                      <span>{m.quantity} servings</span>
                      <span>·</span>
                      <span className="flex items-center gap-0.5"><MapPin className="w-3 h-3" />{m.distanceKm}km</span>
                    </div>
                    {i === 0 && <p className="text-xs text-blue-700 mt-1 font-medium">★ Best match — check your dashboard to accept</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {matches.length === 0 && (
            <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-xl text-sm text-yellow-800">
              No matches found right now. Your request is saved and you'll be notified when food becomes available.
            </div>
          )}

          <div className="flex gap-3 mt-6">
            <button onClick={() => { setResult(null); setForm(f => ({...f, quantity:'',specialRequirements:'',beneficiaries:''})); }} className="flex-1 border border-gray-200 text-gray-700 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50">New Request</button>
            <button onClick={() => navigate('/receiver')} className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700">Dashboard</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Request Food</h1>
        <p className="text-gray-500 mt-1">AI will find the best matching donations for your request.</p>
      </div>
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">{error}</div>}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Food Type</label>
            <select className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.foodType} onChange={e => set('foodType', e.target.value)}>
              <option value="ANY">Any</option>
              <option value="VEG">Vegetarian</option>
              <option value="VEGAN">Vegan</option>
              <option value="NON_VEG">Non-Vegetarian</option>
              <option value="MIXED">Mixed</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Quantity Needed *</label>
            <input type="number" min="1" required className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.quantity} onChange={e => set('quantity', e.target.value)} placeholder="servings" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Beneficiaries</label>
            <input type="number" min="1" className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.beneficiaries} onChange={e => set('beneficiaries', e.target.value)} placeholder="Number of people" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Required Before *</label>
            <input type="datetime-local" required className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.requiredBefore} onChange={e => set('requiredBefore', e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Your Location</label>
            <input className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.location} onChange={e => set('location', e.target.value)} placeholder="Area or address" />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Special Requirements</label>
            <textarea rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" value={form.specialRequirements} onChange={e => set('specialRequirements', e.target.value)} placeholder="Allergens, dietary restrictions, packaging needed…" />
          </div>
        </div>
        <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition disabled:opacity-60">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting & Matching…</> : 'Submit Request + AI Match'}
        </button>
      </form>
    </div>
  );
}
