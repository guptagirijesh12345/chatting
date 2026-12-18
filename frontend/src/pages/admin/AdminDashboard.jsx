import React, { useEffect, useState } from 'react';
import { Users, Bot, MessageSquare, Sparkles } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import Avatar from '../../components/Avatar';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/admin/stats')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-sm text-zinc-400">Loading dashboard metrics...</div>;
  }

  const s = data?.stats || {};

  const cards = [
    {
      label: 'Registered Users',
      value: s.totalUsers || 0,
      sub: `${s.boysCount || 0} Boys · ${s.girlsCount || 0} Girls`,
      icon: Users,
      accent: 'from-violet-500/20 to-violet-600/5 border-violet-500/30 text-violet-300',
    },
    {
      label: 'AI Companion Profiles',
      value: s.totalAIProfiles || 0,
      sub: `${s.aiGirlsCount || 0} Girls · ${s.aiBoysCount || 0} Boys`,
      icon: Bot,
      accent: 'from-pink-500/20 to-pink-600/5 border-pink-500/30 text-pink-300',
    },
    {
      label: 'Active Conversations',
      value: s.totalConversations || 0,
      sub: 'Live MongoDB threads',
      icon: Sparkles,
      accent: 'from-emerald-500/20 to-emerald-600/5 border-emerald-500/30 text-emerald-300',
    },
    {
      label: 'Total Messages',
      value: s.totalMessages || 0,
      sub: 'Text, voice & photos',
      icon: MessageSquare,
      accent: 'from-amber-500/20 to-amber-600/5 border-amber-500/30 text-amber-300',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Platform Overview</h2>
        <p className="text-sm text-zinc-400">Real-time metrics across users, AI profiles, and chats</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className={`rounded-2xl bg-gradient-to-br ${c.accent} border p-5 space-y-2`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">{c.label}</span>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-3xl font-extrabold text-white">{c.value}</p>
              <p className="text-xs text-zinc-400">{c.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Personality Breakdown */}
        <div className="bg-[#12121D] border border-white/10 rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-base">AI Personality Distribution</h3>
          <div className="space-y-2.5">
            {(data?.personalityBreakdown || []).map((row) => (
              <div
                key={row._id}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#090910] border border-white/5"
              >
                <div>
                  <p className="text-sm font-medium">{row._id}</p>
                  <p className="text-xs text-zinc-500">{row.count} profile(s)</p>
                </div>
                <span className="text-xs font-semibold text-pink-300">{row.messages} msgs</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Conversations */}
        <div className="bg-[#12121D] border border-white/10 rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-base">Recent Live Conversations</h3>
          <div className="space-y-2.5">
            {(data?.recentConversations || []).length === 0 ? (
              <p className="text-sm text-zinc-500">No conversations started yet.</p>
            ) : (
              data.recentConversations.map((c) => (
                <div
                  key={c._id}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#090910] border border-white/5"
                >
                  <Avatar src={c.aiProfileId?.avatar} name={c.aiProfileId?.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">
                      {c.userId?.name} ↔ {c.aiProfileId?.name}
                    </p>
                    <p className="text-xs text-zinc-400 truncate">{c.lastMessage}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
