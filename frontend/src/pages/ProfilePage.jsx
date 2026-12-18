import React, { useState } from 'react';
import { Save, Camera, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { uploadFile } from '../lib/api';
import Avatar from '../components/Avatar';
import { useNavigate } from 'react-router-dom';

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: user?.name || '',
    age: user?.age || 22,
    city: user?.city || 'Mumbai',
    bio: user?.bio || '',
    interests: (user?.interests || []).join(', '),
    avatar: user?.avatar || '',
  });
  const [savedMsg, setSavedMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadFile(file);
      setForm((prev) => ({ ...prev, avatar: uploaded.url }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await updateUser({
        name: form.name,
        age: Number(form.age),
        city: form.city,
        bio: form.bio,
        avatar: form.avatar,
        interests: form.interests
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setSavedMsg('Profile saved successfully!');
    } catch (err) {
      setSavedMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto w-full space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Your Profile</h1>
          <p className="text-sm text-zinc-400">Customize how people nearby see you</p>
        </div>
        <button
          onClick={() => {
            logout();
            navigate('/auth');
          }}
          className="md:hidden px-3 py-2 rounded-xl bg-rose-500/15 text-rose-300 text-xs font-semibold flex items-center gap-1.5"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#12121D] border border-white/10 rounded-3xl p-6 space-y-5 shadow-xl"
      >
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative">
            <Avatar src={form.avatar} name={form.name} size="xl" online />
            <label className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-pink-600 hover:bg-pink-500 flex items-center justify-center cursor-pointer shadow-lg">
              <Camera className="w-4 h-4 text-white" />
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
            </label>
          </div>
          <div>
            <h2 className="text-xl font-bold">{user?.name}</h2>
            <p className="text-sm text-zinc-400 capitalize">
              {user?.gender} · {user?.email}
            </p>
          </div>
        </div>

        {savedMsg && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm">
            {savedMsg}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full bg-[#090910] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Age (18+)</label>
            <input
              type="number"
              min={18}
              max={99}
              value={form.age}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
              className="w-full bg-[#090910] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">City</label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="w-full bg-[#090910] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-violet-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">Bio</label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="w-full bg-[#090910] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-violet-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Interests (comma separated)
          </label>
          <input
            type="text"
            value={form.interests}
            onChange={(e) => setForm({ ...form, interests: e.target.value })}
            className="w-full bg-[#090910] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-violet-500"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-95 transition"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
