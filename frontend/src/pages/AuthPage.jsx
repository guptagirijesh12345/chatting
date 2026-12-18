import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, MapPin, Mail, Lock, User, ShieldCheck, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    gender: 'boy',
    age: 22,
    city: 'Mumbai',
  });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await login(form.email, form.password);
        setSuccessMsg(res.message || 'Login successful! Redirecting...');
        setTimeout(() => {
          navigate(res.user.role === 'admin' ? '/admin' : '/discover');
        }, 600);
      } else {
        if (form.name.trim().length < 2) {
          throw new Error('Please enter your full name (at least 2 characters).');
        }
        if (form.password.length < 6) {
          throw new Error('Password must be at least 6 characters long.');
        }
        if (Number(form.age) < 18) {
          throw new Error('You must be 18 or older to create an account.');
        }
        const res = await register(form);
        setSuccessMsg(res.message || 'Account created successfully! Redirecting...');
        setTimeout(() => {
          navigate('/discover');
        }, 600);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const quickLogin = async (email, password, redirect) => {
    setError('');
    setSuccessMsg('');
    setBusy(true);
    try {
      const res = await login(email, password);
      setSuccessMsg(res.message || 'Login successful! Redirecting...');
      setTimeout(() => {
        navigate(redirect);
      }, 450);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090910] relative overflow-hidden flex items-center justify-center p-4">
      {/* Ambient Gradient Glows */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-96 h-96 rounded-full bg-violet-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-pink-600/20 blur-3xl" />

      <div className="w-full max-w-5xl grid md:grid-cols-2 gap-8 items-center relative z-10">
        {/* Left Hero */}
        <div className="hidden md:flex flex-col space-y-6 pr-6">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 w-fit">
            <Sparkles className="w-4 h-4 text-pink-400" />
            <span className="text-xs font-medium text-zinc-200">Real-time Nearby Connections</span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
            Meet someone <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent">real &amp; nearby</span> tonight.
          </h1>
          <p className="text-zinc-400 text-base leading-relaxed">
            Discover people around your city, match effortlessly, share voice notes, photos, and enjoy natural, meaningful live conversations anytime.
          </p>

          {/* Preview Chat Bubble Card */}
          <div className="rounded-2xl bg-[#12121D]/90 border border-white/10 p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src="https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=200&q=80"
                  alt="Priya"
                  className="w-11 h-11 rounded-full object-cover border border-pink-500/40"
                />
                <div>
                  <p className="font-semibold text-sm">Priya, 23</p>
                  <p className="text-xs text-zinc-400">Mumbai</p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Available
              </span>
            </div>
            <div className="space-y-2 pt-2 text-sm">
              <div className="bg-[#1C1C2E] text-zinc-100 px-3.5 py-2 rounded-2xl rounded-tl-sm w-fit max-w-[85%]">
                Hey! 😊 Kya kar rahe ho aaj?
              </div>
              <div className="bg-gradient-to-r from-violet-600 to-pink-600 text-white px-3.5 py-2 rounded-2xl rounded-tr-sm w-fit ml-auto max-w-[85%]">
                Kuch nahi, bas free hoon. Tum batao?
              </div>
              <div className="bg-[#1C1C2E] text-zinc-100 px-3.5 py-2 rounded-2xl rounded-tl-sm w-fit max-w-[85%]">
                Haha same! 😄 Waise tumhe music sunna pasand hai ya movies dekhna?
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="bg-[#12121D]/95 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold">{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
              <p className="text-sm text-zinc-400 mt-0.5">
                {mode === 'login' ? 'Sign in to continue chatting' : 'Join and meet people nearby'}
              </p>
            </div>
            <div className="flex bg-[#090910] p-1 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setSuccessMsg('');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  mode === 'login' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                  setSuccessMsg('');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  mode === 'signup' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">I am a</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, gender: 'boy' })}
                      className={`py-2.5 rounded-xl border text-sm font-semibold transition ${
                        form.gender === 'boy'
                          ? 'bg-violet-600/25 border-violet-500 text-white'
                          : 'bg-[#090910] border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      👨 Boy (See Girls)
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, gender: 'girl' })}
                      className={`py-2.5 rounded-xl border text-sm font-semibold transition ${
                        form.gender === 'girl'
                          ? 'bg-pink-600/25 border-pink-500 text-white'
                          : 'bg-[#090910] border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      👩 Girl (See Boys)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">Full Name</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        placeholder="Your name"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="w-full bg-[#090910] border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:border-violet-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">Age (18+)</label>
                    <input
                      type="number"
                      min={18}
                      max={99}
                      required
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: e.target.value })}
                      className="w-full bg-[#090910] border border-white/10 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">City</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      placeholder="Mumbai"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full bg-[#090910] border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-[#090910] border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full bg-[#090910] border border-white/10 rounded-xl pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 hover:opacity-95 font-semibold text-sm text-white shadow-lg shadow-pink-500/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              <span>{busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Access */}
          <div className="mt-6 pt-5 border-t border-white/10">
            <p className="text-xs text-zinc-400 mb-2.5 text-center">Quick One-Click Access</p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => quickLogin('rahul@demo.com', 'demo123', '/discover')}
                className="py-2 px-2 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/25 text-xs font-medium text-violet-200 transition"
              >
                👨 Boy Demo
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => quickLogin('ananya@demo.com', 'demo123', '/discover')}
                className="py-2 px-2 rounded-xl bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/25 text-xs font-medium text-pink-200 transition"
              >
                👩 Girl Demo
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => quickLogin('admin@velvetchat.com', 'admin123', '/admin')}
                className="py-2 px-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-xs font-medium text-amber-200 flex items-center justify-center gap-1 transition"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
