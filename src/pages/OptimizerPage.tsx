import { CheckCircle2, Info, Save, ShieldCheck, Wrench } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import type { InterventionCandidate, OptimizationPortfolioResult } from '../types';
import { formatCurrencyFromInr, formatLocalTime } from '../utils/formatters';

export const OptimizerPage: React.FC = () => {
  const {
    activeCityId,
    activeCity,
    user,
    loginDemoPersona,
    apiFetch,
    savedInterventions,
    refreshGovernanceData,
    refreshIssues,
    pushNotification,
    navigate,
  } = useApp();

  const [budgetInr, setBudgetInr] = useState<number>(1200000);
  const [result, setResult] = useState<OptimizationPortfolioResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const runOptimizer = useCallback(
    async (targetBudget: number) => {
      setLoading(true);
      try {
        const res = await fetch('/api/optimizer/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cityId: activeCityId, budgetInr: targetBudget }),
        });
        if (res.ok) {
          const data = (await res.json()) as { result: OptimizationPortfolioResult };
          setResult(data.result);
        }
      } finally {
        setLoading(false);
      }
    },
    [activeCityId]
  );

  useEffect(() => {
    void runOptimizer(budgetInr);
  }, [runOptimizer, budgetInr]);

  const handleSaveIntervention = async (cand: InterventionCandidate) => {
    setSavingId(cand.id);
    setSavedFeedback(null);
    try {
      if (!user) {
        await loginDemoPersona('analyst');
      }
      const res = await apiFetch('/api/interventions', {
        method: 'POST',
        body: JSON.stringify({
          issueId: cand.issueId,
          issueTitle: cand.issueTitle,
          actionTitle: cand.actionTitle,
          strategyType: cand.strategyType,
          estimatedCostInr: cand.estimatedCostInr,
          riskReductionPct: cand.riskReductionPct,
          priorityScore: cand.priorityScore,
          budgetLimitInr: budgetInr,
          reasoning: cand.reasoning,
        }),
      });
      if (!res.ok) {
        throw new Error('Failed to save intervention.');
      }
      await Promise.all([refreshGovernanceData(), refreshIssues()]);
      setSavedFeedback(`Saved "${cand.actionTitle}" to Intervention Ledger & Audit Trail.`);
      pushNotification({
        title: 'Intervention Record Saved',
        detail: `${cand.actionTitle} logged with Priority ${cand.priorityScore}.`,
        tone: 'success',
      });
    } catch (err) {
      setSavedFeedback(err instanceof Error ? err.message : 'Unable to save intervention.');
    } finally {
      setSavingId(null);
    }
  };

  const chartData =
    result?.selectedInterventions.slice(0, 6).map((item) => ({
      name: item.wardOrDistrict.split('·')[0].trim(),
      priority: item.priorityScore,
      riskReduction: item.riskReductionPct,
    })) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="text-xs font-medium text-emerald-300">
            Module 04 · Budget-Constrained Decision Engine
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            Preventive Intervention Optimizer
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-3xl">
            Rank repair options by severity, cascade reach, commuter exposure, and illustrative cost-efficiency. Solve for the highest aggregate risk reduction within your available budget.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('admin')}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0B111E] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-500/50 min-h-[42px] shrink-0"
        >
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          View Audit Trail ({savedInterventions.length})
        </button>
      </div>

      {/* BUDGET CONTROL + SUMMARY */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0B111E] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <label htmlFor="budget-slider" className="text-xs font-semibold text-white">
              Available Intervention Budget
            </label>
            <span className="font-mono text-lg font-bold tabular-nums text-cyan-300">
              {formatCurrencyFromInr(budgetInr, activeCity)}
            </span>
          </div>

          <input
            id="budget-slider"
            type="range"
            min={200000}
            max={4000000}
            step={50000}
            value={budgetInr}
            onChange={(e) => setBudgetInr(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />

          <div className="flex justify-between text-[11px] font-mono text-slate-400">
            <span>{formatCurrencyFromInr(200000, activeCity)}</span>
            <span>{formatCurrencyFromInr(2000000, activeCity)}</span>
            <span>{formatCurrencyFromInr(4000000, activeCity)}</span>
          </div>

          {result && (
            <div className="space-y-3 border-t border-slate-800 pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Allocated Portfolio Cost</span>
                <span className="font-mono font-semibold tabular-nums text-white">
                  {formatCurrencyFromInr(result.totalAllocatedInr, activeCity)} (
                  {result.budgetUtilizationPct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-cyan-400 transition-all duration-200"
                  style={{ width: `${Math.min(100, result.budgetUtilizationPct)}%` }}
                />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Aggregate Exposure-Weighted Reduction</span>
                <span className="font-mono font-semibold tabular-nums text-emerald-300">
                  {result.expectedAggregateRiskReductionPct}% ({result.totalMitigatedReu} /{' '}
                  {result.totalBaselineReu} REU)
                </span>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-800 bg-[#080D1A] p-3 text-[11px] text-slate-400 leading-relaxed">
            <div className="flex items-center gap-1.5 font-semibold text-slate-200 mb-1">
              <Info className="h-3.5 w-3.5 text-cyan-400" />
              Transparent Scoring Formula
            </div>
            {result?.scoringFormulaSummary ||
              'Weighted multi-criteria score normalized 0–100; costs are illustrative benchmark unit estimates.'}
          </div>
        </div>

        {/* PORTFOLIO COMPARISON CHART */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-white">
              Priority Score vs. Estimated Risk Reduction (%)
            </h2>
            {loading && <span className="text-xs text-cyan-300">Recalculating...</span>}
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1424',
                    borderColor: '#1E293B',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="priority" name="Priority Score" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="riskReduction"
                  name="Risk Reduction %"
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {savedFeedback && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{savedFeedback}</span>
        </div>
      )}

      {/* RECOMMENDED PORTFOLIO */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-white">
          Recommended Within-Budget Interventions ({result?.selectedInterventions.length || 0})
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {result?.selectedInterventions.map((cand) => (
            <div
              key={cand.id}
              className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-cyan-300">{cand.wardOrDistrict}</span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-300">
                    Priority {cand.priorityScore} / 100
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-base font-semibold text-white">
                  {cand.actionTitle}
                </h3>
                <p className="mt-1 text-xs text-slate-400">Target: {cand.issueTitle}</p>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{cand.reasoning}</p>
                <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg border border-slate-800 bg-[#080D1A] p-2.5 text-[10px] font-mono tabular-nums text-slate-300">
                  <div>Sev: {cand.scoreBreakdown.severityPts}</div>
                  <div>Cascade: {cand.scoreBreakdown.cascadePts}</div>
                  <div>Exp: {cand.scoreBreakdown.exposurePts}</div>
                  <div>Infra: {cand.scoreBreakdown.importancePts}</div>
                  <div>Conf: {cand.scoreBreakdown.confidencePts}</div>
                  <div>Eff: {cand.scoreBreakdown.efficiencyPts}</div>
                  <div className="col-span-3 border-t border-slate-800 pt-1 text-emerald-300">
                    Mitigated {cand.scoreBreakdown.mitigatedReu} / {cand.scoreBreakdown.baselineReu} REU
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">{cand.costBasisNote}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
                <div className="flex items-center gap-4 text-xs">
                  <div>
                    <span className="text-slate-400">Est. Cost: </span>
                    <span className="font-mono font-semibold tabular-nums text-white">
                      {formatCurrencyFromInr(cand.estimatedCostInr, activeCity)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Risk Cut: </span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-300">
                      -{cand.riskReductionPct}%
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={savingId === cand.id}
                  onClick={() => void handleSaveIntervention(cand)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 min-h-[40px]"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingId === cand.id ? 'Saving...' : 'Save Intervention Record'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ALTERNATIVE OPTIONS + SAVED LEDGER */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
          <h2 className="font-display text-base font-semibold text-white mb-3">
            Alternative / Deferred Options
          </h2>
          <div className="divide-y divide-slate-800/80">
            {result?.alternativeOptions.slice(0, 5).map((alt) => (
              <div key={alt.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-slate-200 truncate">{alt.actionTitle}</div>
                  <div className="text-slate-400 truncate">
                    {alt.wardOrDistrict} · Priority {alt.priorityScore}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <div className="text-white">
                    {formatCurrencyFromInr(alt.estimatedCostInr, activeCity)}
                  </div>
                  <div className="text-emerald-400">-{alt.riskReductionPct}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-base font-semibold text-white">
              Persisted Intervention Ledger
            </h2>
            <Wrench className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="divide-y divide-slate-800/80">
            {savedInterventions.slice(0, 5).map((item) => (
              <div key={item.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-white truncate">{item.actionTitle}</div>
                  <div className="text-slate-400 truncate">
                    {item.approvedBy} · {formatLocalTime(item.createdAt, activeCity?.timezone)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono tabular-nums text-cyan-300">
                    {formatCurrencyFromInr(item.estimatedCostInr, activeCity)}
                  </div>
                  <div className="text-emerald-400 capitalize">{item.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
