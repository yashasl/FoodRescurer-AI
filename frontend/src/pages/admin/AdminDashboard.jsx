import { useState, useEffect } from 'react';
import api from '../../api';
import StatCard from '../../components/StatCard';
import AICard from '../../components/AICard';
import { Users, Package, Truck, CheckCircle, AlertTriangle, TrendingUp, ShoppingBag, Leaf, Loader2 } from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [impact, setImpact] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/admin/stats'),
      api.get('/ai/impact'),
      api.get('/ai/demand-insights'),
    ]).then(([s, i, d]) => {
      setStats(s.data);
      setImpact(i.data);
      setInsights(d.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="w-8 h-8 animate-spin text-red-500" />
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">Platform-wide overview and AI insights</p>
      </div>

      {/* Users */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Platform Users</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={Users} label="Donors" value={stats?.users?.donors} color="green" />
          <StatCard icon={Users} label="Receivers" value={stats?.users?.receivers} color="blue" />
          <StatCard icon={Users} label="Customers" value={stats?.users?.customers} color="purple" />
          <StatCard icon={Truck} label="Delivery Partners" value={stats?.users?.deliveryPartners} color="orange" />
        </div>
      </div>

      {/* Impact */}
      <div className="mb-6">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Impact</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={CheckCircle} label="Completed Transactions" value={impact?.completedTransactions} color="green" />
          <StatCard icon={Leaf} label="Food Rescued (servings)" value={impact?.foodRescued} color="teal" />
          <StatCard icon={Users} label="People Served" value={impact?.peopleServed} color="blue" />
          <StatCard icon={Truck} label="Deliveries Done" value={impact?.deliveries} color="orange" />
        </div>
      </div>

      {/* Environmental */}
      <div className="mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={Package} label="Active Listings" value={stats?.food?.activeListings} color="green" />
          <StatCard icon={AlertTriangle} label="Urgent / Critical" value={stats?.food?.urgentListings} color="red" />
          <StatCard icon={ShoppingBag} label="Marketplace Orders" value={impact?.sales} color="purple" />
          <StatCard icon={TrendingUp} label="Est. kg Saved" value={impact?.estimatedKgSaved} color="teal" sub="~300g per serving" />
        </div>
      </div>

      {/* AI Insights */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-semibold text-gray-900 mb-4">AI Impact Insight</h2>
          {impact?.insight ? (
            <AICard title="Platform Impact" content={impact.insight} type="success" aiUsed={impact.aiUsed} />
          ) : <p className="text-gray-400 text-sm">No insight available.</p>}
          {impact?.estimatedCO2Saved > 0 && (
            <div className="mt-3 p-3 bg-teal-50 rounded-xl text-sm text-teal-800">
              🌍 Estimated <strong>{impact.estimatedCO2Saved} kg CO₂</strong> equivalent avoided through food rescue.
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Demand Intelligence</h2>
          {insights?.insight ? (
            <AICard title="Historical Patterns" content={insights.insight} type="info" aiUsed={insights.aiUsed} disclaimer={insights.disclaimer} />
          ) : <p className="text-gray-400 text-sm">Insufficient data for pattern analysis.</p>}
        </div>
      </div>

      {/* Charts — daily breakdown */}
      {stats?.charts?.dailyRescued?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 mb-6">
          <h2 className="font-semibold text-gray-900 mb-4">Food Rescued (Last 7 Days)</h2>
          <div className="space-y-2">
            {stats.charts.dailyRescued.map(d => {
              const maxVal = Math.max(...stats.charts.dailyRescued.map(x => x.qty));
              const pct = maxVal > 0 ? (d.qty / maxVal) * 100 : 0;
              return (
                <div key={d._id} className="flex items-center gap-3">
                  <span className="text-xs text-gray-500 w-24 shrink-0">{d._id}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-5 overflow-hidden">
                    <div className="bg-green-500 h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs font-medium text-gray-700 w-20 text-right">{d.qty} servings</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Food type breakdown */}
      {stats?.charts?.byFoodType?.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Transactions by Food Type</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.charts.byFoodType.map(t => (
              <div key={t._id} className="bg-gray-50 rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-gray-900">{t.count}</p>
                <p className="text-xs text-gray-500 mt-1">{t._id || 'Unknown'}</p>
                <p className="text-xs text-gray-400">{t.qty} servings</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
