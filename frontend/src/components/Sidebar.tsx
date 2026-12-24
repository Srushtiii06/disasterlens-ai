import React from 'react';
import {
  BarChart3,
  Clock,
  Home,
  Info,
  LayoutDashboard,
  Menu,
  Satellite,
  ScanSearch,
  X,
} from 'lucide-react';
import type { NavPage } from '../types';

interface SidebarProps {
  currentPage: NavPage;
  onNavigate: (page: NavPage) => void;
  apiOnline: boolean | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'landing', label: 'Overview', description: 'Mission briefing', icon: Home },
  { id: 'dashboard', label: 'Dashboard', description: 'KPIs & status', icon: LayoutDashboard },
  { id: 'analyze', label: 'Analyze Damage', description: 'Upload & predict', icon: ScanSearch },
  { id: 'analytics', label: 'Model Analytics', description: '6 ML benchmarks', icon: BarChart3 },
  { id: 'history', label: 'Incident History', description: 'SQLite records', icon: Clock },
  { id: 'about', label: 'About Project', description: 'Methodology & data', icon: Info },
];

export function Sidebar({
  currentPage,
  onNavigate,
  apiOnline,
  mobileOpen,
  onCloseMobile,
  onOpenMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col border-r border-slate-800/80 bg-navy-950/95 backdrop-blur-xl">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-slate-800/70 px-5 py-5">
        <button
          type="button"
          onClick={() => {
            onNavigate('landing');
            onCloseMobile();
          }}
          className="flex items-center gap-3 text-left group"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 shadow-lg shadow-sky-900/50 transition group-hover:scale-105">
            <Satellite className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-bold tracking-tight text-white">DisasterLens</span>
              <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                AI
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Damage Assessment Suite</p>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav links */}
      <nav className="flex-1 space-y-1.5 px-3 py-5 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Navigation
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-150 ${
                active
                  ? 'border border-sky-400/50 bg-gradient-to-r from-sky-500/20 to-blue-600/15 text-white shadow-[0_0_18px_rgba(14,165,233,0.18)]'
                  : 'border border-transparent text-slate-400 hover:bg-navy-850/90 hover:text-slate-100'
              }`}
            >
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                  active
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'bg-navy-900 text-slate-400 group-hover:text-sky-300'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{item.label}</div>
                <div className="truncate text-[11px] text-slate-500">{item.description}</div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Status footer */}
      <div className="border-t border-slate-800/70 p-4">
        <div className="rounded-xl border border-slate-800 bg-navy-900/90 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">FastAPI Backend</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className={`h-2 w-2 rounded-full ${
                  apiOnline === null
                    ? 'bg-slate-500'
                    : apiOnline
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                      : 'bg-red-400'
                }`}
              />
              <span
                className={
                  apiOnline === null
                    ? 'text-slate-400'
                    : apiOnline
                      ? 'text-emerald-300'
                      : 'text-red-300'
                }
              >
                {apiOnline === null ? 'Checking…' : apiOnline ? 'Online' : 'Offline'}
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Models</span>
            <span className="font-mono text-slate-300">6 Scikit-learn + CV</span>
          </div>
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 px-2.5 py-1.5 text-[10px] leading-relaxed text-amber-200/80">
            ML benchmarks use original synthetic tabular data (200 rows).
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-navy-950/90 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-700">
            <Satellite className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-bold text-white">DisasterLens AI</span>
        </div>
        <button
          type="button"
          onClick={onOpenMobile}
          className="rounded-lg border border-slate-700/80 bg-navy-900 p-2 text-slate-300 hover:text-white"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative h-full w-72">{navContent}</div>
        </div>
      )}

      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:block lg:w-64">
        {navContent}
      </aside>
    </>
  );
}
