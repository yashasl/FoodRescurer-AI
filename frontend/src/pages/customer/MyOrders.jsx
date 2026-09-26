import { useState, useEffect } from 'react';
import api from '../../api';
import { ShoppingBag, CheckCircle, Clock } from 'lucide-react';

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/orders/my')
      .then(r => setOrders(r.data.orders || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600" /></div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Orders</h1>

      {orders.length === 0 ? (
        <div className="text-center py-16">
          <ShoppingBag className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <p className="text-gray-500">No orders yet. Head to the marketplace!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(o => (
            <div key={o._id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900">{o.foodId?.foodName || o.foodName || 'Food Item'}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      o.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                      o.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-600'}`}>{o.status}</span>
                  </div>
                  <p className="text-sm text-gray-500">{o.donorId?.organization || o.donorId?.name} · {o.quantity} servings</p>
                  <p className="text-xs text-gray-400 mt-1">{new Date(o.createdAt).toLocaleString()}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xl font-bold text-purple-700">₹{o.amount}</p>
                  <p className="text-xs text-green-600 flex items-center gap-1 justify-end mt-1">
                    <CheckCircle className="w-3 h-3" /> Demo Payment
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
