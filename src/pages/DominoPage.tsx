import { GitBranch, Sliders } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { CityDominoGraph } from '../components/CityDominoGraph';
import { useApp } from '../context/AppContext';
import type { DominoGraphModel, InfrastructureIssue } from '../types';
import { CATEGORY_META, PROVENANCE_LABELS, severityLabel } from '../utils/formatters';

export const DominoPage: React.FC = () => {
  const { issues, selectedIssueId, setSelectedIssueId, navigate } = useApp();
  const [graph, setGraph] = useState<DominoGraphModel | null>(null);
  const [activeIssue, setActiveIssue] = useState<InfrastructureIssue | null>(null);
  const [loading, setLoading] = useState(false);

  const currentId = selectedIssueId || issues[0]?.id;

  useEffect(() => {
    if (!currentId) return;
    setLoading(true);
    fetch(`/api/domino/${encodeURIComponent(currentId)}`)
      .then((r) => r.json())
      .then((d: { graph?: DominoGraphModel; issue?: InfrastructureIssue }) => {
        if (d.graph) setGraph(d.graph);
        if (d.issue) setActiveIssue(d.issue);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="text-xs font-medium text-violet-300">
            Module 03 · Signature Innovation — City Domino Engine
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            Infrastructure Failure Cascade Explorer
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">
            Trace how localized infrastructure faults trigger cascading surface flooding, pavement deterioration, transit bottlenecks, and emergency access delays.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="domino-issue-select" className="sr-only">
            Select issue to model
          </label>
          <select
            id="domino-issue-select"
            value={currentId || ''}
            onChange={(e) => setSelectedIssueId(e.target.value)}
            className="max-w-xs sm:max-w-sm rounded-xl border border-slate-700 bg-[#0B111E] px-3.5 py-2.5 text-xs font-medium text-white min-h-[42px]"
          >
            {issues.map((iss) => (
              <option key={iss.id} value={iss.id}>
                [{CATEGORY_META[iss.category].shortLabel}] {iss.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => navigate('simulator')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0B111E] px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50 min-h-[42px]"
          >
            <Sliders className="h-3.5 w-3.5 text-cyan-400" />
            Simulate Rainfall Stress
          </button>
        </div>
      </div>

      {activeIssue && (
        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <GitBranch className="h-5 w-5 text-violet-400 shrink-0" />
            <div className="min-w-0">
              <div className="font-display text-base font-semibold text-white truncate">
                {activeIssue.title}
              </div>
              <div className="text-xs text-slate-400">
                {activeIssue.wardOrDistrict} ·{' '}
                <span className={severityLabel(activeIssue.severity).colorClass}>
                  {severityLabel(activeIssue.severity).text}
                </span>{' '}
                · {PROVENANCE_LABELS[activeIssue.dataProvenance]}
              </div>
            </div>
          </div>
          <div className="text-xs text-slate-300 font-mono tabular-nums">
            ~{activeIssue.populationAffectedEst.toLocaleString()} exposed commuters
          </div>
        </div>
      )}

      {loading && !graph ? (
        <div className="h-[420px] rounded-2xl border border-slate-800 bg-[#0B111E] flex items-center justify-center text-sm text-slate-400">
          Building City Domino dependency graph...
        </div>
      ) : graph ? (
        <CityDominoGraph
          graph={graph}
          onOptimizeAtNode={() => navigate('optimizer')}
        />
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-8 text-sm text-slate-400">
          Select an issue to inspect its City Domino failure chain.
        </div>
      )}
    </div>
  );
};
