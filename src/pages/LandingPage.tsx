import {
  ArrowRight,
  Camera,
  GitBranch,
  Globe,
  MapPin,
  ShieldCheck,
  Sliders,
  Wrench,
} from 'lucide-react';
import React from 'react';
import { OfflineIndicator, PWAInstallButton } from '../components/PWAControls';
import { useApp } from '../context/AppContext';
import heroImageDataUrl from '../assets/heroImageData';

export const LandingPage: React.FC = () => {
  const { navigate, loginDemoPersona, user, issues } = useApp();

  const handleLaunchDemo = async () => {
    if (!user) {
      await loginDemoPersona('analyst');
    }
    navigate('dashboard');
  };

  return (
    <div className="min-h-screen bg-[#050810] text-slate-100">
      {/* 3-ZONE TOP BAR CONTRACT */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#050810]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-5 py-4 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Nagar Pulse X
          </button>

          {/* Zone 2: 4 Clean Text Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a
              href="#capabilities"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#city-domino"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              City Domino
            </a>
            <a
              href="#mumbai-pilot"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Mumbai Pilot
            </a>
            <button
              type="button"
              onClick={() => navigate('methodology')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Methodology
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Open Command Centre
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="mx-auto max-w-7xl px-5 pt-10 pb-12 lg:px-8 lg:pt-16 lg:pb-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-cyan-300">
              Mumbai Pilot · Explainable Urban Infrastructure Intelligence
            </p>
            <h1 className="mt-3 font-display text-[clamp(2.25rem,4.2vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-white">
              Understand the Chain. Prevent the Crisis.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
              Nagar Pulse X maps street-level infrastructure defects across Indian cities, models how a single blocked drain cascades into waterlogging, road damage, and emergency delays through the City Domino Engine, and ranks preventive repairs under real budget constraints.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => void handleLaunchDemo()}
                className="inline-flex items-center gap-2.5 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 min-h-[44px]"
              >
                <span>Launch Interactive Mumbai Demo</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('report')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0C1222] px-5 py-3.5 text-sm font-medium text-slate-100 transition-colors hover:border-cyan-500/50 min-h-[44px]"
              >
                <span>Report an Issue</span>
              </button>
              <PWAInstallButton />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span>Built for TuteDude BUILDATHON 2026</span>
              <span aria-hidden="true">·</span>
              <span>Installable PWA for Desktop & Mobile</span>
              <span aria-hidden="true">·</span>
              <span>Transparent AI & Open Data</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] lg:min-h-[420px] overflow-hidden rounded-2xl border border-slate-800 bg-[#0B111E]">
              <img
                src={heroImageDataUrl}
                alt="Mumbai coastal arterial highway and urban skyline at twilight"
                loading="eager"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050810] via-[#050810]/35 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <div className="text-xs font-medium text-cyan-300">
                  Pilot City Focus · Mumbai, India
                </div>
                <p className="mt-1 font-display text-lg font-semibold text-white">
                  Connecting drainage choke points, road fatigue, and monsoon transit resilience
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4-COLUMN SUMMARY STRIP BELOW HERO */}
        <div className="mt-10 grid grid-cols-1 gap-4 border-y border-slate-800/80 py-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-white">
              {issues.length}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Tracked issue records (demo & reference dataset)
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-cyan-300">
              5 Core Engines
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Urban Intelligence, AI Evidence, City Domino, Optimizer & Simulator
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-violet-300">
              6 City Configurations
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Mumbai pilot plus Bengaluru, Delhi, Chennai, London & Singapore
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-emerald-300">
              Explainable
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Explainable scoring weights, citations & fallback transparency
            </div>
          </div>
        </div>
      </section>

      {/* CITY DOMINO SIGNATURE SECTION */}
      <section id="city-domino" className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <div className="text-xs font-medium text-violet-300">
              Signature Innovation
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
              The City Domino Engine
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Traditional civic trackers treat every pothole or clogged drain as an isolated ticket. Nagar Pulse X maps the causal chain connecting physical defects to downstream urban failure—explicitly separating documented engineering relationships from plausible contingent risks.
            </p>
            <button
              type="button"
              onClick={() => navigate('domino')}
              className="mt-6 inline-flex items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/10 px-4 py-2.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/20 min-h-[42px]"
            >
              <span>Explore Interactive Cascade Graph</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800 text-xs text-slate-400">
                <span>Sample Chain · Dadar TT Circle Storm Drain</span>
                <span className="text-cyan-300">Documented Engineering & Plausible Risk Links</span>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-5">
                {[
                  { step: '01. Trigger', title: 'Blocked Drain Grate', type: 'Documented' },
                  { step: '02. Primary', title: 'Surface Waterlogging', type: 'Documented' },
                  { step: '03. Secondary', title: 'Asphalt Stripping', type: 'Documented' },
                  { step: '04. Corridor', title: 'Traffic Bottleneck', type: 'Plausible' },
                  { step: '05. Impact', title: 'Emergency Delay', type: 'Plausible' },
                ].map((node) => (
                  <div
                    key={node.step}
                    className="rounded-xl border border-slate-800 bg-[#080D1A] p-3.5 flex flex-col justify-between"
                  >
                    <div className="text-[11px] font-medium text-slate-400">{node.step}</div>
                    <div className="mt-1.5 font-display text-sm font-semibold text-white">
                      {node.title}
                    </div>
                    <div
                      className={`mt-2 text-[11px] ${
                        node.type === 'Documented' ? 'text-cyan-300' : 'text-violet-300'
                      }`}
                    >
                      {node.type}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ASYMMETRIC BENTO OF 5 CORE INTELLIGENCE MODULES */}
      <section id="capabilities" className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div className="max-w-2xl">
          <div className="text-xs font-medium text-cyan-300">Five Connected Intelligence Modules</div>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
            From Street Photo to Budget-Optimized Prevention
          </h2>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <button
            type="button"
            onClick={() => navigate('map')}
            className="md:col-span-2 text-left rounded-2xl border border-slate-800 bg-[#0B111E] p-6 transition-colors hover:border-cyan-500/50"
          >
            <div className="flex items-center justify-between">
              <MapPin className="h-5 w-5 text-cyan-400" />
              <span className="text-xs text-slate-400">OpenStreetMap + Open-Meteo</span>
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold text-white">
              01. Urban Intelligence Map
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Interactive spatial map centered on Mumbai with category, severity, and status filters, Nominatim landmark search, live Open-Meteo rainfall context, and global city switching.
            </p>
          </button>

          <button
            type="button"
            onClick={() => navigate('evidence')}
            className="text-left rounded-2xl border border-slate-800 bg-[#0B111E] p-6 transition-colors hover:border-cyan-500/50"
          >
            <Camera className="h-5 w-5 text-cyan-400" />
            <h3 className="mt-4 font-display text-xl font-semibold text-white">
              02. AI Evidence Analysis
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Upload field photos for structured multimodal Gemini classification with calibrated confidence, single-frame limitations, and honest manual verification fallback.
            </p>
          </button>

          <button
            type="button"
            onClick={() => navigate('domino')}
            className="text-left rounded-2xl border border-slate-800 bg-[#0B111E] p-6 transition-colors hover:border-violet-500/50"
          >
            <GitBranch className="h-5 w-5 text-violet-400" />
            <h3 className="mt-4 font-display text-xl font-semibold text-white">
              03. City Domino Engine
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Inspect causal and probabilistic dependency graphs to locate the highest-leverage intervention point before failures multiply.
            </p>
          </button>

          <button
            type="button"
            onClick={() => navigate('optimizer')}
            className="text-left rounded-2xl border border-slate-800 bg-[#0B111E] p-6 transition-colors hover:border-cyan-500/50"
          >
            <Wrench className="h-5 w-5 text-emerald-400" />
            <h3 className="mt-4 font-display text-xl font-semibold text-white">
              04. Intervention Optimizer
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Knapsack budget optimizer ranking repairs by severity, cascade reach, commuter exposure, and cost-efficiency with auditable saving.
            </p>
          </button>

          <button
            type="button"
            onClick={() => navigate('simulator')}
            className="text-left rounded-2xl border border-slate-800 bg-[#0B111E] p-6 transition-colors hover:border-cyan-500/50"
          >
            <Sliders className="h-5 w-5 text-amber-400" />
            <h3 className="mt-4 font-display text-xl font-semibold text-white">
              05. Prevention Simulator
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Stress-test hypothetical rainfall intensities, repair budgets, and strategy choices with clear uncertainty bands.
            </p>
          </button>
        </div>
      </section>

      {/* MUMBAI PILOT & DATA TRANSPARENCY */}
      <section id="mumbai-pilot" className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-6 lg:p-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                <span>Data Provenance & Engineering Honesty</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-white">
                Real Open Data, Clearly Separated from Demo Scenarios
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Nagar Pulse X never fabricates live municipal sensor feeds or unverified cost tenders. Every record displays its exact provenance: real-time Open-Meteo precipitation, OpenStreetMap Nominatim coordinates, user-submitted field reports, or clearly tagged Mumbai demonstration scenarios.
              </p>
            </div>
            <div className="lg:col-span-5 flex flex-col gap-3">
              <div className="rounded-xl border border-slate-800 bg-[#080D1A] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Globe className="h-4 w-4 text-cyan-400" />
                  Ready-to-Test Interactive Demo
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Test reporting a blocked drain in Dadar, running evidence analysis, opening City Domino, optimizing a ₹12L budget, and logging the audit record.
                </p>
                <button
                  type="button"
                  onClick={() => void handleLaunchDemo()}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                >
                  <span>Start Interactive Walkthrough</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="border-t border-slate-800/80 bg-[#050810] py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div className="text-xs text-slate-400">
            Nagar Pulse X · Understand the Chain. Prevent the Crisis. · TuteDude BUILDATHON 2026
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <a
              href="/nagar-pulse-x.zip"
              download="nagar-pulse-x.zip"
              className="text-cyan-300 hover:text-cyan-200 transition-colors font-medium"
            >
              Download Source (.zip)
            </a>
            <button
              type="button"
              onClick={() => navigate('methodology')}
              className="hover:text-white transition-colors"
            >
              About & Methodology
            </button>
            <button
              type="button"
              onClick={() => navigate('legal')}
              className="hover:text-white transition-colors"
            >
              Privacy Policy & Terms
            </button>
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="hover:text-white transition-colors"
            >
              Sign In
            </button>
          </div>
        </div>
      </footer>
      <OfflineIndicator />
    </div>
  );
};
