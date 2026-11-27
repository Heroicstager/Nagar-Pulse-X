import {
  Activity,
  BarChart3,
  BookOpen,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileCheck2,
  GitBranch,
  Globe,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  Scale,
  Shield,
  Sliders,
  Sparkles,
  User,
  Wrench,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { type AppRoute, useApp } from '../context/AppContext';
import { useOnlineStatus } from '../hooks/usePWA';
import { OfflineIndicator, PWAInstallButton } from './PWAControls';

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.FC<{ className?: string }>;
  roles?: Array<'citizen' | 'analyst' | 'admin'>;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Command Centre', icon: LayoutDashboard },
  { id: 'map', label: 'City Map', icon: MapPin },
  { id: 'report', label: 'Report Issue', icon: PlusCircle },
  { id: 'evidence', label: 'AI Evidence Lab', icon: Camera },
  { id: 'domino', label: 'City Domino', icon: GitBranch },
  { id: 'optimizer', label: 'Optimizer', icon: Wrench },
  { id: 'simulator', label: 'Simulator', icon: Sliders },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

const SECONDARY_NAV: NavItem[] = [
  { id: 'my-reports', label: 'My Reports', icon: FileCheck2 },
  { id: 'profile', label: 'Profile & Units', icon: User },
  { id: 'admin', label: 'Admin & Audit', icon: Shield },
  { id: 'methodology', label: 'Methodology', icon: BookOpen },
  { id: 'legal', label: 'Privacy & Terms', icon: Scale },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    navigate,
    user,
    cities,
    activeCityId,
    setActiveCityId,
    logout,
    loginDemoPersona,
  } = useApp();
  const isOnline = useOnlineStatus();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const pageTitle =
    [...PRIMARY_NAV, ...SECONDARY_NAV].find((n) => n.id === route)?.label || 'Nagar Pulse X';

  const handleNav = (target: AppRoute) => {
    navigate(target);
    setMobileDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#050810] text-slate-100 flex flex-col lg:flex-row">
      {/* DESKTOP SIDEBAR */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-slate-800/80 bg-[#080D1A] transition-[width] duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-lg"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 shrink-0">
              <Activity className="h-4 w-4" />
            </span>
            {!collapsed && (
              <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
                Nagar Pulse X
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav aria-label="Primary intelligence modules" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-500">
                Intelligence Modules
              </div>
            )}
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>

          <div className="space-y-1 border-t border-slate-800/80 pt-4">
            {!collapsed && (
              <div className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-500">
                Governance & Account
              </div>
            )}
            {SECONDARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-800 text-white border border-slate-700'
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100 border border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-slate-800/80 p-3">
          {user ? (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#0D1424] px-3 py-2.5 border border-slate-800">
              {!collapsed && (
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-white">{user.name}</div>
                  <div className="truncate text-[11px] text-cyan-300 capitalize">{user.role}</div>
                </div>
              )}
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white shrink-0"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-3 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span>Sign In / Demo</span>}
            </button>
          )}
        </div>
      </aside>

      {/* MAIN COLUMN */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* TOP HEADER (Desktop 64px, Mobile compact 52px) */}
        <header className="sticky top-0 z-30 flex h-[52px] lg:h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#050810]/90 px-4 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="lg:hidden flex items-center gap-2 text-white font-display font-bold text-sm whitespace-nowrap shrink-0"
            >
              <Activity className="h-4 w-4 text-cyan-400" />
              <span>Nagar Pulse X</span>
            </button>
            <div className="hidden lg:flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap">Nagar Pulse X</span>
              <span className="text-slate-600">/</span>
              <span className="font-medium text-slate-100 truncate">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Configurable Global City Selector */}
            <label className="sr-only" htmlFor="global-city-select">
              Select active city
            </label>
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0C1222] px-2.5 py-1.5">
              <Globe className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
              <select
                id="global-city-select"
                value={activeCityId}
                onChange={(e) => setActiveCityId(e.target.value)}
                className="bg-transparent text-xs font-medium text-slate-100 focus:outline-none cursor-pointer"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#0B111E] text-slate-100">
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-400 whitespace-nowrap">
              <span
                className={`h-2 w-2 rounded-full ${
                  isOnline ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                }`}
              />
              {isOnline ? 'Online' : 'Offline'}
            </span>

            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>

            {!user ? (
              <button
                type="button"
                onClick={() => void loginDemoPersona('analyst')}
                className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 whitespace-nowrap shrink-0"
              >
                Quick Demo Sign-In
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="hidden md:inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0C1222] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-700 whitespace-nowrap shrink-0"
              >
                <span className="truncate max-w-[130px]">{user.name.split(' ')[0]}</span>
                <span className="text-slate-500">·</span>
                <span className="text-cyan-300 capitalize">{user.role}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden flex items-center justify-center rounded-lg p-2 text-slate-300 hover:bg-slate-800 min-h-[40px] min-w-[40px]"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* WORKSPACE VIEWPORT */}
        <main className="flex-1 px-4 py-5 pb-24 lg:px-8 lg:py-7 lg:pb-10 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR (Citizen-First Thumb Zone) */}
      <nav
        aria-label="Mobile citizen navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 h-16 border-t border-slate-800 bg-[#080D1A]/95 backdrop-blur-md"
      >
        {[
          { id: 'dashboard' as AppRoute, label: 'Nearby', icon: Compass },
          { id: 'report' as AppRoute, label: 'Report', icon: PlusCircle },
          { id: 'my-reports' as AppRoute, label: 'My Reports', icon: FileCheck2 },
          { id: 'domino' as AppRoute, label: 'Domino', icon: GitBranch },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = route === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNav(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors ${
                active ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[11px] font-medium tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* MOBILE FULL TOOLS DRAWER */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-xs h-full overflow-y-auto border-l border-slate-800 bg-[#080D1A] p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <span className="font-display text-base font-bold text-white">Nagar Pulse X</span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-1">
                {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => {
                  const Icon = item.icon;
                  const active = route === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium min-h-[44px] ${
                        active
                          ? 'bg-cyan-500/15 text-cyan-300'
                          : 'text-slate-300 hover:bg-slate-800/60'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-800 pt-4">
              <PWAInstallButton />
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileDrawerOpen(false);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 py-3 text-sm font-medium text-slate-200 min-h-[44px]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out ({user.role})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNav('auth')}
                  className="w-full rounded-xl bg-cyan-500 py-3 text-sm font-semibold text-slate-950 min-h-[44px]"
                >
                  Sign In / Demo Mode
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
};
