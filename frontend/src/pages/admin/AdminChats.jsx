import React, { useEffect, useState } from 'react';
import { Brain, MessageSquareText } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import Avatar from '../../components/Avatar';

export default function AdminChats() {
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    apiRequest('/api/admin/conversations')
      .then((data) => setConversations(data.conversations || []))
      .catch(console.error);
  }, []);

  const inspectConversation = async (id) => {
    const data = await apiRequest(`/api/admin/conversations/${id}/messages`);
    setSelected(data.conversation);
    setMessages(data.messages || []);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Live Chat &amp; AI Memory Inspector</h2>
        <p className="text-sm text-zinc-400">
          Review live user conversations and the facts AI remembers in MongoDB
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="bg-[#12121D] border border-white/10 rounded-2xl divide-y divide-white/5 max-h-[650px] overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-6 text-sm text-zinc-400">No conversations yet.</div>
          ) : (
            conversations.map((c) => (
              <button
                key={c._id}
                onClick={() => inspectConversation(c._id)}
                className={`w-full p-4 flex items-center gap-3 text-left transition ${
                  selected?._id === c._id ? 'bg-violet-600/20' : 'hover:bg-white/5'
                }`}
              >
                <Avatar src={c.aiProfileId?.avatar} name={c.aiProfileId?.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">
                    {c.userId?.name} ↔ {c.aiProfileId?.name}
                  </p>
                  <p className="text-xs text-zinc-400 truncate">{c.lastMessage}</p>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-2 bg-[#12121D] border border-white/10 rounded-2xl p-5 flex flex-col max-h-[650px]">
          {selected ? (
            <>
              <div className="pb-4 border-b border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">
                    {selected.userId?.name} ({selected.userId?.gender}) ↔ {selected.aiProfileId?.name} (
                    {selected.aiProfileId?.personality})
                  </h3>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-300">
                    Mood: {selected.memory?.mood || 'neutral'}
                  </span>
                </div>

                {/* Extracted MongoDB Memory */}
                <div className="bg-[#090910] border border-white/10 rounded-xl p-3 text-xs space-y-1.5">
                  <p className="font-semibold text-pink-300 flex items-center gap-1.5">
                    <Brain className="w-3.5 h-3.5" />
                    Conversation Memory (MongoDB)
                  </p>
                  <p className="text-zinc-300">
                    <span className="text-zinc-500">Remembered Facts:</span>{' '}
                    {selected.memory?.userFacts?.length
                      ? selected.memory.userFacts.join(' · ')
                      : 'Learning as they chat...'}
                  </p>
                  <p className="text-zinc-300">
                    <span className="text-zinc-500">Topics:</span>{' '}
                    {selected.memory?.topicsDiscussed?.length
                      ? selected.memory.topicsDiscussed.join(', ')
                      : 'None yet'}
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-2.5">
                {messages.map((m) => (
                  <div
                    key={m._id}
                    className={`p-3 rounded-xl text-sm max-w-[80%] ${
                      m.senderType === 'user'
                        ? 'ml-auto bg-violet-600/30 border border-violet-500/30'
                        : 'bg-[#090910] border border-white/10'
                    }`}
                  >
                    <p className="text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
                      {m.senderType === 'user' ? selected.userId?.name : selected.aiProfileId?.name} · {m.type}
                    </p>
                    <p>{m.content}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-zinc-400 py-20">
              <MessageSquareText className="w-10 h-10 mb-2 opacity-40" />
              <p className="text-sm">Select a conversation on the left to inspect messages &amp; AI memory</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
