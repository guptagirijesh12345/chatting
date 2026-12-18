import React, { useEffect, useState } from 'react';
import { Search, ShieldBan, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import Avatar from '../../components/Avatar';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [genderFilter, setGenderFilter] = useState('all');
  const [search, setSearch] = useState('');

  const loadUsers = async () => {
    const params = new URLSearchParams();
    if (genderFilter !== 'all') params.set('gender', genderFilter);
    if (search.trim()) params.set('search', search.trim());
    const data = await apiRequest(`/api/admin/users?${params.toString()}`);
    setUsers(data.users || []);
  };

  useEffect(() => {
    loadUsers().catch(console.error);
  }, [genderFilter]);

  const toggleUser = async (id) => {
    await apiRequest(`/api/admin/users/${id}/toggle`, { method: 'PATCH' });
    await loadUsers();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Registered Users</h2>
        <p className="text-sm text-zinc-400">Manage Boy &amp; Girl accounts on the platform</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadUsers();
          }}
          className="relative flex-1"
        >
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by name, email, or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#12121D] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm"
          />
        </form>
        <div className="flex gap-2">
          {['all', 'boy', 'girl'].map((g) => (
            <button
              key={g}
              onClick={() => setGenderFilter(g)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold capitalize border ${
                genderFilter === g
                  ? 'bg-violet-600 border-violet-500 text-white'
                  : 'bg-[#12121D] border-white/10 text-zinc-400'
              }`}
            >
              {g === 'all' ? 'All Users' : `${g}s`}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#12121D] border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#090910] text-zinc-400 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Gender</th>
                <th className="px-4 py-3">Age / City</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar src={u.avatar} name={u.name} size="sm" />
                      <div>
                        <p className="font-semibold">{u.name}</p>
                        <p className="text-xs text-zinc-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 capitalize">{u.gender}</td>
                  <td className="px-4 py-3 text-zinc-300">
                    {u.age} · {u.city}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        u.isActive
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggleUser(u._id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                        u.isActive
                          ? 'bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                          : 'bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                      }`}
                    >
                      {u.isActive ? (
                        <>
                          <ShieldBan className="w-3.5 h-3.5" /> Suspend
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" /> Activate
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
