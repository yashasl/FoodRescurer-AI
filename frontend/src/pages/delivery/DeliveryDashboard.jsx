import { useState, useEffect, useCallback } from 'react';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import UrgencyBadge from '../../components/UrgencyBadge';
import ChatWindow from '../../components/ChatWindow';
import MapView from '../../components/MapView';
import { Truck, Package, CheckCircle, MapPin, Clock, Loader2, MessageCircle, Navigation } from 'lucide-react';

const nextStatus = { ACCEPTED: 'PICKED_UP', PICKED_UP: 'OUT_FOR_DELIVERY', OUT_FOR_DELIVERY: 'DELIVERED' };
const statusLabel = { ACCEPTED: 'Mark Picked Up', PICKED_UP: 'Out for Delivery', OUT_FOR_DELIVERY: 'Mark Delivered' };
const statusColors = {
  ACCEPTED: 'bg-blue-100 text-blue-800',
  PICKED_UP: 'bg-orange-100 text-orange-800',
  OUT_FOR_DELIVERY: 'bg-purple-100 text-purple-800',
  DELIVERED: 'bg-green-100 text-green-800',
};

export default function DeliveryDashboard() {
  const { user, socket } = useAuth();
  const [available, setAvailable] = useState([]);
  const [myDeliveries, setMyDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState('');
  const [msg, setMsg] = useState('');
  const [chat, setChat] = useState(null);
  const [activeMapDelivery, setActiveMapDelivery] = useState(null);

  const fetchData = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    Promise.all([
      api.get('/delivery/available'),
      api.get('/delivery/my'),
    ]).then(([a, m]) => {
      setAvailable(a.data.jobs || []);
      setMyDeliveries(m.data.deliveries || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Real-time: refresh when any delivery is accepted or status changes
  useEffect(() => {
    if (!socket) return;
    const onAccepted = () => fetchData(true);
    const onStatus   = () => fetchData(true);
    socket.on('delivery:accepted',    onAccepted);
    socket.on('delivery:statusUpdate', onStatus);
    // Also refresh when a new order is placed (new job appears)
    socket.on('order:placed', onAccepted);
    return () => {
      socket.off('delivery:accepted',    onAccepted);
      socket.off('delivery:statusUpdate', onStatus);
      socket.off('order:placed', onAccepted);
    };
  }, [socket, fetchData]);

  const acceptJob = async (id) => {
    setUpdating(id);
    // Optimistically remove from available list immediately
    setAvailable(prev => prev.filter(j => j._id !== id));
    try {
      const res = await api.post(`/delivery/${id}/accept`);
      setMsg('Job accepted! Head to pickup location.');
      // Add to myDeliveries immediately from response
      if (res.data.delivery) {
        setMyDeliveries(prev => [res.data.delivery, ...prev]);
      }
      fetchData(true); // sync with server
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to accept job';
      setMsg(errMsg);
      fetchData(true); // restore correct state
    }
    finally { setUpdating(''); }
  };

  const updateStatus = async (id, status) => {
    setUpdating(id);
    try {
      const res = await api.post(`/delivery/${id}/status`, { status });
      if (status === 'DELIVERED') setMsg('🎉 Delivery completed!');
      // Update in-place immediately
      if (res.data.delivery) {
        setMyDeliveries(prev => prev.map(d => d._id === id ? res.data.delivery : d));
      }
      fetchData(true);
    } catch { setMsg('Status update failed'); }
    finally { setUpdating(''); }
  };

  const buildMapMarkers = (d) => {
    const markers = [];
    if (d.pickupLat && d.pickupLng) {
      markers.push({ lat: d.pickupLat, lng: d.pickupLng, label: 'Pickup', popup: d.pickup || 'Donor location', color: 'green' });
    }
    if (d.dropLat && d.dropLng) {
      markers.push({ lat: d.dropLat, lng: d.dropLng, label: 'Drop', popup: d.drop || 'Receiver location', color: 'red' });
    }
    return markers;
  };

  const buildRoute = (d) => {
    if (d.pickupLat && d.pickupLng && d.dropLat && d.dropLng) {
      return [[d.pickupLat, d.pickupLng], [d.dropLat, d.dropLng]];
    }
    return [];
  };

  const openDonorChat = (d) => {
    const donor = d.donorId;
    if (!donor) return;
    setChat({ id: donor._id || donor, name: donor.organization || donor.name || 'Donor', role: 'DONOR' });
  };

  const openReceiverChat = (d) => {
    // Could be receiver (NGO) or customer
    const receiver = d.receiverId || d.customerId;
    if (!receiver) return;
    const isCustomer = !!d.customerId && !d.receiverId;
    setChat({
      id: receiver._id || receiver,
      name: receiver.organization || receiver.name || (isCustomer ? 'Customer' : 'Receiver'),
      role: isCustomer ? 'CUSTOMER' : 'RECEIVER',
    });
  };

  const active = myDeliveries.filter(d => !['DELIVERED', 'FAILED'].includes(d.status));
  const completed = myDeliveries.filter(d => d.status === 'DELIVERED').length;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Delivery Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome, {user?.name}</p>
      </div>

      {msg && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-800 text-sm rounded-lg">
          {msg}
          <button className="ml-2 underline" onClick={() => setMsg('')}>×</button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard icon={Package} label="Available Jobs" value={available.length} color="orange" />
        <StatCard icon={Truck} label="Active Deliveries" value={active.length} color="blue" />
        <StatCard icon={CheckCircle} label="Completed" value={completed} color="green" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Active deliveries */}
          {active.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Active Deliveries</h2>
              <div className="space-y-4">
                {active.map(d => (
                  <div key={d._id} className="bg-white rounded-xl shadow-sm border border-orange-100 p-5">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-gray-900">{d.foodId?.foodName || 'Food Delivery'}</h3>
                          <UrgencyBadge level={d.urgency || 'NORMAL'} />
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[d.status] || 'bg-gray-100 text-gray-600'}`}>{d.status}</span>
                        </div>
                        <div className="space-y-1 text-sm text-gray-500">
                          <div className="flex items-center gap-2">
                            <span className="w-16 text-xs font-medium text-gray-400 shrink-0">PICKUP</span>
                            <MapPin className="w-3 h-3 text-green-500 shrink-0" />
                            <span className="truncate">{d.pickup || d.donorId?.organization || 'Donor location'}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-16 text-xs font-medium text-gray-400 shrink-0">DROP</span>
                            <MapPin className="w-3 h-3 text-red-500 shrink-0" />
                            <span className="truncate">{d.drop || d.receiverId?.organization || 'Receiver location'}</span>
                          </div>
                        </div>
                        <div className="flex gap-3 mt-2 text-xs text-gray-400">
                          {d.distanceKm > 0 && <span>{d.distanceKm}km</span>}
                          {d.etaMinutes > 0 && <span><Clock className="w-3 h-3 inline mr-0.5" />{d.etaMinutes}min ETA</span>}
                          {d.foodId?.quantity && <span>{d.foodId.quantity} servings</span>}
                        </div>
                      </div>
                      {nextStatus[d.status] && (
                        <button
                          onClick={() => updateStatus(d._id, nextStatus[d.status])}
                          disabled={updating === d._id}
                          className="shrink-0 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition disabled:opacity-60 flex items-center gap-2"
                        >
                          {updating === d._id ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                          {statusLabel[d.status]}
                        </button>
                      )}
                    </div>

                    {/* Chat + Map buttons */}
                    <div className="flex gap-2 pt-3 border-t border-gray-50">
                      <button
                        onClick={() => { openDonorChat(d); setActiveMapDelivery(d); }}
                        className="flex-1 flex items-center justify-center gap-1.5 text-xs border border-gray-200 text-gray-600 hover:bg-gray-50 py-1.5 rounded-lg transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> Chat Donor
                      </button>
                      <button
                        onClick={() => { openReceiverChat(d); setActiveMapDelivery(d); }}
                        className="flex-1 flex items-center justify-center gap-1.5 text-xs border border-gray-200 text-gray-600 hover:bg-gray-50 py-1.5 rounded-lg transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> Chat Receiver
                      </button>
                      <button
                        onClick={() => setActiveMapDelivery(activeMapDelivery?._id === d._id ? null : d)}
                        className="flex-1 flex items-center justify-center gap-1.5 text-xs border border-blue-200 text-blue-600 hover:bg-blue-50 py-1.5 rounded-lg transition"
                      >
                        <Navigation className="w-3.5 h-3.5" /> Map
                      </button>
                    </div>

                    {/* Inline map */}
                    {activeMapDelivery?._id === d._id && (
                      <div className="mt-3">
                        <MapView
                          markers={buildMapMarkers(d)}
                          route={buildRoute(d)}
                          center={d.pickupLat ? [d.pickupLat, d.pickupLng] : [12.9716, 77.5946]}
                          zoom={12}
                          height="200px"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Available jobs */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Available Jobs</h2>
            {loading ? (
              <div className="text-center py-8 text-gray-400">Loading…</div>
            ) : available.length === 0 ? (
              <div className="bg-gray-50 rounded-xl p-8 text-center">
                <Truck className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500">No jobs available right now. Check back soon.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {available.map(j => (
                  <div key={j._id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-gray-900">{j.foodId?.foodName || 'Food Pickup'}</span>
                          <UrgencyBadge level={j.urgency || 'NORMAL'} size="xs" />
                        </div>
                        <div className="flex gap-2 text-xs text-gray-400 flex-wrap">
                          <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-green-500" />{j.pickup || 'Pickup'}</span>
                          <span>→</span>
                          <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-red-500" />{j.drop || 'Drop'}</span>
                        </div>
                        {j.etaMinutes > 0 && <p className="text-xs text-gray-400 mt-0.5">ETA: ~{j.etaMinutes} min · {j.distanceKm}km</p>}
                      </div>
                      <button
                        onClick={() => acceptJob(j._id)}
                        disabled={updating === j._id}
                        className="shrink-0 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition disabled:opacity-60"
                      >
                        {updating === j._id ? 'Accepting…' : 'Accept Job'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Completed deliveries */}
          {completed > 0 && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Completed Deliveries</h2>
              <div className="space-y-3">
                {myDeliveries.filter(d => d.status === 'DELIVERED').slice(0, 5).map(d => (
                  <div key={d._id} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center justify-between">
                    <div>
                      <span className="font-medium text-gray-800">{d.foodId?.foodName || 'Delivery'}</span>
                      <p className="text-xs text-gray-400">{d.completedAt ? new Date(d.completedAt).toLocaleString() : 'Completed'}</p>
                    </div>
                    <span className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full font-medium">✓ Delivered</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Route map overview */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Navigation className="w-4 h-4 text-orange-500" /> My Area Overview
            </h3>
            <MapView
              markers={[
                ...(active.flatMap(d => buildMapMarkers(d))),
                { lat: user?.location?.lat || 12.9716, lng: user?.location?.lng || 77.5946, label: 'You', popup: 'Your location', color: 'violet' },
              ]}
              center={[user?.location?.lat || 12.9716, user?.location?.lng || 77.5946]}
              zoom={12}
              height="280px"
            />
          </div>

          <div className="bg-orange-50 border border-orange-100 rounded-2xl p-5">
            <h3 className="font-semibold text-orange-900 mb-2">Quick Guide</h3>
            <ul className="space-y-1.5 text-sm text-orange-800">
              <li>• Accept a job → head to pickup</li>
              <li>• Mark "Picked Up" when you collect</li>
              <li>• Mark "Out for Delivery" en route</li>
              <li>• Mark "Delivered" to complete</li>
              <li>• Chat with donor/receiver anytime</li>
            </ul>
          </div>
        </div>
      </div>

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
