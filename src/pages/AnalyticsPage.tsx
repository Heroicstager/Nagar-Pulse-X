import { Download, FileSpreadsheet } from 'lucide-react';
import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import type { DataProvenance, IssueCategory } from '../types';
import { CATEGORY_META, PROVENANCE_LABELS, STATUS_META } from '../utils/formatters';

export const AnalyticsPage: React.FC = () => {
  const { issues, activeCity, savedInterventions, navigate } = useApp();

  const categoryCounts = useMemo(() => {
    const map = new Map<IssueCategory, number>();
    for (const i of issues) {
      map.set(i.category, (map.get(i.category) ?? 0) + 1);
    }
    return (Object.keys(CATEGORY_META) as IssueCategory[]).map((cat) => ({
      category: CATEGORY_META[cat].shortLabel,
      count: map.get(cat) ?? 0,
      color: CATEGORY_META[cat].accentColor,
    }));
  }, [issues]);

  const provenanceCounts = useMemo(() => {
    const map = new Map<DataProvenance, number>();
    for (const i of issues) {
      map.set(i.dataProvenance, (map.get(i.dataProvenance) ?? 0) + 1);
    }
    return (Array.from(map.entries()) as Array<[DataProvenance, number]>).map(
      ([key, value]) => ({
        name: PROVENANCE_LABELS[key],
        value,
      })
    );
  }, [issues]);

  const handleExportCsv = () => {
    const headers = [
      'id',
      'title',
      'category',
      'severity',
      'status',
      'ward',
      'lat',
      'lng',
      'provenance',
      'createdAt',
    ];
    const rows = issues.map((i) =>
      [
        i.id,
        `"${i.title.replace(/"/g, '""')}"`,
        i.category,
        i.severity,
        i.status,
        `"${i.wardOrDistrict.replace(/"/g, '""')}"`,
        i.lat,
        i.lng,
        i.dataProvenance,
        i.createdAt,
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nagar-pulse-x-${activeCity?.id || 'city'}-issues.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium text-cyan-300">
            Reports & Governance Analytics · {activeCity?.name || 'Mumbai'}
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
            Corridor Intelligence & Provenance
          </h1>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0B111E] px-4 py-2.5 text-xs font-semibold text-white hover:border-cyan-500/50 min-h-[42px] shrink-0"
        >
          <Download className="h-4 w-4 text-cyan-400" />
          Export Issues CSV
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
          <h2 className="font-display text-base font-semibold text-white mb-4">
            Reported Issues by Infrastructure Category
          </h2>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryCounts} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="category" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1424',
                    borderColor: '#1E293B',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Issues" radius={[4, 4, 0, 0]}>
                  {categoryCounts.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0B111E] p-5">
          <h2 className="font-display text-base font-semibold text-white mb-4">
            Data Provenance Breakdown
          </h2>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={provenanceCounts}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {provenanceCounts.map((_entry, idx) => (
                    <Cell
                      key={idx}
                      fill={['#06B6D4', '#8B5CF6', '#10B981'][idx % 3]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1424',
                    borderColor: '#1E293B',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 text-xs">
            {provenanceCounts.map((p, idx) => (
              <div key={p.name} className="flex justify-between text-slate-300">
                <span>
                  <span
                    className="inline-block h-2 w-2 rounded-full mr-2"
                    style={{ backgroundColor: ['#06B6D4', '#8B5CF6', '#10B981'][idx % 3] }}
                  />
                  {p.name}
                </span>
                <span className="font-mono tabular-nums">{p.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* DATA TABLE */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-cyan-400" />
            Ward & Corridor Registry ({issues.length} records · {savedInterventions.length} interventions)
          </h2>
        </div>

        <table className="w-full text-left text-xs border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="py-2.5 pr-4 font-medium">Issue</th>
              <th className="py-2.5 pr-4 font-medium">Ward</th>
              <th className="py-2.5 pr-4 font-medium">Category</th>
              <th className="py-2.5 pr-4 font-medium">Status</th>
              <th className="py-2.5 pr-4 font-medium text-right">Severity</th>
              <th className="py-2.5 font-medium">Provenance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {issues.map((i) => (
              <tr key={i.id} className="hover:bg-slate-800/30">
                <td className="py-3 pr-4 font-medium text-white">
                  <button
                    type="button"
                    onClick={() => navigate('domino', { issueId: i.id })}
                    className="text-left hover:text-cyan-300"
                  >
                    {i.title}
                  </button>
                </td>
                <td className="py-3 pr-4 text-slate-300">{i.wardOrDistrict}</td>
                <td className="py-3 pr-4 text-slate-300">{CATEGORY_META[i.category].shortLabel}</td>
                <td className={`py-3 pr-4 ${STATUS_META[i.status].textClass}`}>
                  {STATUS_META[i.status].label}
                </td>
                <td className="py-3 pr-4 text-right font-mono tabular-nums text-amber-300">
                  {i.severity}/5
                </td>
                <td className="py-3 text-slate-400">{PROVENANCE_LABELS[i.dataProvenance]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
