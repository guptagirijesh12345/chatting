import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Heart,
  X,
  MessageCircle,
  Search,
  LayoutGrid,
  Layers,
  Sparkles,
  Briefcase,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function DiscoverPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'deck'
  const [search, setSearch] = useState('');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [personalityFilter, setPersonalityFilter] = useState('All');
  const [deckIndex, setDeckIndex] = useState(0);
  const [matchModal, setMatchModal] = useState(null);
  const [selectedProfile, setSelectedProfile] = useState(null);

  const personalityOptions =
    user?.gender === 'girl'
      ? ['All', 'Funny Boy', 'Caring Boy', 'Friendly Boy', 'Romantic Boy']
      : ['All', 'Funny Girl', 'Friendly Girl', 'Romantic Girl', 'Introvert Girl'];

  const fetchProfiles = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (personalityFilter !== 'All') params.set('personality', personalityFilter);
      if (onlineOnly) params.set('onlineOnly', 'true');
      if (search.trim()) params.set('search', search.trim());

      const data = await apiRequest(`/api/discover?${params.toString()}`);
      setProfiles(data.profiles || []);
      setDeckIndex(0);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfiles();
  }, [personalityFilter, onlineOnly]);

  const handleAction = async (profile, action) => {
    try {
      const res = await apiRequest(`/api/discover/${profile._id}/swipe`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });

      if (action === 'chat') {
        navigate(`/chat/${res.conversationId}`);
        return;
      }

      if (action === 'like') {
        setProfiles((prev) =>
          prev.map((p) => (p._id === profile._id ? { ...p, matchStatus: 'matched' } : p))
        );
        setMatchModal({ profile, conversationId: res.conversationId });
      }

      if (viewMode === 'deck') {
        setDeckIndex((idx) => idx + 1);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const currentDeckProfile = profiles[deckIndex];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {user?.gender === 'girl' ? 'Boys Nearby' : 'Girls Nearby'}
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-pink-400" />
            <span>Showing people near {user?.city || 'you'}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[#12121D] p-1 rounded-xl border border-white/10 w-fit">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'grid' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Nearby Grid
          </button>
          <button
            onClick={() => setViewMode('deck')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'deck' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            Swipe Deck
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchProfiles();
          }}
          className="relative flex-1"
        >
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by name, city, or interest..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#12121D] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-violet-500"
          />
        </form>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          {personalityOptions.map((opt) => (
            <button
              key={opt}
              onClick={() => setPersonalityFilter(opt)}
              className={`px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap border transition ${
                personalityFilter === opt
                  ? 'bg-pink-600/20 border-pink-500/50 text-pink-200'
                  : 'bg-[#12121D] border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {opt.replace(' Girl', '').replace(' Boy', '')}
            </button>
          ))}

          <button
            onClick={() => setOnlineOnly((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap border transition flex items-center gap-1.5 ${
              onlineOnly
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-[#12121D] border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Online
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-96 rounded-3xl bg-[#12121D] animate-pulse border border-white/5" />
          ))}
        </div>
      ) : profiles.length === 0 ? (
        <div className="text-center py-20 bg-[#12121D]/60 rounded-3xl border border-white/10">
          <Sparkles className="w-10 h-10 text-pink-400 mx-auto mb-3" />
          <h3 className="text-lg font-semibold">No profiles matched your filter</h3>
          <p className="text-sm text-zinc-400 mt-1">Try clearing filters to discover more people nearby.</p>
        </div>
      ) : viewMode === 'deck' ? (
        <div className="flex flex-col items-center py-4">
          {currentDeckProfile ? (
            <div className="w-full max-w-md bg-[#12121D] border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
              <div className="relative h-[430px]">
                <img
                  src={currentDeckProfile.avatar}
                  alt={currentDeckProfile.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090910] via-black/20 to-transparent" />

                <div className="absolute top-4 left-4 flex items-center gap-2">
                  {currentDeckProfile.isOnline && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 backdrop-blur-md border border-emerald-400/30 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Online
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-black/50 text-zinc-200 backdrop-blur-md border border-white/10">
                    {currentDeckProfile.city}
                  </span>
                </div>

                <div className="absolute bottom-4 inset-x-5">
                  <div className="flex items-end justify-between">
                    <div>
                      <h2 className="text-2xl font-bold text-white">
                        {currentDeckProfile.name}, {currentDeckProfile.age}
                      </h2>
                      <p className="text-xs text-zinc-300 flex items-center gap-1.5 mt-0.5">
                        <Briefcase className="w-3.5 h-3.5 text-pink-400" />
                        {currentDeckProfile.occupation} · {currentDeckProfile.city}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-violet-500/30 text-violet-100 border border-violet-400/30">
                      {currentDeckProfile.personality.replace(' Girl', '').replace(' Boy', '')}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-200 mt-2.5 line-clamp-2">{currentDeckProfile.bio}</p>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {currentDeckProfile.interests?.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-full text-[11px] bg-white/10 text-zinc-200 backdrop-blur-sm"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-5 flex items-center justify-center gap-5 bg-[#12121D]">
                <button
                  onClick={() => handleAction(currentDeckProfile, 'pass')}
                  className="w-14 h-14 rounded-full bg-[#1C1C2D] hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/40 text-rose-400 flex items-center justify-center transition"
                  title="Pass"
                >
                  <X className="w-6 h-6" />
                </button>
                <button
                  onClick={() => handleAction(currentDeckProfile, 'chat')}
                  className="px-6 py-3.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 hover:opacity-95 text-white font-semibold text-sm flex items-center gap-2 shadow-lg shadow-pink-500/25 transition"
                >
                  <MessageCircle className="w-5 h-5" />
                  Chat Now
                </button>
                <button
                  onClick={() => handleAction(currentDeckProfile, 'like')}
                  className="w-14 h-14 rounded-full bg-[#1C1C2D] hover:bg-pink-500/20 border border-white/10 hover:border-pink-500/40 text-pink-400 flex items-center justify-center transition"
                  title="Like & Match"
                >
                  <Heart className="w-6 h-6" />
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-16 bg-[#12121D] rounded-3xl border border-white/10 px-8">
              <p className="text-lg font-semibold">You have seen everyone nearby!</p>
              <button
                onClick={() => setDeckIndex(0)}
                className="mt-4 px-5 py-2.5 rounded-xl bg-violet-600 text-sm font-semibold text-white"
              >
                Start Over
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Nearby Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {profiles.map((p) => (
            <div
              key={p._id}
              className="group bg-[#12121D] border border-white/10 hover:border-pink-500/40 rounded-3xl overflow-hidden flex flex-col transition-all shadow-lg"
            >
              <div
                className="relative h-72 cursor-pointer overflow-hidden"
                onClick={() => setSelectedProfile(p)}
              >
                <img
                  src={p.avatar}
                  alt={p.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#12121D] via-black/15 to-transparent" />

                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  {p.isOnline ? (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 backdrop-blur-md border border-emerald-400/30 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Available
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-black/50 text-zinc-300 backdrop-blur-md">
                      Recently active
                    </span>
                  )}

                  <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-black/55 text-zinc-200 backdrop-blur-md border border-white/10">
                    {p.city}
                  </span>
                </div>

                <div className="absolute bottom-3 left-4 right-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-white">
                      {p.name}, {p.age}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-violet-500/30 text-violet-100 border border-violet-400/30">
                      {p.personality.replace(' Girl', '').replace(' Boy', '')}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 mt-0.5">
                    {p.occupation} · {p.city}
                  </p>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <p className="text-sm text-zinc-300 line-clamp-2">{p.bio}</p>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {p.interests?.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-full text-[11px] bg-white/5 text-zinc-300 border border-white/5"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    onClick={() => handleAction(p, 'like')}
                    className={`p-2.5 rounded-xl border transition ${
                      p.matchStatus === 'matched'
                        ? 'bg-pink-500/20 border-pink-500/50 text-pink-300'
                        : 'bg-[#1A1A2B] border-white/10 text-zinc-300 hover:text-pink-400 hover:border-pink-500/40'
                    }`}
                    title="Like"
                  >
                    <Heart className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleAction(p, 'chat')}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 hover:opacity-95 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Message
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Profile Detail Modal */}
      {selectedProfile && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedProfile(null)}
        >
          <div
            className="bg-[#12121D] border border-white/10 rounded-3xl max-w-md w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-72">
              <img
                src={selectedProfile.avatar}
                alt={selectedProfile.name}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setSelectedProfile(null)}
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black/80"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <h2 className="text-2xl font-bold">
                  {selectedProfile.name}, {selectedProfile.age}
                </h2>
                <p className="text-sm text-zinc-400">
                  {selectedProfile.occupation} · {selectedProfile.city}
                </p>
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed">{selectedProfile.bio}</p>
              <div className="flex flex-wrap gap-2">
                {selectedProfile.interests?.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full text-xs bg-violet-500/15 text-violet-200 border border-violet-500/25"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <button
                onClick={() => handleAction(selectedProfile, 'chat')}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 font-semibold text-sm text-white flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Start Chatting
              </button>
            </div>
          </div>
        </div>
      )}

      {/* It's a Match Modal */}
      {matchModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-gradient-to-b from-[#1B122B] to-[#12121D] border border-pink-500/30 rounded-3xl max-w-sm w-full p-7 text-center space-y-5 shadow-2xl">
            <div className="inline-flex px-3 py-1 rounded-full bg-pink-500/20 text-pink-300 text-xs font-semibold">
              ✨ New Connection!
            </div>
            <h2 className="text-3xl font-extrabold bg-gradient-to-r from-violet-300 to-pink-400 bg-clip-text text-transparent">
              It&apos;s a Match!
            </h2>
            <p className="text-sm text-zinc-300">
              You and <span className="font-semibold text-white">{matchModal.profile.name}</span> liked each other.
            </p>
            <img
              src={matchModal.profile.avatar}
              alt={matchModal.profile.name}
              className="w-28 h-28 rounded-full object-cover mx-auto border-4 border-pink-500/60 shadow-xl"
            />
            <div className="space-y-2.5 pt-2">
              <button
                onClick={() => {
                  const id = matchModal.conversationId;
                  setMatchModal(null);
                  navigate(`/chat/${id}`);
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 font-semibold text-sm text-white"
              >
                Send a Message
              </button>
              <button
                onClick={() => setMatchModal(null)}
                className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-zinc-300"
              >
                Keep Discovering
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
