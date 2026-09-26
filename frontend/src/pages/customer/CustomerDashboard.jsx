/**
 * CUSTOMER = Individual buying discounted surplus from restaurants/hotels
 * They browse marketplace, pick items, pay (demo), get delivery.
 *
 * Worst cases: item sold out before checkout, order cancelled by donor,
 * delivery partner unavailable, food arrives cold/damaged,
 * restaurant is far away, payment fails (demo mode).
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import UrgencyBadge from '../../components/UrgencyBadge';
import LiveFoodFeed from '../../components/LiveFoodFeed';
import ChatWindow from '../../components/ChatWindow';
import MapView from '../../components/MapView';
import {
  ShoppingBag, Package, Loader2, MapPin, Clock,
  CheckCircle, AlertTriangle, XCircle, RefreshCw, Star
} from 'lucide-react';

const foodTypeColors = {
  VEG:     'bg-green-100 text-green-800',
  NON_VEG: 'bg-red-100 text-red-800',
  VEGAN:   'bg-teal-100 text-teal-800',
  MIXED:   'bg-purple-100 text-purple-800',
};

const orderStatusColors = {
  PENDING:     'bg-yellow-100 text-yellow-800',
  IN_PROGRESS: 'bg-blue-100 text-blue-800',
  COMPLETED:   'bg-green-100 text-green-800',
  CANCELLED:   'bg-red-100 text-red-700',
  FAILED:      'bg-gray-100 text-gray-600',
};

function timeLeft(until) {
  const mins = (new Date(until) - Date.now()) / 60000;
  if (mins < 0) return 'Expired';
  if (mins < 60) return `${Math.round(mins)}m left`;
  return `${Math.round(mins / 60)}h left`;
}

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [orders, setOrders]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [chat, setChat]           = useState(null);
  const [buyTarget, setBuyTarget] = useState(null);
  const [buying, setBuying]       = useState(false);
  const [buyQty, setBuyQty]       = useState(1);
  const [msg, setMsg]             = useState({ text: '', type: 'success' });
  const [mapMarkers, setMapMarkers] = useState([]);

  const fetchOrders = () => {
    setLoading(true);
    api.get('/orders/my')
      .then(r => setOrders(r.data.orders || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, []);

  const showMsg = (text, type = 'success') => setMsg({ text, type });

  const handleSelectListing = (listing) => {
    setBuyTarget(listing);
    setBuyQty(1);
    const markers = [];
    if (listing.latitude && listing.longitude)
      markers.push({ lat: listing.latitude, lng: listing.longitude, label: listing.foodName,
        popup: `${listing.donorId?.organization || listing.donorId?.name}`,
        color: listing.urgency === 'CRITICAL' ? 'red' : listing.urgency === 'URGENT' ? 'orange' : 'green' });
    if (user?.location?.lat)
      markers.push({ lat: user.location.lat, lng: user.location.lng, label: 'You', color: 'blue' });
    setMapMarkers(markers);
  };

  const handleBuy = async () => {
    if (!buyTarget) return;
    if (buyQty < 1 || buyQty > buyTarget.quantity) {
      showMsg(`Quantity must be between 1 and ${buyTarget.quantity}`, 'error');
      return;
    }
    setBuying(true);
    try {
      await api.post('/orders', { foodId: buyTarget._id, quantity: buyQty });
      showMsg(`✓ Order placed! ${buyQty} serving${buyQty > 1 ? 's' : ''} of "${buyTarget.foodName}" reserved.`);
      setBuyTarget(null);
      fetchOrders();
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Purchase failed';
      if (errMsg.includes('not available') || errMsg.includes('SOLD_OUT')) {
        showMsg('This item just sold out — pick another from the live feed!', 'error');
      } else {
        showMsg(errMsg, 'error');
      }
    } finally { setBuying(false); }
  };

  const handleChat = (listing) => {
    if (!listing?.donorId) return;
    setChat({ id: listing.donorId._id || listing.donorId,
      name: listing.donorId.organization || listing.donorId.name || 'Restaurant',
      role: 'DONOR' });
  };

  const recentOrders = orders.slice(0, 5);
  const failedOrders = orders.filter(o => ['CANCELLED','FAILED'].includes(o.status));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* ── Header ── */}
      <div className="flex items-start justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Hi, {user?.name?.split(' ')[0]}!</h1>
          <p className="text-gray-500 mt-1">Buy fresh surplus food from nearby restaurants at discounted prices</p>
        </div>
        <div className="flex gap-2">
          <Link to="/marketplace"
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition shadow-sm">
            <ShoppingBag className="w-4 h-4" /> Full Marketplace
          </Link>
          <Link to="/customer/orders"
            className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition">
            <Package className="w-4 h-4" /> My Orders
          </Link>
        </div>
      </div>

      {/* ── Alerts ── */}
      {msg.text && (
        <div className={`mb-5 p-3.5 rounded-xl text-sm flex items-start gap-2 ${
          msg.type === 'error'
            ? 'bg-red-50 border border-red-200 text-red-800'
            : 'bg-green-50 border border-green-200 text-green-800'}`}>
          <span>{msg.type === 'error' ? '⚠' : '🎉'}</span>
          <span className="flex-1">{msg.text}</span>
          <button onClick={() => setMsg({ text: '' })} className="opacity-50 hover:opacity-100">×</button>
        </div>
      )}

      {/* Worst-case: failed orders notice */}
      {failedOrders.length > 0 && (
        <div className="mb-5 bg-orange-50 border border-orange-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-orange-500 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold text-orange-900 text-sm">
              {failedOrders.length} order{failedOrders.length > 1 ? 's' : ''} cancelled or failed
            </p>
            <p className="text-xs text-orange-700 mt-0.5">
              This can happen if the restaurant cancelled or the food sold out. Browse the live feed for alternatives.
            </p>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* ── Live feed ── */}
        <div className="lg:col-span-2 space-y-6">
          <LiveFoodFeed
            mode="customer"
            onSelect={handleSelectListing}
            onChat={handleChat}
            title="🔴 Live Surplus Food from Restaurants"
            limit={8}
          />

          {/* Tips for customers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { icon: Clock, title: 'Act fast', desc: 'Surplus food has limited availability — listings expire when food passes its window', color: 'text-orange-500' },
              { icon: Star, title: 'Check risk level', desc: 'AI-assessed safety rating on each listing — always inspect your food on receipt', color: 'text-yellow-500' },
              { icon: MapPin, title: 'Check distance', desc: 'Use the map view in marketplace to find the nearest restaurant to you', color: 'text-blue-500' },
            ].map(t => (
              <div key={t.title} className="bg-white rounded-xl border border-gray-100 p-4">
                <t.icon className={`w-5 h-5 ${t.color} mb-2`} />
                <p className="font-semibold text-gray-800 text-sm">{t.title}</p>
                <p className="text-xs text-gray-500 mt-1">{t.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── Right sidebar ── */}
        <div className="space-y-4">
          {/* Buy panel */}
          {buyTarget && (
            <div className="bg-white rounded-2xl shadow-sm border border-purple-100 p-5">
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-semibold text-gray-900 leading-tight">{buyTarget.foodName}</h3>
                <UrgencyBadge level={buyTarget.urgency} size="xs" />
              </div>
              <p className="text-sm font-medium text-gray-600 mb-3">
                {buyTarget.donorId?.organization || buyTarget.donorId?.name}
              </p>

              <div className="flex flex-wrap gap-1.5 mb-3">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${foodTypeColors[buyTarget.foodType] || 'bg-gray-100 text-gray-600'}`}>
                  {buyTarget.foodType}
                </span>
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                  {buyTarget.quantity} {buyTarget.unit} left
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  buyTarget.riskLevel === 'LOW' ? 'bg-green-50 text-green-700' :
                  buyTarget.riskLevel === 'MODERATE' ? 'bg-yellow-50 text-yellow-700' : 'bg-red-50 text-red-700'}`}>
                  Risk: {buyTarget.riskLevel || 'LOW'}
                </span>
              </div>

              {/* Map */}
              {mapMarkers.length > 0 && (
                <MapView markers={mapMarkers} center={[mapMarkers[0].lat, mapMarkers[0].lng]}
                  zoom={13} height="150px" className="mb-3" />
              )}

              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="text-2xl font-bold text-purple-700">₹{buyTarget.pricePerServing}</span>
                  <span className="text-xs text-gray-400">/serving</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-500">Qty:</label>
                  <input
                    type="number" min="1" max={buyTarget.quantity}
                    className="w-16 border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-purple-400"
                    value={buyQty}
                    onChange={e => setBuyQty(Math.max(1, Math.min(buyTarget.quantity, Number(e.target.value))))}
                  />
                </div>
              </div>

              <div className="flex justify-between text-xs text-gray-400 mb-4">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{timeLeft(buyTarget.availableUntil)}</span>
                <span>Total: <strong className="text-gray-900 text-sm">₹{(buyTarget.pricePerServing * buyQty).toFixed(0)}</strong></span>
              </div>

              {/* Worst case: sold out check */}
              {buyTarget.quantity < 1 ? (
                <div className="w-full bg-gray-100 text-gray-500 py-2.5 rounded-xl text-sm text-center mb-2">
                  Sold Out
                </div>
              ) : (
                <button onClick={handleBuy} disabled={buying}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60 mb-2 shadow-sm">
                  {buying
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Processing…</>
                    : <><ShoppingBag className="w-4 h-4" />Buy Now · ₹{(buyTarget.pricePerServing * buyQty).toFixed(0)}</>}
                </button>
              )}

              <button onClick={() => handleChat(buyTarget)}
                className="w-full border border-gray-200 text-gray-600 hover:bg-gray-50 py-2 rounded-xl text-sm transition mb-1">
                Ask Restaurant a Question
              </button>
              <button onClick={() => setBuyTarget(null)}
                className="w-full text-xs text-gray-400 hover:text-gray-600 py-1">
                Cancel
              </button>
              <p className="text-center text-xs text-gray-400 mt-1">Inspect food on receipt · Safety rating is advisory only</p>
            </div>
          )}

          {/* Recent orders */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Recent Orders</h2>
              <div className="flex items-center gap-2">
                <button onClick={fetchOrders} className="p-1 text-gray-400 hover:text-gray-600">
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <Link to="/customer/orders" className="text-xs text-purple-600 hover:underline">View all</Link>
              </div>
            </div>
            {loading ? (
              <div className="p-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-gray-200" /></div>
            ) : recentOrders.length === 0 ? (
              <div className="p-6 text-center text-gray-400 text-sm">
                <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-gray-200" />
                No orders yet — pick something from the live feed!
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {recentOrders.map(o => (
                  <div key={o._id} className="px-5 py-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{o.foodId?.foodName || o.foodName}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${orderStatusColors[o.status] || 'bg-gray-100 text-gray-600'}`}>
                          {o.status}
                        </span>
                        <span className="text-xs text-gray-400">{o.quantity} servings</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-purple-700">₹{o.amount}</p>
                      {o.status === 'COMPLETED' && (
                        <p className="text-xs text-green-500 flex items-center gap-0.5 justify-end">
                          <CheckCircle className="w-3 h-3" /> Paid
                        </p>
                      )}
                      {o.status === 'CANCELLED' && (
                        <p className="text-xs text-red-500 flex items-center gap-0.5 justify-end">
                          <XCircle className="w-3 h-3" /> Cancelled
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Worst-case guidance */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 text-sm mb-3">Ordering tips</h3>
            <ul className="space-y-2 text-xs text-gray-600">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />
                <span>Check <strong>time remaining</strong> — food expires soon after its availability window</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />
                <span>Check <strong>risk level</strong> — LOW = safest, HIGHER = inspect carefully on arrival</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-orange-500 mt-0.5 shrink-0" />
                <span>If an item sells out at checkout, go to <Link to="/marketplace" className="text-purple-600 underline">Marketplace</Link> for more options</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-orange-500 mt-0.5 shrink-0" />
                <span>Order cancelled? The restaurant may have used the food — check for similar items nearby</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {chat && (
        <ChatWindow recipientId={chat.id} recipientName={chat.name} recipientRole={chat.role} onClose={() => setChat(null)} />
      )}
    </div>
  );
}
