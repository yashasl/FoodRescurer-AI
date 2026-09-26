import { useState, useEffect } from 'react';
import api from '../../api';
import UrgencyBadge from '../../components/UrgencyBadge';
import ChatWindow from '../../components/ChatWindow';
import MapView from '../../components/MapView';
import { ShoppingBag, MapPin, Clock, Loader2, Search, Map, Grid } from 'lucide-react';

const foodTypeColors = {
  VEG: 'bg-green-100 text-green-800',
  NON_VEG: 'bg-red-100 text-red-800',
  VEGAN: 'bg-teal-100 text-teal-800',
  MIXED: 'bg-purple-100 text-purple-800',
};

function timeLeft(until) {
  const mins = (new Date(until) - Date.now()) / 60000;
  if (mins < 0) return 'Expired';
  if (mins < 60) return `${Math.round(mins)}m left`;
  return `${Math.round(mins / 60)}h left`;
}

export default function Marketplace() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ foodType: 'ALL', maxPrice: '' });
  const [buying, setBuying] = useState('');
  const [buyQty, setBuyQty] = useState({});
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('success');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'
  const [chat, setChat] = useState(null);
  const [selectedOnMap, setSelectedOnMap] = useState(null);

  const fetchListings = () => {
    setLoading(true);
    const params = {};
    if (filter.foodType !== 'ALL') params.foodType = filter.foodType;
    if (filter.maxPrice) params.maxPrice = filter.maxPrice;
    api.get('/food/marketplace', { params })
      .then(r => setListings(r.data.listings || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchListings(); }, [filter]);

  const handleBuy = async (listing) => {
    const qty = buyQty[listing._id] || 1;
    setBuying(listing._id);
    try {
      await api.post('/orders', { foodId: listing._id, quantity: qty });
      setMsg(`🎉 Demo Payment Successful! ${qty} servings of ${listing.foodName} reserved.`);
      setMsgType('success');
      fetchListings();
    } catch (err) {
      setMsg(err.response?.data?.error || 'Purchase failed');
      setMsgType('error');
    } finally { setBuying(''); }
  };

  const handleChatDonor = (listing) => {
    if (!listing.donorId) return;
    setChat({
      id: listing.donorId._id || listing.donorId,
      name: listing.donorId.organization || listing.donorId.name || 'Donor',
      role: 'DONOR',
    });
  };

  const filtered = listings.filter(l =>
    !search || l.foodName.toLowerCase().includes(search.toLowerCase()) ||
    l.donorId?.organization?.toLowerCase().includes(search.toLowerCase())
  );

  // Build Leaflet markers for map view
  const mapMarkers = filtered
    .filter(l => l.latitude && l.longitude)
    .map(l => ({
      lat: l.latitude,
      lng: l.longitude,
      label: l.foodName,
      popup: `${l.donorId?.organization || l.donorId?.name} · ₹${l.pricePerServing}/serving · ${l.quantity} ${l.unit}`,
      color: l.urgency === 'CRITICAL' ? 'red' : l.urgency === 'URGENT' ? 'orange' : 'green',
      _listing: l,
    }));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Surplus Food Marketplace</h1>
        <p className="text-gray-500 mt-1">Buy fresh surplus food at discounted prices — reduce waste, save money.</p>
      </div>

      {msg && (
        <div className={`mb-4 p-4 rounded-xl text-sm font-medium ${
          msgType === 'success' ? 'bg-green-50 border border-green-200 text-green-800' : 'bg-red-50 border border-red-200 text-red-700'
        }`}>
          {msg}
          <button className="ml-3 underline" onClick={() => setMsg('')}>Dismiss</button>
        </div>
      )}

      {/* Filters + view toggle */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mb-6 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
          <input
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            placeholder="Search food or restaurant…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
          value={filter.foodType}
          onChange={e => setFilter(f => ({ ...f, foodType: e.target.value }))}
        >
          <option value="ALL">All Types</option>
          <option value="VEG">Vegetarian</option>
          <option value="NON_VEG">Non-Veg</option>
          <option value="VEGAN">Vegan</option>
          <option value="MIXED">Mixed</option>
        </select>
        <input
          type="number"
          placeholder="Max ₹/serving"
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-36 focus:outline-none focus:ring-2 focus:ring-purple-400"
          value={filter.maxPrice}
          onChange={e => setFilter(f => ({ ...f, maxPrice: e.target.value }))}
        />
        {/* View toggle */}
        <div className="flex rounded-lg border border-gray-200 overflow-hidden ml-auto">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-1.5 px-3 py-2 text-sm transition ${viewMode === 'grid' ? 'bg-purple-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <Grid className="w-4 h-4" /> Grid
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`flex items-center gap-1.5 px-3 py-2 text-sm transition ${viewMode === 'map' ? 'bg-purple-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            <Map className="w-4 h-4" /> Map
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <ShoppingBag className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No surplus food available right now.</p>
          <p className="text-gray-400 text-sm mt-1">Check back soon — new listings appear regularly.</p>
        </div>
      ) : viewMode === 'map' ? (
        /* ── MAP VIEW ── */
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <MapView
                markers={mapMarkers}
                center={mapMarkers[0] ? [mapMarkers[0].lat, mapMarkers[0].lng] : [12.9716, 77.5946]}
                zoom={13}
                height="520px"
              />
            <p className="text-xs text-gray-400 mt-2 text-center">Click a marker to see listing details</p>
          </div>
          <div className="space-y-3 overflow-y-auto" style={{ maxHeight: '540px' }}>
            <p className="text-sm font-medium text-gray-500">{filtered.length} listings near you</p>
            {filtered.map(l => (
              <div
                key={l._id}
                className={`bg-white rounded-xl border p-4 cursor-pointer transition ${
                  selectedOnMap === l._id ? 'border-purple-300 shadow-md' : 'border-gray-100 hover:border-gray-200'
                }`}
                onClick={() => setSelectedOnMap(l._id === selectedOnMap ? null : l._id)}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">{l.foodName}</p>
                    <p className="text-xs text-gray-500">{l.donorId?.organization || l.donorId?.name}</p>
                  </div>
                  <UrgencyBadge level={l.urgency} size="xs" />
                </div>
                <div className="flex gap-1.5 flex-wrap mb-2">
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${foodTypeColors[l.foodType] || 'bg-gray-100'}`}>{l.foodType}</span>
                  <span className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full">{l.quantity} {l.unit}</span>
                  <span className="text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full font-semibold">₹{l.pricePerServing}/serving</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{timeLeft(l.availableUntil)}</span>
                  {l.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{l.location}</span>}
                </div>
                {selectedOnMap === l._id && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="number" min="1" max={l.quantity}
                        className="w-16 border border-gray-200 rounded-lg px-2 py-1 text-sm text-center focus:outline-none"
                        value={buyQty[l._id] || 1}
                        onChange={e => setBuyQty(q => ({ ...q, [l._id]: Number(e.target.value) }))}
                      />
                      <button
                        onClick={() => handleBuy(l)}
                        disabled={buying === l._id}
                        className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-1.5 rounded-lg text-xs font-medium transition disabled:opacity-60"
                      >
                        {buying === l._id ? 'Processing…' : `Buy · ₹${(l.pricePerServing * (buyQty[l._id] || 1)).toFixed(0)}`}
                      </button>
                    </div>
                    <button onClick={() => handleChatDonor(l)} className="w-full border border-gray-200 text-gray-600 hover:bg-gray-50 py-1.5 rounded-lg text-xs transition">
                      Chat with Donor
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* ── GRID VIEW ── */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(l => (
            <div key={l._id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition">
              <div className={`h-2 ${l.urgency === 'CRITICAL' ? 'bg-red-500' : l.urgency === 'URGENT' ? 'bg-orange-400' : 'bg-green-400'}`} />
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900 text-base leading-tight">{l.foodName}</h3>
                    <p className="text-sm text-gray-500 mt-0.5">{l.donorId?.organization || l.donorId?.name}</p>
                  </div>
                  <UrgencyBadge level={l.urgency} size="xs" />
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${foodTypeColors[l.foodType] || 'bg-gray-100 text-gray-600'}`}>{l.foodType}</span>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{l.quantity} {l.unit} left</span>
                </div>

                <div className="flex items-center gap-3 text-xs text-gray-400 mb-4">
                  {l.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />{l.location}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />{timeLeft(l.availableUntil)}
                  </span>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <div>
                    <span className="text-2xl font-bold text-purple-700">₹{l.pricePerServing}</span>
                    <span className="text-xs text-gray-400">/serving</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-gray-500">Qty:</label>
                    <input
                      type="number" min="1" max={l.quantity}
                      className="w-16 border border-gray-200 rounded-lg px-2 py-1 text-sm text-center focus:outline-none focus:ring-2 focus:ring-purple-400"
                      value={buyQty[l._id] || 1}
                      onChange={e => setBuyQty(q => ({ ...q, [l._id]: Number(e.target.value) }))}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                  <span>Total: <strong className="text-gray-900">₹{(l.pricePerServing * (buyQty[l._id] || 1)).toFixed(0)}</strong></span>
                  <span className={`px-2 py-0.5 rounded-full ${
                    l.riskLevel === 'LOW' ? 'bg-green-50 text-green-700' :
                    l.riskLevel === 'MODERATE' ? 'bg-yellow-50 text-yellow-700' :
                    'bg-red-50 text-red-700'}`}>
                    Risk: {l.riskLevel}
                  </span>
                </div>

                <button
                  onClick={() => handleBuy(l)}
                  disabled={buying === l._id}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition disabled:opacity-60 mb-2"
                >
                  {buying === l._id ? <><Loader2 className="w-4 h-4 animate-spin" />Processing…</> : <><ShoppingBag className="w-4 h-4" />Buy Now</>}
                </button>
                <button
                  onClick={() => handleChatDonor(l)}
                  className="w-full border border-gray-200 text-gray-600 hover:bg-gray-50 py-2 rounded-xl text-sm transition"
                >
                  Chat with Donor
                </button>
                <p className="text-center text-xs text-gray-400 mt-2">Demo payment — no real transaction</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {chat && (
        <ChatWindow
          recipientId={chat.id}
          recipientName={chat.name}
          recipientRole={chat.role}
          onClose={() => setChat(null)}
        />
      )}
    </div>
  );
}
