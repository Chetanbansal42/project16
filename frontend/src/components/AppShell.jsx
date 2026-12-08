import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Mic,
  BookOpen,
  Code2,
  History,
  ShieldCheck,
  UserCircle,
  LogOut,
  Menu,
  X,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_LINKS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/interview', label: 'AI Mock Interview', icon: Mic },
  { to: '/resume', label: 'Resume Analyzer', icon: FileText },
  { to: '/questions', label: 'Question Bank', icon: BookOpen },
  { to: '/coding', label: 'Coding Arena', icon: Code2 },
  { to: '/history', label: 'Interview History', icon: History },
  { to: '/profile', label: 'Profile', icon: UserCircle }
];

export function BrandLogo({ size = 'md' }) {
  const dim = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`${dim} flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-violet-500 to-cyan-400 shadow-lg shadow-blue-500/25`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M4 12h3l2-5 4 10 2-5h5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div>
        <div className="font-display text-base font-bold tracking-tight text-white">
          INTERVIEW<span className="text-cyan-400">IQ</span>
        </div>
        <div className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
          AI Prep Platform
        </div>
      </div>
    </div>
  );
}

export default function AppShell({ children }) {
  const { user, aiStatus, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const links = user?.role === 'admin'
    ? [...NAV_LINKS, { to: '/admin', label: 'Admin Panel', icon: ShieldCheck }]
    : NAV_LINKS;

  return (
    <div className="iq-bg-mesh flex min-h-screen flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-[#090D18]/90 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Link to="/dashboard">
          <BrandLogo size="sm" />
        </Link>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-white/10 bg-slate-900 p-2 text-slate-200"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'fixed inset-y-0 left-0 z-50 flex' : 'hidden'
        } w-64 shrink-0 flex-col border-r border-white/10 bg-[#111827]/95 backdrop-blur-xl lg:sticky lg:top-0 lg:flex lg:h-screen`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
            <BrandLogo />
          </Link>
          <button onClick={() => setMobileOpen(false)} className="text-slate-400 lg:hidden">
            <X size={18} />
          </button>
        </div>

        {/* AI Mode Status Pill */}
        <div className="px-4 pt-4">
          <div
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
              aiStatus.configured
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
            }`}
          >
            <Sparkles size={14} className="shrink-0" />
            <span className="truncate">{aiStatus.configured ? 'Gemini Live AI' : 'Demo Mode Active'}</span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600/25 via-violet-600/20 to-cyan-500/10 text-white ring-1 ring-blue-500/40'
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                  }`
                }
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-xl border border-white/10 bg-[#090D18]/80 p-3">
            <div className="truncate text-sm font-semibold text-white">{user?.name}</div>
            <div className="truncate text-xs text-slate-400">{user?.email}</div>
            <span
              className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                user?.role === 'admin'
                  ? 'bg-violet-500/20 text-violet-300'
                  : 'bg-cyan-500/20 text-cyan-300'
              }`}
            >
              {user?.role}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
