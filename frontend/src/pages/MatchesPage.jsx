import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, MapPin } from 'lucide-react';
import { apiRequest } from '../lib/api';

export default function MatchesPage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    apiRequest('/api/discover/matches')
      .then((data) => setMatches(data.matches || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Your Matches</h1>
        <p className="text-sm text-zinc-400 mt-0.5">
          People you&apos;ve matched with. Tap any profile to jump straight into chat.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-3xl bg-[#12121D] animate-pulse" />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <div className="text-center py-20 bg-[#12121D] rounded-3xl border border-white/10">
          <Heart className="w-10 h-10 text-pink-400 mx-auto mb-3" />
          <h3 className="text-lg font-semibold">No matches yet</h3>
          <p className="text-sm text-zinc-400 mt-1">Head over to Discover to like people nearby!</p>
          <button
            onClick={() => navigate('/discover')}
            className="mt-4 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-sm font-semibold text-white"
          >
            Explore Nearby
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {matches.map((m) => (
            <div
              key={m.matchId}
              className="bg-[#12121D] border border-white/10 rounded-3xl p-4 flex flex-col justify-between gap-4 hover:border-pink-500/40 transition"
            >
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <img
                    src={m.profile.avatar}
                    alt={m.profile.name}
                    className="w-16 h-16 rounded-2xl object-cover border border-white/10"
                  />
                  {m.profile.isOnline && (
                    <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 ring-2 ring-[#12121D]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-base truncate">
                    {m.profile.name}, {m.profile.age}
                  </h3>
                  <p className="text-xs text-zinc-400 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-pink-400" />
                    {m.profile.city}
                  </p>
                  <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] bg-violet-500/20 text-violet-200">
                    {m.profile.personality.replace(' Girl', '').replace(' Boy', '')}
                  </span>
                </div>
              </div>

              {m.lastMessage && (
                <p className="text-xs text-zinc-300 bg-[#090910] px-3 py-2 rounded-xl truncate border border-white/5">
                  &ldquo;{m.lastMessage}&rdquo;
                </p>
              )}

              <button
                onClick={() => navigate(`/chat/${m.conversationId}`)}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition"
              >
                <MessageCircle className="w-4 h-4" />
                Open Chat
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
