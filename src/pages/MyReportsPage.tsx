import { FileCheck2, GitBranch, PlusCircle } from 'lucide-react';
import React from 'react';
import { useApp } from '../context/AppContext';
import {
  CATEGORY_META,
  formatLocalTime,
  PROVENANCE_LABELS,
  STATUS_META,
} from '../utils/formatters';

export const MyReportsPage: React.FC = () => {
  const { issues, user, activeCity, navigate } = useApp();

  const myIssues = user
    ? issues.filter((i) => i.reporterId === user.id || i.dataProvenance === 'user-submitted')
    : issues.filter((i) => i.dataProvenance === 'user-submitted');

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-cyan-300">Citizen Submission Tracker</div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            My Reports
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Track status progression, verification notes, and City Domino chains for submitted infrastructure reports.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('report')}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 min-h-[42px] shrink-0"
        >
          <PlusCircle className="h-4 w-4" />
          New Report
        </button>
      </div>

      {myIssues.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-8 text-center space-y-4">
          <FileCheck2 className="h-8 w-8 text-slate-500 mx-auto" />
          <h2 className="font-display text-lg font-semibold text-white">
            No Personal Reports Submitted Yet
          </h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            {user
              ? 'Submit your first street-level infrastructure photograph to track verification and preventive planning here.'
              : 'Sign in or launch Demo Citizen mode and submit an issue to see your personal submission timeline.'}
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('report')}
              className="rounded-xl bg-cyan-500 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 min-h-[42px]"
            >
              Submit First Report
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => navigate('auth')}
                className="rounded-xl border border-slate-700 bg-[#080D1A] px-5 py-2.5 text-xs font-medium text-white min-h-[42px]"
              >
                Sign In / Demo Mode
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {myIssues.map((issue) => (
            <div
              key={issue.id}
              className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className={STATUS_META[issue.status].textClass}>
                    {STATUS_META[issue.status].label}
                  </span>
                  <span className="text-slate-400">
                    {formatLocalTime(issue.createdAt, activeCity?.timezone)}
                  </span>
                </div>
                <h2 className="font-display text-base font-semibold text-white">{issue.title}</h2>
                <div className="text-xs text-slate-400">
                  {CATEGORY_META[issue.category].label} · {issue.wardOrDistrict} ·{' '}
                  {PROVENANCE_LABELS[issue.dataProvenance]}
                </div>
                {issue.photoUrl && (
                  <img
                    src={issue.photoUrl}
                    alt={issue.title}
                    referrerPolicy="no-referrer"
                    className="h-36 w-full rounded-xl object-cover border border-slate-800 mt-2"
                  />
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                <span className="font-mono text-xs tabular-nums text-amber-300">
                  Severity {issue.severity}/5
                </span>
                <button
                  type="button"
                  onClick={() => navigate('domino', { issueId: issue.id })}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 hover:text-violet-200"
                >
                  <GitBranch className="h-3.5 w-3.5" />
                  Inspect Domino Chain
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
