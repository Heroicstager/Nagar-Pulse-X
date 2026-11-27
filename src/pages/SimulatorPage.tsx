import { AlertTriangle, CloudRain, Sliders } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import type { SimulationOutcome, SimulationParams } from '../types';
import { formatCurrencyFromInr, formatRainfall } from '../utils/formatters';

export const SimulatorPage: React.FC = () => {
  const { activeCity, weather, unitSystem } = useApp();
  const [params, setParams] = useState<SimulationParams>({
    severity: 4,
    connectedProblems: 5,
    rainfallMmHr: 48,
    costMultiplier: 1.0,
    budgetInr: 750000,
    strategy: 'hybrid_preventive',
  });
  const [outcome, setOutcome] = useState<SimulationOutcome | null>(null);

  useEffect(() => {
    fetch('/api/simulator/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
      .then((r) => r.json())
      .then((d: { outcome: SimulationOutcome }) => {
        if (d.outcome) setOutcome(d.outcome);
      })
      .catch(() => {});
  }, [params]);

  const applyObservedRainfall = () => {
    if (!weather) return;
    setParams((p) => ({
      ...p,
      rainfallMmHr: Math.max(5, Math.round(weather.precipitationMm || 15)),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-amber-300">
            Module 05 · Hypothetical What-If Scenario Workbench (Not a Real-Time Forecast)
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            Prevention Simulator
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-3xl">
            Explore how rainfall stress, cascade chain depth, and repair strategies alter hypothetical infrastructure exposure and budget utilization.
          </p>
        </div>

        {weather && (
          <button
            type="button"
            onClick={applyObservedRainfall}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0B111E] px-4 py-2.5 text-xs font-medium text-cyan-300 hover:border-cyan-500/50 min-h-[42px] shrink-0"
          >
            <CloudRain className="h-4 w-4" />
            Load Current {activeCity?.name || 'City'} Rain (
            {formatRainfall(weather.precipitationMm, unitSystem)})
          </button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* CONTROLS PANEL */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0B111E] p-5 space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sliders className="h-4 w-4 text-cyan-400" />
            <span>Scenario Parameters</span>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-300">Trigger Issue Severity</span>
              <span className="font-mono tabular-nums text-cyan-300">{params.severity} / 5</span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              value={params.severity}
              onChange={(e) => setParams({ ...params, severity: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-300">Connected Cascade Links</span>
              <span className="font-mono tabular-nums text-cyan-300">
                {params.connectedProblems} nodes
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={6}
              value={params.connectedProblems}
              onChange={(e) =>
                setParams({ ...params, connectedProblems: Number(e.target.value) })
              }
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-300">Hypothetical Rainfall Intensity</span>
              <span className="font-mono tabular-nums text-cyan-300">
                {params.rainfallMmHr} mm/hr
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={120}
              step={5}
              value={params.rainfallMmHr}
              onChange={(e) => setParams({ ...params, rainfallMmHr: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-300">Available Scenario Budget</span>
              <span className="font-mono tabular-nums text-cyan-300">
                {formatCurrencyFromInr(params.budgetInr, activeCity)}
              </span>
            </div>
            <input
              type="range"
              min={100000}
              max={2500000}
              step={50000}
              value={params.budgetInr}
              onChange={(e) => setParams({ ...params, budgetInr: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-300">Cost Multiplier</span>
              <span className="font-mono tabular-nums text-cyan-300">
                {params.costMultiplier.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.5}
              step={0.05}
              value={params.costMultiplier}
              onChange={(e) => setParams({ ...params, costMultiplier: Number(e.target.value) })}
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">Repair Strategy</div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'none', label: 'No Intervention' },
                { id: 'emergency_clearance', label: 'Emergency Clearance' },
                { id: 'structural_retrofit', label: 'Structural Retrofit' },
                { id: 'hybrid_preventive', label: 'Hybrid Preventive' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    setParams({
                      ...params,
                      strategy: s.id as SimulationParams['strategy'],
                    })
                  }
                  className={`rounded-xl border px-3 py-2.5 text-xs font-medium text-left min-h-[42px] ${
                    params.strategy === s.id
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-[#080D1A] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RESULTS & BEFORE/AFTER COMPARISON */}
        <div className="lg:col-span-7 space-y-5">
          {outcome && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-4">
                  <div className="text-[11px] text-slate-400">Before Risk Index</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-rose-400">
                    {outcome.baselineRiskIndex}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-4">
                  <div className="text-[11px] text-slate-400">After Risk Index</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-300">
                    {outcome.postInterventionRiskIndex}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-4">
                  <div className="text-[11px] text-slate-400">Est. Risk Change</div>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-cyan-300">
                    -{outcome.riskReductionPct}%
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-4">
                  <div className="text-[11px] text-slate-400">Budget Utilization</div>
                  <div
                    className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                      outcome.withinBudget ? 'text-white' : 'text-amber-400'
                    }`}
                  >
                    {outcome.budgetUtilizationPct}%
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="font-display text-base font-semibold text-white">
                    Before vs. After Cascade Chain Exposure (Hypothetical)
                  </h2>
                  <span className="text-xs text-slate-400 font-mono tabular-nums">
                    Uncertainty ±{outcome.uncertaintyBandPct}%
                  </span>
                </div>
                <div className="h-[260px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={outcome.cascadeStages}
                      margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="stage" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} domain={[0, 100]} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0D1424',
                          borderColor: '#1E293B',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="beforeExposure"
                        name="Before Intervention"
                        stroke="#EF4444"
                        fill="#EF4444"
                        fillOpacity={0.2}
                      />
                      <Area
                        type="monotone"
                        dataKey="afterExposure"
                        name="After Intervention"
                        stroke="#10B981"
                        fill="#10B981"
                        fillOpacity={0.25}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Simulation Equations, Assumptions & Uncertainty Disclosure</span>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#080D1A] p-2.5 font-mono text-[11px] text-cyan-200 leading-relaxed">
                  {outcome.formulaSummary}
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {outcome.assumptions.map((a, idx) => (
                    <li key={idx}>• {a}</li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
