import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Bot,
  MessageSquareText,
  Settings,
  ArrowLeft,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const links = [
    { to: '/admin', end: true, label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/ai-profiles', label: 'AI Profiles', icon: Bot },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/chats', label: 'Chat Inspector', icon: MessageSquareText },
    { to: '/admin/settings', label: 'AI Brain & LLM', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#090910] text-zinc-100 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-white/10 bg-[#0D0D17] flex flex-col shrink-0">
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-sm">VelvetChat Admin</h1>
              <p className="text-[11px] text-zinc-400">Control Center</p>
            </div>
          </div>
        </div>

        <nav className="p-3 flex md:flex-col gap-1.5 overflow-x-auto">
          {links.map(({ to, end, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600/25 to-pink-600/20 text-white border border-violet-500/30'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex flex-col gap-2 p-4 mt-auto border-t border-white/10">
          <button
            onClick={() => navigate('/discover')}
            className="w-full py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-zinc-200 flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Open User Website
          </button>
          <button
            onClick={() => {
              logout();
              navigate('/auth');
            }}
            className="w-full py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-xs font-medium text-rose-300 flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
