import React, { useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, X, Upload, Search } from 'lucide-react';
import { apiRequest, uploadFile } from '../../lib/api';

const PERSONALITIES = [
  'Funny Girl',
  'Friendly Girl',
  'Romantic Girl',
  'Introvert Girl',
  'Funny Boy',
  'Caring Boy',
  'Friendly Boy',
  'Romantic Boy',
];

const EMPTY_FORM = {
  name: '',
  gender: 'girl',
  age: 22,
  avatar: '',
  bio: '',
  personality: 'Friendly Girl',
  interests: 'Music, Coffee, Movies',
  city: 'Mumbai',
  occupation: 'Designer',
  languageStyle: 'hinglish',
  systemPrompt: '',
  voicePitch: 1.1,
  voiceRate: 1.0,
  isOnline: true,
  isActive: true,
};

export default function AdminAIProfiles() {
  const [profiles, setProfiles] = useState([]);
  const [genderFilter, setGenderFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProfiles = async () => {
    const params = new URLSearchParams();
    if (genderFilter !== 'all') params.set('gender', genderFilter);
    if (search.trim()) params.set('search', search.trim());
    const data = await apiRequest(`/api/admin/ai-profiles?${params.toString()}`);
    setProfiles(data.profiles || []);
  };

  useEffect(() => {
    loadProfiles().catch(console.error);
  }, [genderFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name,
      gender: p.gender,
      age: p.age,
      avatar: p.avatar,
      bio: p.bio,
      personality: p.personality,
      interests: (p.interests || []).join(', '),
      city: p.city,
      occupation: p.occupation || '',
      languageStyle: p.languageStyle || 'hinglish',
      systemPrompt: p.systemPrompt || '',
      voicePitch: p.voicePitch || 1.0,
      voiceRate: p.voiceRate || 1.0,
      isOnline: p.isOnline,
      isActive: p.isActive,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        age: Number(form.age),
        voicePitch: Number(form.voicePitch),
        voiceRate: Number(form.voiceRate),
      };
      if (editingId) {
        await apiRequest(`/api/admin/ai-profiles/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/admin/ai-profiles', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadProfiles();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleField = async (p, field) => {
    await apiRequest(`/api/admin/ai-profiles/${p._id}`, {
      method: 'PUT',
      body: JSON.stringify({ [field]: !p[field] }),
    });
    await loadProfiles();
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete AI profile "${p.name}" and its chats?`)) return;
    await apiRequest(`/api/admin/ai-profiles/${p._id}`, { method: 'DELETE' });
    await loadProfiles();
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const uploaded = await uploadFile(file);
    setForm((prev) => ({ ...prev, avatar: uploaded.url }));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">AI Companion Profiles</h2>
          <p className="text-sm text-zinc-400">
            Girls who log in see Boys; Boys who log in see Girls
          </p>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white text-sm font-semibold flex items-center gap-2 w-fit"
        >
          <Plus className="w-4 h-4" />
          Add AI Profile
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadProfiles();
          }}
          className="relative flex-1"
        >
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search AI profiles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#12121D] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-violet-500"
          />
        </form>
        <div className="flex gap-2">
          {['all', 'girl', 'boy'].map((g) => (
            <button
              key={g}
              onClick={() => setGenderFilter(g)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold capitalize border transition ${
                genderFilter === g
                  ? 'bg-violet-600 border-violet-500 text-white'
                  : 'bg-[#12121D] border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {g === 'all' ? 'All Profiles' : `${g}s`}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {profiles.map((p) => (
          <div
            key={p._id}
            className="bg-[#12121D] border border-white/10 rounded-2xl p-4 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              <img
                src={p.avatar}
                alt={p.name}
                className="w-16 h-16 rounded-2xl object-cover border border-white/10 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-base truncate">
                    {p.name}, {p.age}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                      p.gender === 'girl'
                        ? 'bg-pink-500/20 text-pink-300'
                        : 'bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    {p.gender}
                  </span>
                </div>
                <p className="text-xs text-violet-300 font-medium mt-0.5">{p.personality}</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {p.city} · {p.languageStyle} · {p.messageCount || 0} msgs
                </p>
              </div>
            </div>

            <p className="text-xs text-zinc-300 line-clamp-2">{p.bio}</p>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleField(p, 'isOnline')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                    p.isOnline
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-zinc-400'
                  }`}
                >
                  {p.isOnline ? 'Online' : 'Offline'}
                </button>
                <button
                  onClick={() => toggleField(p, 'isActive')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                    p.isActive
                      ? 'bg-violet-500/15 border-violet-500/30 text-violet-300'
                      : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {p.isActive ? 'Active' : 'Hidden'}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => openEdit(p)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300"
                  title="Edit"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(p)}
                  className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#12121D] border border-white/10 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold">
                {editingId ? 'Edit AI Profile' : 'Create AI Companion'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full bg-[#090910] border border-white/10 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) => {
                      const g = e.target.value;
                      setForm({
                        ...form,
                        gender: g,
                        personality: g === 'girl' ? 'Friendly Girl' : 'Friendly Boy',
                      });
                    }}
                    className="w-full bg-[#090910] border border-white/10 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="girl">Girl</option>
                    <option value="boy">Boy</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Age (18+)</label>
                  <input
                    type="number"
                    min={18}
                    max={65}
                    required
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    className="w-full bg-[#090910] border border-white/10 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Personality</label>
                  <select
                    value={form.personality}
                    onChange={(e) => setForm({ ...form, personality: e.target.value })}
                    className="w-full bg-[#090910] border border-white/10 rounded-xl px-3 py-2 text-sm"
                  >
                    {PERSONALITIES.map((pers) => (
                      <option key={pers} value={pers}>
                        {pers}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">City</label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full bg-[#090910] border border-white/10 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Language Style</label>
                  <select
                    value={form.languageStyle}
                    onChange={(e) => setForm({ ...form, languageStyle: e.target.value })}
                    className="w-full bg-[#090910] border border-white/10 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="hinglish">Hinglish (Natural)</option>
                    <option value="english">English</option>
                    <option value="hindi">Hindi</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Avatar Image URL</label>
                  <input
                    value={form.avatar}
                    onChange={(e) => setForm({ ...form, avatar: e.target.value })}
                    placeholder="https://..."
                    className="w-full bg-[#090910] border border-white/10 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <label className="py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Upload Avatar File
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                </label>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Occupation</label>
                  <input
                    value={form.occupation}
                    onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                    className="w-full bg-[#090910] border border-white/10 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Interests (comma separated)</label>
                  <input
                    value={form.interests}
                    onChange={(e) => setForm({ ...form, interests: e.target.value })}
                    className="w-full bg-[#090910] border border-white/10 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Bio</label>
                <textarea
                  rows={2}
                  required
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="w-full bg-[#090910] border border-white/10 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Custom Persona Prompt (Optional instructions for LLM)
                </label>
                <textarea
                  rows={2}
                  value={form.systemPrompt}
                  onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })}
                  placeholder="e.g. Loves indie rock, replies playfully with short Hinglish sentences..."
                  className="w-full bg-[#090910] border border-white/10 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-sm text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-sm font-semibold text-white"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
