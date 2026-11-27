import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Camera,
  CloudRain,
  GitBranch,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Sliders,
  Wrench,
} from 'lucide-react';
import React from 'react';
import { CityMapWidget } from '../components/CityMapWidget';
import { useApp } from '../context/AppContext';
import {
  CATEGORY_META,
  formatCurrencyFromInr,
  formatLocalTime,
  formatRainfall,
  formatTemperature,
  PROVENANCE_LABELS,
  severityLabel,
  STATUS_META,
} from '../utils/formatters';

export const DashboardPage: React.FC = () => {
  const {
    activeCity,
    issues,
    weather,
    unitSystem,
    savedInterventions,
    auditLogs,
    notifications,
    navigate,
    user,
    loginDemoPersona,
  } = useApp();

  const activeIssues = issues.filter((i) => i.status !== 'resolved');
  const criticalCount = activeIssues.filter((i) => i.severity >= 4).length;
  const totalExposure = activeIssues.reduce((sum, i) => sum + i.populationAffectedEst, 0);
  const topHotspot = [...activeIssues].sort((a, b) => b.severity - a.severity)[0];

  const handleDemoChecklistStep = async () => {
    if (!user) {
      await loginDemoPersona('analyst');
    }
    navigate('report');
  };

  return (
    <div className="space-y-6">
      {/* MOBILE CITIZEN EXPERIENCE HERO (Visible < lg) */}
      <section className="lg:hidden space-y-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
          <div className="text-xs font-medium text-cyan-300">
            {activeCity?.name || 'Mumbai'} Citizen Field Mode
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">
            Spot a Hazard. Prevent the Cascade.
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Capture a street photo, pin your location, and trace downstream flooding or traffic risks in seconds.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => navigate('report')}
              className="flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-slate-950 min-h-[48px]"
            >
              <PlusCircle className="h-4 w-4" />
              Report Issue
            </button>
            <button
              type="button"
              onClick={() => navigate('evidence')}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#080D1A] px-4 py-3 text-sm font-medium text-white min-h-[48px]"
            >
              <Camera className="h-4 w-4 text-cyan-400" />
              Scan Photo
            </button>
          </div>
        </div>

        {/* Mobile Weather + Quick Metrics */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-4">
            <div className="text-[11px] text-slate-400">Active Hotspots</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
              {activeIssues.length}
            </div>
            <div className="mt-1 text-[11px] text-amber-300">{criticalCount} high severity</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-4">
            <div className="text-[11px] text-slate-400">Live Precipitation</div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-cyan-300">
              {weather ? formatRainfall(weather.precipitationMm, unitSystem) : '0.0 mm'}
            </div>
            <div className="mt-1 truncate text-[11px] text-slate-400">
              {weather?.conditionLabel || 'Open-Meteo'}
            </div>
          </div>
        </div>

        {/* Mobile Nearby Issues Tap List */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="font-display text-base font-semibold text-white">
              Nearby Active Issues
            </h2>
            <button
              type="button"
              onClick={() => navigate('map')}
              className="text-xs font-medium text-cyan-300"
            >
              Open Map
            </button>
          </div>
          <div className="divide-y divide-slate-800/80">
            {activeIssues.slice(0, 5).map((issue) => {
              const cat = CATEGORY_META[issue.category];
              const stat = STATUS_META[issue.status];
              return (
                <button
                  key={issue.id}
                  type="button"
                  onClick={() => navigate('domino', { issueId: issue.id })}
                  className="w-full py-3.5 text-left flex items-start justify-between gap-3 min-h-[56px]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{issue.title}</div>
                    <div className="mt-1 text-[11px] text-slate-400 truncate">
                      {cat.shortLabel} · {issue.wardOrDistrict} ·{' '}
                      <span className={stat.textClass}>{stat.label}</span>
                    </div>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-amber-300 shrink-0">
                    {issue.severity}/5
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* DESKTOP COMMAND CENTRE HEADER (Visible lg+) */}
      <div className="hidden lg:flex items-end justify-between gap-6">
        <div>
          <div className="text-xs font-medium text-cyan-300">
            {activeCity?.name || 'Mumbai'} Intelligence Command Centre ·{' '}
            {activeCity?.timezone || 'Asia/Kolkata'}
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
            Urban Cascade Overview
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">
            {activeCity?.dataContextNote}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => void handleDemoChecklistStep()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0C1222] px-4 py-2.5 text-xs font-semibold text-slate-100 hover:border-cyan-500/50 whitespace-nowrap"
          >
            <PlusCircle className="h-4 w-4 text-cyan-400" />
            Log Field Report
          </button>
          <button
            type="button"
            onClick={() => navigate('optimizer')}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 whitespace-nowrap"
          >
            <Wrench className="h-4 w-4" />
            Optimize Budget
          </button>
        </div>
      </div>

      {/* 4-KPI COMMAND STRIP (Desktop) */}
      <div className="hidden lg:grid grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
          <div className="text-xs text-slate-400">Active Infrastructure Hotspots</div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-white">
            {activeIssues.length}
          </div>
          <div className="mt-2 text-xs text-amber-300">
            {criticalCount} critical or high-severity nodes
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
          <div className="text-xs text-slate-400">Est. Commuter Exposure</div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-white">
            {(totalExposure / 1000).toFixed(0)}k
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Indicative corridor catchment across active wards
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Current Weather ({activeCity?.name || 'Mumbai'})</span>
            <CloudRain className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-cyan-300">
            {weather ? formatTemperature(weather.temperatureC, unitSystem) : '--'}
          </div>
          <div className="mt-2 text-xs text-slate-400 truncate">
            {weather
              ? `${formatRainfall(weather.precipitationMm, unitSystem)} · ${weather.source}`
              : 'Loading Open-Meteo...'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
          <div className="text-xs text-slate-400">Saved Interventions</div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-emerald-300">
            {savedInterventions.length}
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {auditLogs.length} immutable audit trail events
          </div>
        </div>
      </div>

      {/* DESKTOP MAIN WORKSPACE SPLIT: MAP + PRIORITY CASCADE */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">
              Spatial Risk Distribution
            </h2>
            <button
              type="button"
              onClick={() => navigate('map')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
            >
              <span>Full Map & Filters</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <CityMapWidget
            centerLat={activeCity?.lat ?? 19.045}
            centerLng={activeCity?.lng ?? 72.862}
            zoom={activeCity?.zoom ?? 12}
            issues={issues}
            selectedIssueId={topHotspot?.id}
            onSelectIssue={(iss) => navigate('domino', { issueId: iss.id })}
            heightClass="h-[340px] lg:h-[390px]"
          />
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-violet-300">Priority Cascade Watch</span>
                <span className="text-slate-400">
                  {topHotspot ? PROVENANCE_LABELS[topHotspot.dataProvenance] : 'Demo'}
                </span>
              </div>
              {topHotspot ? (
                <>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white">
                    {topHotspot.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    {topHotspot.wardOrDistrict} ·{' '}
                    <span className={severityLabel(topHotspot.severity).colorClass}>
                      {severityLabel(topHotspot.severity).text}
                    </span>
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    {topHotspot.description}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-300">
                    <span className="rounded-lg border border-slate-800 bg-[#080D1A] px-2.5 py-1">
                      1. Inlet Blocked
                    </span>
                    <span className="text-slate-500 self-center">→</span>
                    <span className="rounded-lg border border-slate-800 bg-[#080D1A] px-2.5 py-1">
                      2. Ponding
                    </span>
                    <span className="text-slate-500 self-center">→</span>
                    <span className="rounded-lg border border-slate-800 bg-[#080D1A] px-2.5 py-1">
                      3. Transit Delay
                    </span>
                  </div>
                </>
              ) : (
                <p className="mt-3 text-sm text-slate-400">
                  No active hotspots logged for this city yet.
                </p>
              )}
            </div>

            {topHotspot && (
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('domino', { issueId: topHotspot.id })}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-500/20 border border-violet-500/40 px-3 py-2.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/30 min-h-[42px]"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  Open City Domino
                </button>
                <button
                  type="button"
                  onClick={() => navigate('simulator')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#080D1A] px-3 py-2.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50 min-h-[42px]"
                >
                  <Sliders className="h-3.5 w-3.5 text-cyan-400" />
                  Run What-If
                </button>
              </div>
            )}
          </div>

          {/* In-App Notifications & Recent Governance Feed */}
          <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-white mb-3">
              <span className="inline-flex items-center gap-2">
                <Bell className="h-3.5 w-3.5 text-cyan-400" />
                Recent Updates & Audit Signals
              </span>
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="text-cyan-300 font-medium hover:text-cyan-200"
              >
                View Audit
              </button>
            </div>
            <div className="space-y-2.5">
              {notifications.slice(0, 2).map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-slate-800/80 bg-[#080D1A] p-3 text-xs"
                >
                  <div className="font-medium text-slate-100">{n.title}</div>
                  <div className="mt-0.5 text-slate-400">{n.detail}</div>
                </div>
              ))}
              {savedInterventions[0] && (
                <div className="rounded-xl border border-slate-800/80 bg-[#080D1A] p-3 text-xs flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-emerald-300 truncate">
                      {savedInterventions[0].actionTitle}
                    </div>
                    <div className="text-slate-400 truncate">
                      {formatCurrencyFromInr(savedInterventions[0].estimatedCostInr, activeCity)} ·{' '}
                      {formatLocalTime(savedInterventions[0].createdAt, activeCity?.timezone)}
                    </div>
                  </div>
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* LIVE COMPETITION WALKTHROUGH STRIP */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                End-to-End Mumbai Demo Pipeline
              </h2>
              <p className="text-xs text-slate-400">
                1. Report Drain Blockage → 2. AI Evidence Scan → 3. City Domino Graph → 4. Budget Optimizer → 5. Prevention Simulator → 6. Audit Trail
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('report')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 min-h-[40px]"
            >
              <MapPin className="h-3.5 w-3.5" />
              Start Step 1: Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
