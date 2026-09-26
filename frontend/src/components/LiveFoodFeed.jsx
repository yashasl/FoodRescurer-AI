import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import UrgencyBadge from './UrgencyBadge';
import { Zap, MapPin, Clock, RefreshCw, ShoppingBag, Gift, Radio } from 'lucide-react';

const foodTypeColors = {
  VEG:     'bg-green-100 text-green-800',
  NON_VEG: 'bg-red-100 text-red-800',
  VEGAN:   'bg-teal-100 text-teal-800',
  MIXED:   'bg-purple-100 text-purple-800',
};

function timeLeft(until) {
  const mins = (new Date(until) - Date.now()) / 60000;
  if (mins < 0) return 'Expired';
  if (mins < 60) return `${Math.round(mins)}m left`;
  return `${Math.round(mins / 60)}h left`;
}

/**
 * LiveFoodFeed
 * mode: 'customer' → sale listings  |  'receiver' → free donation listings
 * onSelect(listing), onChat(listing)
 * Refreshes every 20s + instantly on socket events: order:placed, listing:new
 */
export default function LiveFoodFeed({ mode = 'customer', onSelect, onChat, title, limit = 8 }) {
  const { socket } = useAuth();
  const [listings, setListings]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [newIds, setNewIds]         = useState(new Set());
  const [liveIndicator, setLiveIndicator] = useState(false); // flash when socket triggers
  const prevIdsRef = useRef(new Set());

  const endpoint = mode === 'customer' ? '/food/live-suggestions' : '/food/donation-feed';

  const fetchFeed = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get(endpoint, { params: { limit } });
      const fresh = res.data.listings || [];

      // Detect genuinely new listings vs previous fetch
      const freshIds = new Set(fresh.map(l => l._id));
      const addedIds = new Set([...freshIds].filter(id => !prevIdsRef.current.has(id)));
      prevIdsRef.current = freshIds;

      if (addedIds.size > 0) {
        setNewIds(addedIds);
        setTimeout(() => setNewIds(new Set()), 3500);
      }

      setListings(fresh);
      setLastRefresh(new Date());
    } catch {
      // silent — keep previous data
    } finally {
      setLoading(false);
    }
  }, [endpoint, limit]);

  // Initial load + 20s polling
  useEffect(() => {
    fetchFeed();
    const interval = setInterval(() => fetchFeed(true), 20000);
    return () => clearInterval(interval);
  }, [fetchFeed]);

  // Socket: refresh instantly when a new order is placed or listing added
  useEffect(() => {
    if (!socket) return;

    const triggerRefresh = () => {
      // Flash the live indicator
      setLiveIndicator(true);
      setTimeout(() => setLiveIndicator(false), 1200);
      fetchFeed(true);
    };

    // order:placed → customer feed loses a sold listing, receiver feed gains nothing
    // but customer feed needs to remove sold-out items live
    socket.on('order:placed', triggerRefresh);
    // delivery:accepted doesn't affect listings
    // listing:new would be nice — backend can emit this when donor posts food
    socket.on('listing:new', triggerRefresh);

    return () => {
      socket.off('order:placed', triggerRefresh);
      socket.off('listing:new', triggerRefresh);
    };
  }, [socket, fetchFeed]);

  const feedTitle = title || (mode === 'customer' ? '🔴 Live Surplus Food' : '🎁 Live Donation Feed');

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-yellow-500" />
          <h2 className="font-semibold text-gray-900">{feedTitle}</h2>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium transition-all duration-300 ${
            liveIndicator ? 'bg-green-500 text-white scale-110' : 'bg-red-100 text-red-700 animate-pulse'
          }`}>
            LIVE
          </span>
        </div>
        <div className="flex items-center gap-2">
          {lastRefresh && (
            <span className="text-xs text-gray-400">
              {lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <button onClick={() => fetchFeed(true)}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition" title="Refresh">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Feed */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-28 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      ) : listings.length === 0 ? (
        <div className="py-10 text-center text-gray-400">
          {mode === 'customer'
            ? <ShoppingBag className="w-10 h-10 mx-auto mb-2 text-gray-200" />
            : <Gift className="w-10 h-10 mx-auto mb-2 text-gray-200" />}
          <p>No {mode === 'customer' ? 'surplus food' : 'donations'} available right now.</p>
          <p className="text-sm mt-1">Auto-refreshes every 20 seconds.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-4">
          {listings.map(l => (
            <div
              key={l._id}
              className={`rounded-xl border p-4 transition-all duration-300 ${
                newIds.has(l._id)
                  ? 'border-green-300 bg-green-50 shadow-md ring-1 ring-green-300'
                  : 'border-gray-100 hover:border-gray-200 hover:shadow-sm'
              }`}
            >
              {newIds.has(l._id) && (
                <div className="flex items-center gap-1 mb-2">
                  <Radio className="w-3 h-3 text-green-500 animate-pulse" />
                  <span className="text-xs text-green-600 font-semibold">Just posted</span>
                </div>
              )}

              {/* Urgency bar */}
              <div className={`h-1 rounded-full mb-3 ${
                l.urgency === 'CRITICAL' ? 'bg-red-500' : l.urgency === 'URGENT' ? 'bg-orange-400' : 'bg-green-400'
              }`} />

              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 text-sm truncate">{l.foodName}</p>
                  <p className="text-xs text-gray-500 truncate">{l.donorId?.organization || l.donorId?.name}</p>
                </div>
                <UrgencyBadge level={l.urgency} size="xs" />
              </div>

              <div className="flex flex-wrap gap-1.5 mb-3">
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${foodTypeColors[l.foodType] || 'bg-gray-100'}`}>
                  {l.foodType}
                </span>
                <span className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full">
                  {l.quantity} {l.unit}
                </span>
                {mode === 'customer' && l.pricePerServing > 0 && (
                  <span className="text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full font-semibold">
                    ₹{l.pricePerServing}/serving
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 text-xs text-gray-400 mb-3">
                {l.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {l.location}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {timeLeft(l.availableUntil)}
                </span>
              </div>

              <div className="flex gap-2">
                {onSelect && (
                  <button
                    onClick={() => onSelect(l)}
                    className={`flex-1 text-xs font-semibold py-2 rounded-lg transition ${
                      mode === 'customer'
                        ? 'bg-purple-600 hover:bg-purple-700 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {mode === 'customer' ? 'Buy Now' : 'Request This'}
                  </button>
                )}
                {onChat && l.donorId && (
                  <button
                    onClick={() => onChat(l)}
                    className="flex-1 text-xs font-medium py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition"
                  >
                    Chat Donor
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="px-5 py-2 border-t border-gray-50 text-xs text-gray-400 text-center">
        Auto-refreshes every 20s · Updates instantly on new bookings via live socket
      </div>
    </div>
  );
}
