import { BookOpen, Database, GitBranch, ShieldCheck } from 'lucide-react';
import React from 'react';

export const MethodologyPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <div className="text-xs font-medium text-cyan-300">
          Engineering Transparency & Open Data Documentation
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
          About & Methodology
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          Nagar Pulse X is an Explainable AI-Powered Urban Infrastructure Cascade Intelligence and Preventive Intervention System built for TuteDude BUILDATHON 2026. Its guiding principle is radical transparency: every score, causal edge, AI prediction, and cost estimate exposes its assumptions and limitations.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <GitBranch className="h-4 w-4 text-violet-400" />
            City Domino Causal Classification
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            Dependency graphs separate <strong>Documented Engineering Links</strong> (physical hydraulic continuity, moisture-induced asphalt stripping per IRC:SP:42 & CPHEEO guidelines) from <strong>Plausible Cascade Risks</strong> (traffic bottlenecking, ambulance delay, and vector proliferation that depend on local traffic volume and network redundancy).
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-cyan-400" />
            AI Evidence & Honest Fallback
          </div>
          <p className="text-xs leading-relaxed text-slate-300">
            When server-side Gemini Vision credentials are active, photographs are analyzed via structured JSON inference skeptical of user hints. When offline or unconfigured, the backend returns verified binary file diagnostics (format, dimensions, SHA-256) with confidence and severity explicitly set to N/A—never fabricating AI scores.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-display font-semibold text-white">
          <Database className="h-4 w-4 text-emerald-400" />
          External Data Sources, Licences & Limitations
        </div>

        <div className="divide-y divide-slate-800 text-xs">
          <div className="py-3 space-y-1">
            <div className="font-semibold text-white">OpenStreetMap & Nominatim Geocoding</div>
            <div className="text-slate-400">
              Licence: ODbL (Open Data Commons Open Database License) · Retrieved: Real-time proxy
            </div>
            <p className="text-slate-300">
              Used for keyless OpenStreetMap base mapping tiles (dark-styled via CSS filter) and landmark search. Subject to public Nominatim rate limits; gracefully falls back to local Mumbai landmark coordinates when offline.
            </p>
          </div>

          <div className="py-3 space-y-1">
            <div className="font-semibold text-white">Open-Meteo Weather Forecast API</div>
            <div className="text-slate-400">
              Licence: CC BY 4.0 (Non-commercial open weather access) · Retrieved: Live on city selection
            </div>
            <p className="text-slate-300">
              Supplies real-time ambient temperature, surface precipitation, rain probability, and wind speed for Mumbai and configured global cities. Cached monsoon reference values are clearly flagged if unreachable.
            </p>
          </div>

          <div className="py-3 space-y-1">
            <div className="font-semibold text-white">Mumbai Chronic Monsoon Corridor Patterns (OGD Reference)</div>
            <div className="text-slate-400">
              Licence: Government Open Data License – India (data.gov.in / public civic records) · Reference Snapshot: 2026-11-23
            </div>
            <p className="text-slate-300">
              Demonstration hotspots (Hindmata, Dadar TT, Milan Subway, Andheri Subway) reflect publicly documented recurring waterlogging corridors. Nagar Pulse X does not claim live municipal SCADA or BMC internal integration.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 flex items-start gap-3 text-xs text-slate-300">
        <BookOpen className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-white">Cost & Impact Figures Notice:</strong> Estimated intervention costs (₹ Lakhs / converted currencies) are illustrative engineering benchmarks designed for multi-criteria budget optimization demonstrations—not binding municipal tender quotes.
        </div>
      </div>
    </div>
  );
};
