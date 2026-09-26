/**
 * RECEIVER = NGO / Food Bank / Community Kitchen
 * They take FREE donated food from restaurants/hotels and distribute
 * it to people in need (homeless, disaster relief, shelters, etc.)
 *
 * Worst cases: match rejected, donor cancels, delivery fails,
 * food arrives late/unsafe, need more than available, AI down.
 */
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import UrgencyBadge from '../../components/UrgencyBadge';
import AICard from '../../components/AICard';
import LiveFoodFeed from '../../components/LiveFoodFeed';
import ChatWindow from '../../components/ChatWindow';
import MapView from '../../components/MapView';
import {
  Plus, ClipboardList, CheckCircle, Star, MapPin, Package,
  Loader2, AlertTriangle, Users, RefreshCw, XCircle, PhoneCall
} from 'lucide-react';

const reqStatusColors = {
  PENDING:   'bg-yellow-100 text-yellow-800',
  MATCHED:   'bg-blue-100 text-blue-800',
  ACCEPTED:  'bg-indigo-100 text-indigo-800',
  FULFILLED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-700',
};

export default function ReceiverDashboard() {
  const { user } = useAuth();
  const [requests, setRequests]   = useState([]);
  const [matches, setMatches]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [accepting, setAccepting] = useState('');
  const [msg, setMsg]             = useState({ text: '', type: 'success' });
  const [chat, setChat]           = useState(null);
  const [selectedListing, setSelectedListing] = useState(null);
  const [mapMarkers, setMapMarkers]           = useState([]);

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      api.get('/requests/my'),
      api.get('/requests/matches'),
    ]).then(([r1, r2]) => {
      setRequests(r1.data.requests || []);
      setMatches(r2.data.matches  || []);
    }).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const showMsg = (text, type = 'success') => setMsg({ text, type });

  const acceptMatch = async (matchId) => {
    setAccepting(matchId);
    try {
      await api.post(`/requests/matches/${matchId}/accept`);
      showMsg('Match accepted! A delivery partner will be assigned shortly.');
      setMatches(m => m.filter(x => x._id !== matchId));
      fetchData();
    } catch (err) {
      showMsg(err.response?.data?.error || 'Failed to accept match.', 'error');
    } finally { setAccepting(''); }
  };

  const rejectMatch = async (matchId, reason = '') => {
    try {
      await api.post(`/requests/matches/${matchId}/reject`, { reason });
      setMatches(m => m.filter(x => x._id !== matchId));
      showMsg('Match rejected. AI will look for another option.');
    } catch {}
  };

  const handleSelectFromFeed = (listing) => {
    setSelectedListing(listing);
    const markers = [];
    if (listing.latitude && listing.longitude)
      markers.push({ lat: listing.latitude, lng: listing.longitude, label: listing.foodName,
        popup: listing.donorId?.organization || listing.donorId?.name,
        color: listing.urgency === 'CRITICAL' ? 'red' : listing.urgency === 'URGENT' ? 'orange' : 'green' });
    if (user?.location?.lat)
      markers.push({ lat: user.location.lat, lng: user.location.lng, label: 'Your Location', color: 'blue' });
    setMapMarkers(markers);
  };

  const handleChatWithDonor = (listing) => {
    if (!listing?.donorId) return;
    setChat({ id: listing.donorId._id || listing.donorId,
      name: listing.donorId.organization || listing.donorId.name || 'Donor', role: 'DONOR' });
  };

  const pending   = requests.filter(r => r.status === 'PENDING').length;
  const matched   = requests.filter(r => ['MATCHED','ACCEPTED'].includes(r.status)).length;
  const fulfilled = requests.filter(r => r.status === 'FULFILLED').length;
  const cancelled = requests.filter(r => r.status === 'CANCELLED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* ── Header ── */}
      <div className="flex items-start justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{user?.organization || user?.name}</h1>
          <p className="text-gray-500 mt-1">NGO / Food Bank — Receiver Dashboard</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchData} className="flex items-center gap-1.5 border border-gray-200 text-gray-600 hover:bg-gray-50 px-3 py-2 rounded-lg text-sm transition">
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <Link to="/receiver/request"
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition shadow-sm">
            <Plus className="w-4 h-4" /> Request Food
          </Link>
        </div>
      </div>

      {/* ── Alert messages ── */}
      {msg.text && (
        <div className={`mb-5 p-3.5 rounded-xl text-sm flex items-start gap-2 ${
          msg.type === 'error' ? 'bg-red-50 border border-red-200 text-red-800' : 'bg-green-50 border border-green-200 text-green-800'}`}>
          <span>{msg.type === 'error' ? '⚠' : '✓'}</span>
          <span className="flex-1">{msg.text}</span>
          <button onClick={() => setMsg({ text: '' })} className="text-inherit opacity-50 hover:opacity-100">×</button>
        </div>
      )}

      {/* Worst-case: cancelled requests */}
      {cancelled > 0 && (
        <div className="mb-5 bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-red-900 text-sm">{cancelled} request{cancelled > 1 ? 's' : ''} cancelled or unfulfilled</p>
            <p className="text-xs text-red-700 mt-0.5">
              Post a new request or browse the live donation feed below. If urgent, contact the admin or call a donor directly.
            </p>
          </div>
        </div>
      )}

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <StatCard icon={ClipboardList} label="Pending"   value={pending}   color="orange" />
        <StatCard icon={Star}          label="Matched"   value={matched}   color="blue"   />
        <StatCard icon={CheckCircle}   label="Fulfilled" value={fulfilled} color="green"  />
        <StatCard icon={Users}         label="Total"     value={requests.length} color="purple" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* ── Left: Live feed + matches + requests ── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Live FREE donation feed */}
          <LiveFoodFeed
            mode="receiver"
            onSelect={handleSelectFromFeed}
            onChat={handleChatWithDonor}
            title="🎁 Live Free Donations from Restaurants"
            limit={6}
          />

          {/* AI Recommended Matches */}
          {matches.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-blue-50 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
                <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                  🤖 AI Recommended Matches
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">{matches.length} pending</span>
                </h2>
                <p className="text-xs text-gray-400">Accept or reject each match</p>
              </div>
              <div className="divide-y divide-gray-50">
                {matches.map(m => (
                  <div key={m._id} className="p-5">
                    <div className="flex items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-2">
                          <span className="font-semibold text-gray-900">{m.foodId?.foodName || 'Food Item'}</span>
                          <UrgencyBadge level={m.foodId?.urgency || 'NORMAL'} />
                          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-medium">
                            Match score: {m.score}/100
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-sm text-gray-500 mb-1 flex-wrap">
                          <span>{m.foodId?.quantity} {m.foodId?.unit}</span>
                          <span>·</span>
                          <span>{m.foodId?.foodType}</span>
                          {m.factors?.distanceKm !== undefined && (
                            <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{m.factors.distanceKm}km away</span>
                          )}
                        </div>
                        {m.reason && (
                          <div className="mt-2">
                            <AICard title="Why this match?" content={m.reason} type="info" aiUsed />
                          </div>
                        )}
                        {m.warnings?.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {m.warnings.map((w, i) => (
                              <p key={i} className="text-xs text-orange-600 flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" /> {w}
                              </p>
                            ))}
                          </div>
                        )}
                        {/* Safety level */}
                        {m.foodId?.riskLevel && (
                          <p className={`text-xs mt-1 font-medium ${
                            m.foodId.riskLevel === 'LOW' ? 'text-green-600' :
                            m.foodId.riskLevel === 'MODERATE' ? 'text-yellow-600' : 'text-red-600'}`}>
                            Safety risk: {m.foodId.riskLevel} — always inspect food on arrival
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-2 shrink-0">
                        <button onClick={() => acceptMatch(m._id)} disabled={accepting === m._id}
                          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-60 flex items-center gap-1.5">
                          {accepting === m._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                          Accept
                        </button>
                        <button onClick={() => rejectMatch(m._id)}
                          className="border border-gray-200 text-gray-600 hover:bg-gray-50 px-4 py-2 rounded-lg text-sm transition">
                          Reject
                        </button>
                        {m.foodId?.donorId && (
                          <button onClick={() => handleChatWithDonor(m.foodId)}
                            className="border border-blue-200 text-blue-600 hover:bg-blue-50 px-4 py-2 rounded-lg text-sm transition">
                            Chat donor
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* My Requests list */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">My Requests</h2>
              <Link to="/receiver/request" className="text-xs text-blue-600 hover:underline">+ New request</Link>
            </div>
            {loading ? (
              <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>
            ) : requests.length === 0 ? (
              <div className="p-14 text-center">
                <ClipboardList className="w-14 h-14 text-gray-200 mx-auto mb-4" />
                <p className="font-medium text-gray-700 mb-1">No requests yet</p>
                <p className="text-sm text-gray-400 mb-5">Post a request — AI will find matching donors for you.</p>
                <Link to="/receiver/request" className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold">Make a request</Link>
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {requests.map(r => (
                  <div key={r._id} className="px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="font-medium text-gray-900">{r.foodType} food</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${reqStatusColors[r.status] || 'bg-gray-100 text-gray-600'}`}>
                            {r.status}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500">{r.quantity} {r.unit} · for {r.beneficiaries} people</p>
                        {r.specialRequirements && (
                          <p className="text-xs text-gray-400 mt-0.5">Note: {r.specialRequirements}</p>
                        )}
                        <p className="text-xs text-gray-400 mt-0.5">
                          Needed by {new Date(r.requiredBefore).toLocaleString()}
                        </p>
                      </div>
                      {r.status === 'PENDING' && (
                        <span className="text-xs text-yellow-600 bg-yellow-50 px-2 py-1 rounded-lg shrink-0">
                          Waiting for match
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Right sidebar ── */}
        <div className="space-y-4">
          {/* Selected listing detail */}
          {selectedListing ? (
            <div className="bg-white rounded-2xl shadow-sm border border-blue-100 p-5">
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-semibold text-gray-900">{selectedListing.foodName}</h3>
                <UrgencyBadge level={selectedListing.urgency} size="xs" />
              </div>
              <p className="text-sm text-gray-600 font-medium mb-3">
                {selectedListing.donorId?.organization || selectedListing.donorId?.name}
              </p>
              <div className="space-y-1.5 text-sm mb-4">
                <div className="flex justify-between">
                  <span className="text-gray-400">Quantity</span>
                  <span className="font-medium">{selectedListing.quantity} {selectedListing.unit}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Type</span>
                  <span className="font-medium">{selectedListing.foodType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Storage</span>
                  <span className="font-medium">{selectedListing.storageType?.replace('_',' ')}</span>
                </div>
                {selectedListing.location && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">Location</span>
                    <span className="font-medium text-right max-w-[140px]">{selectedListing.location}</span>
                  </div>
                )}
                {selectedListing.notes && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">Notes</span>
                    <span className="font-medium text-right max-w-[140px] text-xs">{selectedListing.notes}</span>
                  </div>
                )}
              </div>

              {mapMarkers.length > 0 && (
                <MapView markers={mapMarkers} center={[mapMarkers[0].lat, mapMarkers[0].lng]} zoom={13} height="160px" className="mb-3" />
              )}

              <button onClick={() => handleChatWithDonor(selectedListing)}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold transition mb-2">
                Chat with Donor
              </button>
              <Link to="/receiver/request"
                className="block text-center w-full border border-blue-200 text-blue-600 hover:bg-blue-50 py-2 rounded-xl text-sm font-medium transition mb-2">
                Request This Food
              </Link>
              <button onClick={() => setSelectedListing(null)}
                className="w-full text-xs text-gray-400 hover:text-gray-600 py-1">
                Clear selection
              </button>
            </div>
          ) : (
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 text-center">
              <Package className="w-10 h-10 text-blue-200 mx-auto mb-2" />
              <p className="text-sm font-medium text-blue-700">Select a donation from the feed</p>
              <p className="text-xs text-blue-400 mt-1">See donor location and chat before requesting</p>
            </div>
          )}

          {/* Worst-case guide */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 text-sm mb-3">If things go wrong</h3>
            <ul className="space-y-2 text-xs text-gray-600">
              <li className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-orange-500 mt-0.5 shrink-0" />
                <span><strong>No matches found:</strong> Broaden food type to ANY, increase quantity tolerance, or submit a new request with a later deadline.</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-orange-500 mt-0.5 shrink-0" />
                <span><strong>Donor cancels:</strong> Your request stays active — AI will re-match with another donor automatically.</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-orange-500 mt-0.5 shrink-0" />
                <span><strong>Food unsafe on arrival:</strong> Reject delivery and report via AI Chat. Never distribute food that fails your visual inspection.</span>
              </li>
              <li className="flex items-start gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-blue-500 mt-0.5 shrink-0" />
                <span><strong>Emergency:</strong> Use chat to contact the donor directly for faster coordination.</span>
              </li>
            </ul>
          </div>

          {/* Post request CTA */}
          <div className="bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl p-5 text-white">
            <h3 className="font-semibold mb-1">Need food urgently?</h3>
            <p className="text-sm text-blue-100 mb-3">Post a request and AI matches you with available donors in real time.</p>
            <Link to="/receiver/request"
              className="block bg-white text-blue-700 hover:bg-blue-50 text-center py-2 rounded-lg text-sm font-semibold transition">
              Post a Food Request
            </Link>
          </div>
        </div>
      </div>

      {chat && (
        <ChatWindow recipientId={chat.id} recipientName={chat.name} recipientRole={chat.role} onClose={() => setChat(null)} />
      )}
    </div>
  );
}
