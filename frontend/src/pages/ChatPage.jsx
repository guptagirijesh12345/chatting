import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Send,
  Mic,
  Square,
  Image as ImageIcon,
  Smile,
  Play,
  Pause,
  CheckCheck,
  Search,
  MapPin,
  Info,
  ArrowLeft,
  Volume2,
} from 'lucide-react';
import { apiRequest, uploadFile } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import Avatar from '../components/Avatar';

const QUICK_EMOJIS = ['😊', '😂', '❤️', '🔥', '✨', '🥰', '😜', '☕', '🎶', '🌙', '💫', '🙌'];

function VoiceBubble({ msg, profile, isUser }) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef(null);

  const handlePlay = () => {
    // If real uploaded audio exists, play it
    if (msg.mediaUrl) {
      if (!audioRef.current) {
        audioRef.current = new Audio(msg.mediaUrl);
        audioRef.current.onended = () => setPlaying(false);
      }
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        audioRef.current.play().catch(() => {});
        setPlaying(true);
      }
      return;
    }

    // Synthesize natural voice playback for AI voice messages using Web Speech API
    if ('speechSynthesis' in window) {
      if (playing) {
        window.speechSynthesis.cancel();
        setPlaying(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(msg.content || 'Hey!');
      utter.pitch = profile?.voicePitch || 1.0;
      utter.rate = profile?.voiceRate || 1.0;
      utter.onend = () => setPlaying(false);
      utter.onerror = () => setPlaying(false);
      setPlaying(true);
      window.speechSynthesis.speak(utter);
    }
  };

  return (
    <div className="space-y-1.5 min-w-[200px]">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handlePlay}
          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition ${
            isUser ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-pink-500/25 hover:bg-pink-500/40 text-pink-200'
          }`}
        >
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>
        <div className="flex items-center gap-1 flex-1">
          {[4, 8, 5, 11, 7, 12, 6, 9, 5, 10, 7, 4].map((h, i) => (
            <span
              key={i}
              style={{ height: `${h * 2}px` }}
              className={`w-1 rounded-full transition-all ${
                playing ? 'animate-pulse' : ''
              } ${isUser ? 'bg-white/80' : 'bg-pink-300/80'}`}
            />
          ))}
        </div>
        <span className="text-[11px] opacity-80 flex items-center gap-1">
          <Volume2 className="w-3 h-3" />
          {msg.durationSec || 4}s
        </span>
      </div>
      {msg.content && <p className="text-xs opacity-85 italic">&ldquo;{msg.content}&rdquo;</p>}
    </div>
  );
}

export default function ChatPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { socket, user } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recTimerRef = useRef(null);

  const loadConversations = async () => {
    try {
      const data = await apiRequest('/api/chat/conversations');
      setConversations(data.conversations || []);
      if (!conversationId && data.conversations?.length > 0 && window.innerWidth >= 768) {
        navigate(`/chat/${data.conversations[0]._id}`, { replace: true });
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (!conversationId) {
      setActiveConv(null);
      setMessages([]);
      return;
    }

    apiRequest(`/api/chat/conversations/${conversationId}/messages`)
      .then((data) => {
        setActiveConv(data.conversation);
        setMessages(data.messages || []);
        setConversations((prev) =>
          prev.map((c) => (c._id === conversationId ? { ...c, unreadCount: 0 } : c))
        );
      })
      .catch(console.error);

    if (socket) {
      socket.emit('join_conversation', { conversationId });
    }
  }, [conversationId, socket]);

  useEffect(() => {
    if (!socket) return;

    const handleReceive = ({ conversationId: convId, message }) => {
      if (convId === conversationId) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
      }
      setConversations((prev) => {
        const preview =
          message.type === 'voice'
            ? '🎤 Voice message'
            : message.type === 'image'
            ? '📷 Photo'
            : message.content;
        const exists = prev.some((c) => c._id === convId);
        if (!exists) {
          loadConversations();
          return prev;
        }
        return prev
          .map((c) =>
            c._id === convId
              ? {
                  ...c,
                  lastMessage: preview,
                  lastMessageAt: message.createdAt,
                  unreadCount: convId === conversationId ? 0 : (c.unreadCount || 0) + 1,
                }
              : c
          )
          .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
      });
    };

    const handleTyping = ({ conversationId: convId, isTyping: typingState }) => {
      if (convId === conversationId) {
        setIsTyping(typingState);
      }
    };

    const handleRead = ({ conversationId: convId, messageIds, readAt }) => {
      if (convId === conversationId) {
        setMessages((prev) =>
          prev.map((m) => (messageIds.includes(m._id) ? { ...m, readAt } : m))
        );
      }
    };

    socket.on('receive_message', handleReceive);
    socket.on('ai_typing', handleTyping);
    socket.on('messages_read', handleRead);

    return () => {
      socket.off('receive_message', handleReceive);
      socket.off('ai_typing', handleTyping);
      socket.off('messages_read', handleRead);
    };
  }, [socket, conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMessagePayload = async (payload) => {
    if (!conversationId) return;
    if (socket && socket.connected) {
      socket.emit('send_message', { conversationId, ...payload });
    } else {
      const res = await apiRequest(`/api/chat/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMessages((prev) => [...prev, res.userMessage, res.aiMessage]);
    }
  };

  const handleSendText = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || !conversationId) return;
    setInput('');
    setShowEmoji(false);
    await sendMessagePayload({ type: 'text', content: trimmed });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadFile(file);
      await sendMessagePayload({
        type: 'image',
        content: 'Sent a photo',
        mediaUrl: uploaded.url,
      });
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      e.target.value = '';
    }
  };

  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
        try {
          const uploaded = await uploadFile(file);
          await sendMessagePayload({
            type: 'voice',
            content: 'Voice note',
            mediaUrl: uploaded.url,
            durationSec: Math.max(1, recSeconds),
          });
        } catch (err) {
          console.error(err);
        }
        setRecSeconds(0);
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecording(true);
      setRecSeconds(1);
      recTimerRef.current = setInterval(() => {
        setRecSeconds((s) => s + 1);
      }, 1000);
    } catch {
      // Fallback if mic permission unavailable: send quick text prompt
      await sendMessagePayload({
        type: 'voice',
        content: 'Hey! Sending you a quick voice hi 😊',
        durationSec: 3,
      });
    }
  };

  const stopVoiceRecording = () => {
    clearInterval(recTimerRef.current);
    setRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const filteredConversations = conversations.filter((c) =>
    c.profile?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const profile = activeConv?.profile;

  return (
    <div className="flex-1 flex h-full min-h-0 overflow-hidden bg-[#090910]">
      {/* Left Conversations List */}
      <div
        className={`${
          conversationId ? 'hidden md:flex' : 'flex'
        } w-full md:w-72 lg:w-80 flex-col min-h-0 h-full overflow-hidden border-r border-white/10 bg-[#0D0D17] shrink-0`}
      >
        <div className="p-4 border-b border-white/10 space-y-3 shrink-0">
          <h2 className="text-xl font-bold">Messages</h2>
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search chats..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#090910] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/5">
          {filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-400">
              No chats yet. Go to Discover and tap Message on someone nearby!
            </div>
          ) : (
            filteredConversations.map((c) => (
              <button
                key={c._id}
                onClick={() => navigate(`/chat/${c._id}`)}
                className={`w-full p-4 flex items-center gap-3 text-left transition ${
                  c._id === conversationId ? 'bg-violet-600/15 border-l-2 border-pink-500' : 'hover:bg-white/5'
                }`}
              >
                <Avatar src={c.profile?.avatar} name={c.profile?.name} size="md" online={c.profile?.isOnline} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm truncate">
                      {c.profile?.name}, {c.profile?.age}
                    </p>
                    <span className="text-[11px] text-zinc-500">
                      {c.lastMessageAt
                        ? new Date(c.lastMessageAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-xs text-zinc-400 truncate">{c.lastMessage || 'Say hi!'}</p>
                    {c.unreadCount > 0 && (
                      <span className="ml-2 px-1.5 py-0.5 min-w-[18px] text-center rounded-full bg-pink-500 text-white text-[10px] font-bold">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Active Chat Window */}
      {conversationId && profile ? (
        <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden bg-[#090910]">
          {/* Chat Header */}
          <div className="shrink-0 px-4 py-3 border-b border-white/10 bg-[#0D0D17]/90 backdrop-blur-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/chat')}
                className="md:hidden p-1.5 rounded-lg hover:bg-white/10 text-zinc-300"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <Avatar src={profile.avatar} name={profile.name} size="sm" online={profile.isOnline} />
              <div>
                <h3 className="font-bold text-sm sm:text-base leading-tight">
                  {profile.name}, {profile.age}
                </h3>
                <p className="text-xs text-zinc-400">
                  {isTyping ? (
                    <span className="text-pink-400 font-medium">typing...</span>
                  ) : profile.isOnline ? (
                    <span className="text-emerald-400">Online · {profile.city}</span>
                  ) : (
                    <span>{profile.city}</span>
                  )}
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowInfo((v) => !v)}
              className={`p-2 rounded-xl border transition ${
                showInfo
                  ? 'bg-violet-600/20 border-violet-500/40 text-violet-200'
                  : 'border-white/10 text-zinc-400 hover:text-white'
              }`}
              title="Profile info"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 flex min-h-0 overflow-hidden">
            {/* Messages Scroll Area */}
            <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-3">
                {messages.map((msg) => {
                  const isUser = msg.senderType === 'user';
                  return (
                    <div
                      key={msg._id}
                      className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isUser && <Avatar src={profile.avatar} name={profile.name} size="xs" />}
                      <div
                        className={`max-w-[78%] sm:max-w-[65%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow ${
                          isUser
                            ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white rounded-br-sm'
                            : 'bg-[#161625] text-zinc-100 border border-white/10 rounded-bl-sm'
                        }`}
                      >
                        {msg.type === 'image' && msg.mediaUrl && (
                          <img
                            src={msg.mediaUrl}
                            alt="Shared"
                            className="rounded-xl max-h-64 w-full object-cover mb-2 border border-white/10"
                          />
                        )}
                        {msg.type === 'voice' ? (
                          <VoiceBubble msg={msg} profile={profile} isUser={isUser} />
                        ) : (
                          msg.content && <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                        )}
                        <div className="flex items-center justify-end gap-1 mt-1 text-[10px] opacity-70">
                          <span>
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isUser && (
                            <CheckCheck
                              className={`w-3.5 h-3.5 ${msg.readAt ? 'text-sky-300' : 'text-white/50'}`}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {isTyping && (
                  <div className="flex items-end gap-2 justify-start">
                    <Avatar src={profile.avatar} name={profile.name} size="xs" />
                    <div className="bg-[#161625] border border-white/10 px-4 py-3 rounded-2xl rounded-bl-sm flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-pink-400 typing-dot-1" />
                      <span className="w-2 h-2 rounded-full bg-pink-400 typing-dot-2" />
                      <span className="w-2 h-2 rounded-full bg-pink-400 typing-dot-3" />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Bar */}
              <div className="shrink-0 p-3 sm:p-4 border-t border-white/10 bg-[#0D0D17] relative">
                {showEmoji && (
                  <div className="absolute bottom-20 left-4 bg-[#161625] border border-white/10 rounded-2xl p-2.5 flex flex-wrap gap-1.5 shadow-2xl z-20 max-w-xs">
                    {QUICK_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setInput((prev) => prev + em)}
                        className="w-9 h-9 rounded-lg hover:bg-white/10 text-lg flex items-center justify-center"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSendText} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEmoji((v) => !v)}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 transition"
                    title="Emojis"
                  >
                    <Smile className="w-5 h-5" />
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 transition"
                    title="Send photo"
                  >
                    <ImageIcon className="w-5 h-5" />
                  </button>

                  {recording ? (
                    <button
                      type="button"
                      onClick={stopVoiceRecording}
                      className="px-3 py-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-semibold flex items-center gap-1.5 animate-pulse"
                    >
                      <Square className="w-4 h-4 fill-current" />
                      Stop ({recSeconds}s)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={startVoiceRecording}
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 transition"
                      title="Record voice note"
                    >
                      <Mic className="w-5 h-5" />
                    </button>
                  )}

                  <input
                    type="text"
                    placeholder={`Message ${profile.name.split(' ')[0]}...`}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    className="flex-1 bg-[#090910] border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-violet-500"
                  />

                  <button
                    type="submit"
                    disabled={!input.trim()}
                    className="p-2.5 sm:px-4 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white font-semibold disabled:opacity-40 flex items-center gap-1.5 transition"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline text-sm">Send</span>
                  </button>
                </form>
              </div>
            </div>

            {/* Optional Right Profile Drawer */}
            {showInfo && (
              <div className="hidden lg:block w-72 border-l border-white/10 bg-[#0D0D17] p-5 overflow-y-auto space-y-4">
                <img
                  src={profile.avatar}
                  alt={profile.name}
                  className="w-full h-56 rounded-2xl object-cover border border-white/10"
                />
                <div>
                  <h4 className="text-lg font-bold">
                    {profile.name}, {profile.age}
                  </h4>
                  <p className="text-xs text-zinc-400 flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-pink-400" />
                    {profile.city}
                  </p>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed">{profile.bio}</p>
                <div>
                  <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                    Interests
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.interests?.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-full text-xs bg-white/5 text-zinc-200 border border-white/10"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center text-center p-8">
          <div className="max-w-sm space-y-3">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-violet-600/20 to-pink-600/20 border border-white/10 flex items-center justify-center mx-auto">
              <Send className="w-7 h-7 text-pink-400" />
            </div>
            <h3 className="text-xl font-bold">Select a conversation</h3>
            <p className="text-sm text-zinc-400">
              Choose a match from the left or discover someone nearby to start chatting live.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
