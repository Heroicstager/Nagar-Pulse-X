import { Globe, Sliders, User } from 'lucide-react';
import React from 'react';
import { PWAInstallButton } from '../components/PWAControls';
import { useApp } from '../context/AppContext';

export const ProfilePage: React.FC = () => {
  const {
    user,
    cities,
    activeCityId,
    activeCity,
    setActiveCityId,
    unitSystem,
    setUnitSystem,
    navigate,
    logout,
  } = useApp();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <div className="text-xs font-medium text-cyan-300">Account & Regional Preferences</div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
          User Profile & Global Units
        </h1>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
              <User className="h-5 w-5" />
            </span>
            <div>
              <div className="font-display text-lg font-semibold text-white">
                {user ? user.name : 'Guest Explorer'}
              </div>
              <div className="text-xs text-slate-400">
                {user ? `${user.email} · Role: ${user.role}` : 'Sign in to save personal reports'}
              </div>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-slate-700 bg-[#080D1A] px-4 py-2 text-xs font-medium text-slate-200 hover:border-rose-500/50"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Sign In / Demo Mode
            </button>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-city" className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-2">
              <Globe className="h-3.5 w-3.5 text-cyan-400" />
              Active Pilot / Reference City
            </label>
            <select
              id="prof-city"
              value={activeCityId}
              onChange={(e) => setActiveCityId(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white min-h-[44px]"
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}, {c.country} ({c.currencyCode})
                </option>
              ))}
            </select>
            {activeCity && (
              <p className="mt-1.5 text-[11px] text-slate-400">
                Timezone: {activeCity.timezone} · Monsoon Baseline: {activeCity.monsoonBaselineMm} mm/yr
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-2">
              <Sliders className="h-3.5 w-3.5 text-cyan-400" />
              Measurement Units
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void setUnitSystem('metric')}
                className={`rounded-xl border py-2.5 text-xs font-semibold min-h-[44px] ${
                  unitSystem === 'metric'
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-[#080D1A] text-slate-300'
                }`}
              >
                Metric (mm, °C, km/h)
              </button>
              <button
                type="button"
                onClick={() => void setUnitSystem('imperial')}
                className={`rounded-xl border py-2.5 text-xs font-semibold min-h-[44px] ${
                  unitSystem === 'imperial'
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-[#080D1A] text-slate-300'
                }`}
              >
                Imperial (in, °F, mph)
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-400">
            Install Nagar Pulse X as a Progressive Web App on desktop or mobile for quick field access.
          </div>
          <PWAInstallButton />
        </div>
      </div>
    </div>
  );
};
