import { useState, useEffect } from 'react';
import api from '../../api';
import { Users, Search } from 'lucide-react';

const roleColors = {
  DONOR: 'bg-green-100 text-green-800',
  RECEIVER: 'bg-blue-100 text-blue-800',
  CUSTOMER: 'bg-purple-100 text-purple-800',
  DELIVERY_PARTNER: 'bg-orange-100 text-orange-800',
  ADMIN: 'bg-red-100 text-red-800',
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  useEffect(() => {
    api.get('/admin/users')
      .then(r => setUsers(r.data.users || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = users.filter(u => {
    const matchSearch = !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">All Users</h1>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-48">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
          <input className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-400" placeholder="Search users…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400" value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
          <option value="ALL">All Roles</option>
          <option value="DONOR">Donor</option>
          <option value="RECEIVER">Receiver</option>
          <option value="CUSTOMER">Customer</option>
          <option value="DELIVERY_PARTNER">Delivery Partner</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-8 text-gray-400">Loading…</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-5 py-3 font-medium text-gray-500">Name</th>
                <th className="px-5 py-3 font-medium text-gray-500">Email</th>
                <th className="px-5 py-3 font-medium text-gray-500">Role</th>
                <th className="px-5 py-3 font-medium text-gray-500">Organization</th>
                <th className="px-5 py-3 font-medium text-gray-500">Reliability</th>
                <th className="px-5 py-3 font-medium text-gray-500">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(u => (
                <tr key={u._id} className="hover:bg-gray-50 transition">
                  <td className="px-5 py-3 font-medium text-gray-900">{u.name}</td>
                  <td className="px-5 py-3 text-gray-500">{u.email}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${roleColors[u.role] || 'bg-gray-100 text-gray-600'}`}>{u.role.replace('_', ' ')}</span>
                  </td>
                  <td className="px-5 py-3 text-gray-500">{u.organization || '—'}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-medium ${u.reliabilityScore >= 8 ? 'text-green-600' : u.reliabilityScore >= 6 ? 'text-orange-500' : 'text-red-500'}`}>
                      {u.reliabilityScore?.toFixed(1)}/10
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-400">{new Date(u.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <p className="text-center text-gray-400 py-8">No users found.</p>}
        </div>
      )}
    </div>
  );
}
