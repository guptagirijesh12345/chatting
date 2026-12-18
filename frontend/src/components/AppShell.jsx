import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Flame, Heart, MessageCircle, User, ShieldCheck, LogOut, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { to: '/discover', label: 'Discover', icon: Flame },
    { to: '/matches', label: 'Matches', icon: Heart },
    { to: '/chat', label: 'Chats', icon: MessageCircle },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#090910] text-zinc-100 flex flex-col md:flex-row select-none md:select-auto">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 lg:w-64 h-full overflow-y-auto flex-col border-r border-white/10 bg-[#0D0D17]/90 backdrop-blur-xl shrink-0">
        <div className="p-6 flex items-center gap-3 border-b border-white/10">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center shadow-lg shadow-pink-500/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-tight bg-gradient-to-r from-white to-pink-200 bg-clip-text text-transparent">
              VelvetChat
            </h1>
            <p className="text-xs text-zinc-400">Nearby Connections</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600/25 to-pink-600/20 text-white border border-violet-500/30 shadow-sm'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </NavLink>
          ))}

          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className="flex items-center gap-3 px-4 py-3 mt-4 rounded-xl text-sm font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20 hover:bg-amber-500/20 transition-all"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>Admin Panel</span>
            </NavLink>
          )}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5">
            <Avatar src={user?.avatar} name={user?.name} size="sm" online />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate">{user?.name}</p>
              <p className="text-xs text-zinc-400 capitalize">
                {user?.gender} · {user?.city}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-2 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden shrink-0 flex items-center justify-between px-4 py-3 pt-safe border-b border-white/10 bg-[#0D0D17]/95 backdrop-blur-xl z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-base">VelvetChat</span>
        </div>
        <div className="flex items-center gap-2">
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30"
            >
              Admin
            </NavLink>
          )}
          <Avatar src={user?.avatar} name={user?.name} size="xs" online />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 min-h-0 overflow-y-auto pb-16 md:pb-0 flex flex-col">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0D0D17]/95 backdrop-blur-xl border-t border-white/10 flex items-center justify-around pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] px-2">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 px-4 py-1.5 rounded-2xl text-[11px] font-medium transition-all active:scale-95 ${
                isActive ? 'text-pink-400 bg-pink-500/10' : 'text-zinc-400 hover:text-zinc-200'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
