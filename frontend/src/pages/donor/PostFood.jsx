import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import AICard from '../../components/AICard';
import UrgencyBadge from '../../components/UrgencyBadge';
import { Loader2, CheckCircle } from 'lucide-react';

export default function PostFood() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    foodName: '', foodType: 'VEG', category: '', quantity: '', unit: 'servings',
    preparedAt: new Date().toISOString().slice(0, 16),
    availableUntil: new Date(Date.now() + 4 * 3600000).toISOString().slice(0, 16),
    storageType: 'ROOM_TEMP', location: '', donationType: 'FREE', price: '', pricePerServing: '', notes: '',
  });
  const [aiResult, setAiResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const payload = {
        ...form,
        quantity: Number(form.quantity),
        price: Number(form.price) || 0,
        pricePerServing: Number(form.pricePerServing) || 0,
        preparedAt: new Date(form.preparedAt).toISOString(),
        availableUntil: new Date(form.availableUntil).toISOString(),
      };
      const res = await api.post('/food', payload);
      setAiResult(res.data.aiAnalysis);
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to post listing');
    } finally { setLoading(false); }
  };

  if (done && aiResult) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 bg-green-100 rounded-full mb-3">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Food Listed!</h2>
            <p className="text-gray-500 mt-1">AI analysis complete</p>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <span className="text-sm font-medium text-gray-700">Urgency Level</span>
              <UrgencyBadge level={aiResult.urgency?.level || 'NORMAL'} />
            </div>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <span className="text-sm font-medium text-gray-700">Safety Risk</span>
              <span className={`text-sm font-medium px-3 py-1 rounded-full ${aiResult.safety?.level === 'LOW' ? 'bg-green-100 text-green-800' : aiResult.safety?.level === 'MODERATE' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                {aiResult.safety?.level || 'LOW'}
              </span>
            </div>
            {aiResult.urgency?.reason && (
              <AICard title="Urgency Analysis" content={aiResult.urgency.reason} type={aiResult.urgency.level === 'CRITICAL' ? 'critical' : aiResult.urgency.level === 'URGENT' ? 'warning' : 'success'} aiUsed={aiResult.aiUsed} />
            )}
            {aiResult.safety?.reason && (
              <AICard title="Safety Advisory" content={aiResult.safety.reason} type={aiResult.safety.level === 'HIGHER' ? 'critical' : aiResult.safety.level === 'MODERATE' ? 'warning' : 'info'} aiUsed={aiResult.aiUsed} disclaimer={aiResult.safety.disclaimer} />
            )}
            {aiResult.recommendation?.action && (
              <AICard title="Recommended Action" content={aiResult.recommendation.action} type="info" aiUsed={aiResult.aiUsed} />
            )}
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={() => { setDone(false); setAiResult(null); setForm(f => ({...f, foodName:'',quantity:'',notes:''})); }} className="flex-1 border border-gray-200 text-gray-700 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50">Post Another</button>
            <button onClick={() => navigate('/donor')} className="flex-1 bg-green-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-green-700">Go to Dashboard</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Post Surplus Food</h1>
        <p className="text-gray-500 mt-1">AI will analyze urgency and safety after you post.</p>
      </div>
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">{error}</div>}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Food Name *</label>
            <input required className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" value={form.foodName} onChange={e => set('foodName', e.target.value)} placeholder="e.g. Biryani (Event Surplus)" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Food Type *</label>
            <select className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" value={form.foodType} onChange={e => set('foodType', e.target.value)}>
              <option value="VEG">Vegetarian</option>
              <option value="NON_VEG">Non-Vegetarian</option>
              <option value="VEGAN">Vegan</option>
              <option value="MIXED">Mixed</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <input className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" value={form.category} onChange={e => set('category', e.target.value)} placeholder="rice, curry, snacks…" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
            <input type="number" min="1" required className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" value={form.quantity} onChange={e => set('quantity', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
            <select className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" value={form.unit} onChange={e => set('unit', e.target.value)}>
              <option value="servings">Servings</option>
              <option value="kg">Kg</option>
              <option value="packets">Packets</option>
              <option value="boxes">Boxes</option>
              <option value="litres">Litres</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Prepared At *</label>
            <input type="datetime-local" required className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" value={form.preparedAt} onChange={e => set('preparedAt', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Available Until *</label>
            <input type="datetime-local" required className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" value={form.availableUntil} onChange={e => set('availableUntil', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Storage Type</label>
            <select className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" value={form.storageType} onChange={e => set('storageType', e.target.value)}>
              <option value="ROOM_TEMP">Room Temperature</option>
              <option value="REFRIGERATED">Refrigerated</option>
              <option value="FROZEN">Frozen</option>
              <option value="HOT">Hot / Kept Warm</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
            <input className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" value={form.location} onChange={e => set('location', e.target.value)} placeholder="Area or address" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Donation Type</label>
            <select className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" value={form.donationType} onChange={e => set('donationType', e.target.value)}>
              <option value="FREE">Free Donation</option>
              <option value="SALE">Discounted Sale</option>
            </select>
          </div>
          {form.donationType === 'SALE' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Price per Serving (₹)</label>
              <input type="number" min="0" className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" value={form.pricePerServing} onChange={e => set('pricePerServing', e.target.value)} />
            </div>
          )}
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Allergens, packaging notes, etc." />
          </div>
        </div>
        <button type="submit" disabled={loading} className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition disabled:opacity-60">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Posting & Analyzing…</> : 'Post Food + Get AI Analysis'}
        </button>
      </form>
    </div>
  );
}
