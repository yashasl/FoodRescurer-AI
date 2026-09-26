import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api';
import AICard from '../../components/AICard';
import { ChefHat, Loader2, TrendingUp, Users, Clock, Utensils } from 'lucide-react';

export default function CookingPlan() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    mealType: 'lunch',
    area: user?.address || '',
    eventType: '',
    expectedGuests: '',
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const res = await api.post('/ai/cooking-plan', {
        mealType: form.mealType,
        area: form.area,
        eventType: form.eventType || undefined,
        expectedGuests: form.expectedGuests ? Number(form.expectedGuests) : undefined,
      });
      setResult(res.data);
    } catch (err) {
      setError('Could not get AI estimate. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="bg-orange-100 p-2 rounded-xl">
            <ChefHat className="w-6 h-6 text-orange-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">AI Cook Planner</h1>
        </div>
        <p className="text-gray-500">Get an AI-powered estimate of how many servings to prepare before cooking. Based on your history, area demand, and time patterns.</p>
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">{error}</div>}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Meal Type</label>
            <select className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400" value={form.mealType} onChange={e => set('mealType', e.target.value)}>
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snacks">Snacks / Tea</option>
              <option value="mixed">Mixed / Buffet</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Area / Location</label>
            <input
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              value={form.area}
              onChange={e => set('area', e.target.value)}
              placeholder="e.g. Koramangala, Bangalore"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Event Type <span className="text-gray-400">(optional)</span></label>
            <input
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              value={form.eventType}
              onChange={e => set('eventType', e.target.value)}
              placeholder="e.g. wedding, conference, regular service"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Expected Guests <span className="text-gray-400">(if known)</span></label>
            <input
              type="number" min="0"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
              value={form.expectedGuests}
              onChange={e => set('expectedGuests', e.target.value)}
              placeholder="Leave blank to use AI estimate"
            />
          </div>

          <div className="bg-orange-50 border border-orange-100 rounded-xl p-3">
            <p className="text-xs text-orange-700">
              <strong>Your profile:</strong> Average {user?.avgCustomers || 0} daily customers.
              AI will use this + platform historical data for estimation.
            </p>
          </div>

          <button type="submit" disabled={loading} className="w-full bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition disabled:opacity-60">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing…</> : <><ChefHat className="w-4 h-4" /> Get Cooking Estimate</>}
          </button>
        </form>
      </div>

      {result && (
        <div className="space-y-4">
          {/* Main recommendation */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Recommendation</h2>
            <div className="grid grid-cols-3 gap-4 mb-5">
              <div className="bg-orange-50 rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-orange-600">{result.recommendedServings}</p>
                <p className="text-xs text-orange-700 mt-1 font-medium">Recommended</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-gray-700">{result.adjustedEstimate}</p>
                <p className="text-xs text-gray-500 mt-1 font-medium">Base Estimate</p>
              </div>
              <div className="bg-green-50 rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-green-600">+{result.buffer}</p>
                <p className="text-xs text-green-700 mt-1 font-medium">Buffer (10%)</p>
              </div>
            </div>

            <AICard
              title="AI Recommendation"
              content={result.explanation}
              type="info"
              aiUsed={result.aiUsed}
              disclaimer={result.disclaimer}
            />
          </div>

          {/* Factors breakdown */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Estimation Factors</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-gray-50">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">Data Source</span>
                </div>
                <span className="text-sm font-medium text-gray-900 capitalize">{result.dataSource?.replace('_', ' ')}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-50">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">Day</span>
                </div>
                <span className="text-sm font-medium text-gray-900">{result.factors?.day} ({result.factors?.timeSlot})</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-50">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">Day Multiplier</span>
                </div>
                <span className="text-sm font-medium text-gray-900">{result.factors?.dayMultiplier}x</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-50">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">Time Slot Multiplier</span>
                </div>
                <span className="text-sm font-medium text-gray-900">{result.factors?.slotMultiplier}x</span>
              </div>
              {result.factors?.historicalAvg && (
                <div className="flex items-center justify-between py-2 border-b border-gray-50">
                  <div className="flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">Historical Avg (this slot)</span>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{result.factors.historicalAvg} servings</span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-green-50 border border-green-100 rounded-xl p-4">
            <p className="text-sm text-green-800 font-medium">♻️ Tip: If you prepare more than needed, list the surplus on FoodRescue AI to avoid waste.</p>
          </div>
        </div>
      )}
    </div>
  );
}
