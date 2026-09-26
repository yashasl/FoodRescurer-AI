/**
 * DONOR = Restaurant / Hotel / Canteen
 * They run a food business. Surplus food after service either:
 *   A) donated FREE to NGO/receiver
 *   B) sold at discount to customers via marketplace
 * Worst cases: food expires before pickup, no delivery partner available,
 * listing rejected, AI engine down, no receiver interest.
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import UrgencyBadge from '../../components/UrgencyBadge';
import ChatWindow from '../../components/ChatWindow';
import MapView from '../../components/MapView';
import {
  Plus, Package, CheckCircle, Clock, AlertTriangle, ChefHat,
  MapPin, MessageCircle, RefreshCw, TrendingUp, Trash2, XCircle
} from 'lucide-react';

const statusColors = {
  AVAILABLE:  'bg-green-100 text-green-800',
  MATCHED:    'bg-blue-100 text-blue-800',
  RESERVED:   'bg-indigo-100 text-indigo-800',
  PICKED_UP:  'bg-cyan-100 text-cyan-800',
  COMPLETED:  'bg-gray-100 text-gray-600',
  EXPIRED:    'bg-red-100 text-red-700',
  SOLD_OUT:   'bg-purple-100 text-purple-700',
};

const statusInfo = {
  AVAILABLE:  'Live — visible to NGOs and customers',
  MATCHED:    'An NGO has been matched — awaiting acceptance',
  RESERVED:   'Reserved by a customer for pickup',
  PICKED_UP:  'Delivery partner has collected the food',
  COMPLETED:  'Successfully donated or sold ✓',
  EXPIRED:    'Listing passed availability window — food wasted',
  SOLD_OUT:   'All servings purchased by customers',
};

export default function DonorDashboard() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [chat, setChat] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [cancelId, setCancelId] = useState('');

  const fetchListings = (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    api.get('/food/my')
      .then(r => setListings(r.data.listings || []))
      .catch(() => {})
      .finally(() => { setLoading(false); setRefreshing(false); });
  };

  useEffect(() => { fetchListings(); }, []);

  const cancelListing = async (id) => {
    setCancelId(id);
    try {
      await api.patch(`/food/${id}`, { status: 'EXPIRED' });
      fetchListings(true);
    } catch {}
    finally { setCancelId(''); }
  };

  const active    = listings.filter(l => l.status === 'AVAILABLE').length;
  const matched   = listings.filter(l => ['MATCHED','RESERVED','PICKED_UP'].includes(l.status)).length;
  const completed = listings.filter(l => l.status === 'COMPLETED' || l.status === 'SOLD_OUT').length;
  const expired   = listings.filter(l => l.status === 'EXPIRED').length;
  const urgent    = listings.filter(l => ['URGENT','CRITICAL'].includes(l.urgency) && l.status === 'AVAILABLE').length;
  const totalQty  = listings.filter(l => ['COMPLETED','SOLD_OUT'].includes(l.status)).reduce((s, l) => s + (l.quantity || 0), 0);

  const mapMarkers = [
    ...(user?.location?.lat ? [{
      lat: user.location.lat, lng: user.location.lng,
      label: user.organization || user.name, popup: 'Your restaurant', color: 'violet',
    }] : []),
    ...listings.filter(l => l.latitude && l.longitude && l.status === 'AVAILABLE').map(l => ({
      lat: l.latitude, lng: l.longitude,
      label: l.foodName,
      popup: `${l.quantity} ${l.unit} · ${l.urgency} urgency`,
      color: l.urgency === 'CRITICAL' ? 'red' : l.urgency === 'URGENT' ? 'orange' : 'green',
    })),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* ── Header ── */}
      <div className="flex items-start justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {user?.organization || user?.name}
          </h1>
          <p className="text-gray-500 mt-1">
            Restaurant / Food Donor Dashboard
          </p>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          <button onClick={() => fetchListings(true)} disabled={refreshing}
            className="flex items-center gap-1.5 border border-gray-200 text-gray-600 hover:bg-gray-50 px-3 py-2 rounded-lg text-sm transition">
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <Link to="/donor/cooking-plan"
            className="flex items-center gap-2 bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 px-4 py-2 rounded-lg text-sm font-medium transition">
            <ChefHat className="w-4 h-4" /> AI Cook Planner
          </Link>
          <Link to="/donor/post"
            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition shadow-sm">
            <Plus className="w-4 h-4" /> Post Surplus Food
          </Link>
        </div>
      </div>

      {/* ── Worst-case alert ── */}
      {urgent > 0 && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold text-red-900 text-sm">
              {urgent} listing{urgent > 1 ? 's are' : ' is'} URGENT or CRITICAL — risk of food waste!
            </p>
            <p className="text-xs text-red-700 mt-0.5">
              Contact a delivery partner or NGO receiver immediately. If no taker, mark as cancelled to keep records clean.
            </p>
          </div>
          <Link to="/donor/post" className="shrink-0 text-xs bg-red-600 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-red-700">
            Post Again
          </Link>
        </div>
      )}

      {expired > 0 && (
        <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-2xl p-4 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-yellow-600 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold text-yellow-900 text-sm">{expired} expired listing{expired > 1 ? 's' : ''}</p>
            <p className="text-xs text-yellow-700 mt-0.5">
              These listings passed their availability window without a pickup. Consider listing earlier next time, or use the AI Cook Planner to reduce surplus.
            </p>
          </div>
        </div>
      )}

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
        <StatCard icon={Package}       label="Active"     value={active}    color="green"  />
        <StatCard icon={TrendingUp}    label="In Progress" value={matched}  color="blue"   />
        <StatCard icon={CheckCircle}   label="Completed"  value={completed} color="purple" />
        <StatCard icon={XCircle}       label="Expired"    value={expired}   color="red"    />
        <StatCard icon={AlertTriangle} label="Urgent"     value={urgent}    color="orange" />
        <StatCard icon={Clock}         label="Total Donated" value={totalQty} color="teal" sub="servings" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* ── Main: Listings table ── */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">My Food Listings</h2>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">{listings.length} total</span>
                {mapMarkers.length > 0 && (
                  <button onClick={() => setShowMap(v => !v)}
                    className="flex items-center gap-1 text-xs border border-gray-200 text-gray-600 hover:bg-gray-50 px-2.5 py-1 rounded-lg transition">
                    <MapPin className="w-3 h-3" /> {showMap ? 'Hide map' : 'Show map'}
                  </button>
                )}
              </div>
            </div>

            {showMap && (
              <div className="p-4 border-b border-gray-50">
                <MapView markers={mapMarkers} center={[mapMarkers[0].lat, mapMarkers[0].lng]} zoom={12} height="200px" />
              </div>
            )}

            {loading ? (
              <div className="p-10 text-center text-gray-400">Loading your listings…</div>
            ) : listings.length === 0 ? (
              <div className="p-14 text-center">
                <Package className="w-14 h-14 text-gray-200 mx-auto mb-4" />
                <p className="font-medium text-gray-700 mb-1">No food listed yet</p>
                <p className="text-sm text-gray-400 mb-5">Post your surplus — it goes live instantly for NGOs and customers.</p>
                <Link to="/donor/post" className="bg-green-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold">
                  Post Surplus Food
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {listings.map(l => (
                  <div key={l._id} className="px-5 py-4 hover:bg-gray-50/50 transition">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        {/* Title row */}
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="font-semibold text-gray-900">{l.foodName}</span>
                          <UrgencyBadge level={l.urgency} size="xs" />
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[l.status] || 'bg-gray-100 text-gray-600'}`}>
                            {l.status}
                          </span>
                          {l.donationType === 'SALE'
                            ? <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">₹{l.pricePerServing}/serving · SALE</span>
                            : <span className="text-xs bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full font-medium">FREE DONATION</span>
                          }
                        </div>
                        {/* Info row */}
                        <p className="text-sm text-gray-500">
                          {l.quantity} {l.unit} · {l.foodType} · {l.storageType?.replace('_', ' ')}
                        </p>
                        {l.location && (
                          <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3" /> {l.location}
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-0.5">
                          Available until {new Date(l.availableUntil).toLocaleString()}
                        </p>
                        {/* Status tooltip */}
                        <p className="text-xs text-gray-400 italic mt-0.5">{statusInfo[l.status]}</p>
                      </div>
                      {/* Right actions */}
                      <div className="flex flex-col gap-1.5 shrink-0 items-end">
                        {l.aiAnalysis?.safety && (
                          <span className={`text-xs px-2 py-0.5 rounded-lg font-medium ${
                            l.aiAnalysis.safety.level === 'LOW' ? 'bg-green-50 text-green-700' :
                            l.aiAnalysis.safety.level === 'MODERATE' ? 'bg-yellow-50 text-yellow-700' :
                            'bg-red-50 text-red-700'}`}>
                            Risk: {l.aiAnalysis.safety.level}
                          </span>
                        )}
                        {/* Allow cancelling only AVAILABLE listings */}
                        {l.status === 'AVAILABLE' && (
                          <button
                            onClick={() => cancelListing(l._id)}
                            disabled={cancelId === l._id}
                            className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-600 border border-gray-200 hover:border-red-200 px-2 py-1 rounded-lg transition"
                          >
                            <Trash2 className="w-3 h-3" /> Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Sidebar ── */}
        <div className="space-y-4">
          {/* Flow guide */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 mb-4 text-sm">How it works</h3>
            <ol className="space-y-3">
              {[
                { n: '1', t: 'Post surplus food', s: 'Free donation or discounted sale', c: 'bg-green-100 text-green-700' },
                { n: '2', t: 'AI analyzes urgency & safety', s: 'Urgency + risk level assigned', c: 'bg-purple-100 text-purple-700' },
                { n: '3', t: 'NGO or customer selects it', s: 'Matched automatically by AI', c: 'bg-blue-100 text-blue-700' },
                { n: '4', t: 'Delivery partner picks up', s: 'Coordinates via chat', c: 'bg-orange-100 text-orange-700' },
                { n: '5', t: 'Food delivered & confirmed', s: 'Your impact is recorded', c: 'bg-teal-100 text-teal-700' },
              ].map(s => (
                <li key={s.n} className="flex items-start gap-3">
                  <span className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${s.c}`}>{s.n}</span>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{s.t}</p>
                    <p className="text-xs text-gray-400">{s.s}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Worst-case tips */}
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5">
            <h3 className="font-semibold text-amber-900 text-sm mb-3">⚠ What if no one takes the food?</h3>
            <ul className="space-y-2 text-xs text-amber-800">
              <li>• Switch listing from FREE to discounted SALE to attract customers</li>
              <li>• Lower price or extend availability window</li>
              <li>• Chat with a delivery partner directly to arrange pickup</li>
              <li>• If CRITICAL — post on AI Chat for urgent matching</li>
              <li>• Cancel the listing to keep data accurate if food is discarded</li>
            </ul>
          </div>

          {/* Quick actions */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 mb-3 text-sm">Quick actions</h3>
            <div className="space-y-1">
              {[
                { to: '/donor/post', icon: Plus, label: 'Post surplus food', color: 'text-green-600' },
                { to: '/donor/cooking-plan', icon: ChefHat, label: 'AI Cook Planner', color: 'text-orange-600' },
                { to: '/chat', icon: MessageCircle, label: 'Ask AI assistant', color: 'text-purple-600' },
              ].map(a => (
                <Link key={a.to} to={a.to}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 text-sm text-gray-700 transition">
                  <a.icon className={`w-4 h-4 ${a.color}`} />
                  {a.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {chat && (
        <ChatWindow recipientId={chat.id} recipientName={chat.name} recipientRole={chat.role} onClose={() => setChat(null)} />
      )}
    </div>
  );
}
