import { CloudRain, GitBranch, MapPin, PlusCircle, Search, SlidersHorizontal } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { CityMapWidget } from '../components/CityMapWidget';
import { useApp } from '../context/AppContext';
import type { InfrastructureIssue, IssueCategory, IssueStatus } from '../types';
import {
  CATEGORY_META,
  formatLocalTime,
  formatRainfall,
  formatTemperature,
  formatWind,
  PROVENANCE_LABELS,
  severityLabel,
  STATUS_META,
} from '../utils/formatters';

export const MapPage: React.FC = () => {
  const {
    activeCity,
    issues,
    weather,
    unitSystem,
    selectedIssueId,
    setSelectedIssueId,
    navigate,
  } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<'all' | IssueCategory>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'high' | 'critical'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | IssueStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{ label: string; lat: number; lng: number }>
  >([]);
  const [searchSource, setSearchSource] = useState<string>('');
  const [mapFocus, setMapFocus] = useState<{ lat: number; lng: number; zoom: number } | null>(null);
  const [searching, setSearching] = useState(false);

  const filteredIssues = useMemo(() => {
    return issues.filter((i) => {
      if (categoryFilter !== 'all' && i.category !== categoryFilter) return false;
      if (severityFilter === 'high' && i.severity < 4) return false;
      if (severityFilter === 'critical' && i.severity < 5) return false;
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      return true;
    });
  }, [issues, categoryFilter, severityFilter, statusFilter]);

  const activeIssue: InfrastructureIssue | undefined =
    filteredIssues.find((i) => i.id === selectedIssueId) || filteredIssues[0];

  const handleGeocode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length < 2) return;
    setSearching(true);
    try {
      const res = await fetch(
        `/api/geocode?q=${encodeURIComponent(searchQuery.trim())}&city=${encodeURIComponent(
          activeCity?.name || 'Mumbai'
        )}`
      );
      if (res.ok) {
        const d = (await res.json()) as {
          source: string;
          results: Array<{ label: string; lat: number; lng: number }>;
        };
        setSearchResults(d.results || []);
        setSearchSource(d.source || '');
      }
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-cyan-300">
            Module 01 · Urban Spatial Intelligence ({activeCity?.name || 'Mumbai'})
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            City Infrastructure Map
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('report')}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 min-h-[42px] shrink-0"
        >
          <PlusCircle className="h-4 w-4" />
          Report Issue at Location
        </button>
      </div>

      {/* SEARCH + FILTERS BAR */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-4 space-y-3">
        <div className="grid gap-3 lg:grid-cols-12">
          <form onSubmit={(e) => void handleGeocode(e)} className="lg:col-span-5 flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search landmarks in ${activeCity?.name || 'Mumbai'} (e.g. Dadar, Hindmata)...`}
                className="w-full rounded-xl border border-slate-700 bg-[#070B14] pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none min-h-[40px]"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="rounded-xl border border-slate-700 bg-[#080D1A] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/50 min-h-[40px] shrink-0"
            >
              {searching ? 'Searching...' : 'Locate'}
            </button>
          </form>

          <div className="lg:col-span-7 flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-400 shrink-0 hidden sm:block" />
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | IssueCategory)}
              className="rounded-xl border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-slate-100 min-h-[40px]"
            >
              <option value="all">All Categories</option>
              {(Object.keys(CATEGORY_META) as IssueCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_META[cat].label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by severity"
              value={severityFilter}
              onChange={(e) =>
                setSeverityFilter(e.target.value as 'all' | 'high' | 'critical')
              }
              className="rounded-xl border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-slate-100 min-h-[40px]"
            >
              <option value="all">All Severities</option>
              <option value="high">High & Critical (4–5)</option>
              <option value="critical">Critical Only (5/5)</option>
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | IssueStatus)}
              className="rounded-xl border border-slate-700 bg-[#070B14] px-3 py-2 text-xs text-slate-100 min-h-[40px]"
            >
              <option value="all">All Statuses</option>
              {(Object.keys(STATUS_META) as IssueStatus[]).map((st) => (
                <option key={st} value={st}>
                  {STATUS_META[st].label}
                </option>
              ))}
            </select>

            <span className="text-xs text-slate-400 font-mono tabular-nums ml-auto">
              {filteredIssues.length} markers
            </span>
          </div>
        </div>

        {searchResults.length > 0 && (
          <div className="border-t border-slate-800 pt-2.5">
            <div className="text-[11px] text-slate-400 mb-1.5">
              Geocoding results ({searchSource}):
            </div>
            <div className="flex flex-wrap gap-2">
              {searchResults.map((res, idx) => (
                <button
                  key={`${res.lat}-${idx}`}
                  type="button"
                  onClick={() => {
                    setMapFocus({ lat: res.lat, lng: res.lng, zoom: 15 });
                    setSearchResults([]);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#080D1A] px-2.5 py-1.5 text-xs text-slate-200 hover:border-cyan-400"
                >
                  <MapPin className="h-3 w-3 text-cyan-400 shrink-0" />
                  <span className="truncate max-w-[260px]">{res.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MAP + DETAIL PANEL */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-3">
          <CityMapWidget
            centerLat={mapFocus?.lat ?? activeCity?.lat ?? 19.045}
            centerLng={mapFocus?.lng ?? activeCity?.lng ?? 72.862}
            zoom={mapFocus?.zoom ?? activeCity?.zoom ?? 12}
            issues={filteredIssues}
            selectedIssueId={activeIssue?.id}
            onSelectIssue={(iss) => {
              setSelectedIssueId(iss.id);
              setMapFocus({ lat: iss.lat, lng: iss.lng, zoom: 14 });
            }}
            heightClass="h-[420px] lg:h-[540px]"
          />

          {/* Weather Context Strip */}
          {weather && (
            <div className="rounded-xl border border-slate-800 bg-[#0B111E] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-200">
                <CloudRain className="h-4 w-4 text-cyan-400" />
                <span className="font-medium">{weather.conditionLabel}</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono tabular-nums">
                  {formatTemperature(weather.temperatureC, unitSystem)}
                </span>
                <span className="text-slate-500">·</span>
                <span className="font-mono tabular-nums">
                  Rain: {formatRainfall(weather.precipitationMm, unitSystem)} ({weather.rainProbabilityPct}% prob)
                </span>
                <span className="text-slate-500">·</span>
                <span className="font-mono tabular-nums">
                  Wind: {formatWind(weather.windKph, unitSystem)}
                </span>
              </div>
              <span className="text-[11px] text-slate-400">Source: {weather.source}</span>
            </div>
          )}
        </div>

        {/* Selected Issue Details */}
        <div className="lg:col-span-4 space-y-4">
          {activeIssue ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className={STATUS_META[activeIssue.status].textClass}>
                  {STATUS_META[activeIssue.status].label}
                </span>
                <span className="text-slate-400">
                  {PROVENANCE_LABELS[activeIssue.dataProvenance]}
                </span>
              </div>

              <h2 className="font-display text-lg font-semibold text-white">
                {activeIssue.title}
              </h2>

              <div className="text-xs text-slate-400 space-y-1">
                <div>{CATEGORY_META[activeIssue.category].label}</div>
                <div>{activeIssue.wardOrDistrict}</div>
                <div className="font-mono tabular-nums text-[11px] text-slate-500">
                  {activeIssue.lat.toFixed(4)}, {activeIssue.lng.toFixed(4)} ·{' '}
                  {formatLocalTime(activeIssue.createdAt, activeCity?.timezone)}
                </div>
              </div>

              {activeIssue.photoUrl && (
                <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#070B14]">
                  <img
                    src={activeIssue.photoUrl}
                    alt={activeIssue.title}
                    referrerPolicy="no-referrer"
                    className="h-44 w-full object-cover"
                  />
                </div>
              )}

              <p className="text-sm leading-relaxed text-slate-300">{activeIssue.description}</p>

              <div className="grid grid-cols-2 gap-3 border-t border-slate-800 pt-3 text-xs">
                <div>
                  <div className="text-slate-400">Severity</div>
                  <div className={`mt-0.5 font-semibold ${severityLabel(activeIssue.severity).colorClass}`}>
                    {severityLabel(activeIssue.severity).text}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Exposed Commuters</div>
                  <div className="mt-0.5 font-mono font-semibold tabular-nums text-white">
                    ~{activeIssue.populationAffectedEst.toLocaleString()}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('domino', { issueId: activeIssue.id })}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-violet-400 min-h-[44px]"
              >
                <GitBranch className="h-4 w-4" />
                Inspect City Domino Chain
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-6 text-sm text-slate-400">
              No issues match the selected filters. Adjust filters or submit a new field report.
            </div>
          )}

          {/* Compact List of Filtered Markers */}
          <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-4 max-h-[260px] overflow-y-auto">
            <div className="text-xs font-semibold text-slate-300 mb-2">
              Corridor List ({filteredIssues.length})
            </div>
            <div className="divide-y divide-slate-800/70">
              {filteredIssues.map((iss) => (
                <button
                  key={iss.id}
                  type="button"
                  onClick={() => {
                    setSelectedIssueId(iss.id);
                    setMapFocus({ lat: iss.lat, lng: iss.lng, zoom: 14 });
                  }}
                  className={`w-full py-2.5 text-left transition-colors ${
                    iss.id === activeIssue?.id ? 'text-cyan-300' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-medium truncate">{iss.title}</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {iss.wardOrDistrict} · Severity {iss.severity}/5
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
