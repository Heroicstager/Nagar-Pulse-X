import { AlertCircle, ArrowRight, Camera, CheckCircle2, Info, Upload } from 'lucide-react';
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { EvidenceAnalysisResult, IssueCategory } from '../types';
import { CATEGORY_META } from '../utils/formatters';

const LAB_PRESETS: Array<{ label: string; category: IssueCategory; path: string }> = [
  {
    label: 'Mumbai Storm Drain Grate Obstruction',
    category: 'drainage_blockage',
    path: '/demo-assets/demo_drainage_blockage_1795433691840.jpg',
  },
  {
    label: 'Arterial Road Water-Filled Pothole',
    category: 'potholes_road_damage',
    path: '/demo-assets/demo_pothole_road_1795433691705.jpg',
  },
  {
    label: 'Flooded Urban Crossing & Curb',
    category: 'waterlogging',
    path: '/demo-assets/demo_waterlogging_junction_1795433691174.jpg',
  },
];

export const EvidenceLabPage: React.FC = () => {
  const { apiFetch, setPendingEvidenceDraft, navigate } = useApp();
  const [selectedCategory, setSelectedCategory] =
    useState<IssueCategory>('drainage_blockage');
  const [previewUrl, setPreviewUrl] = useState<string>(LAB_PRESETS[0].path);
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [demoAssetPath, setDemoAssetPath] = useState<string | undefined>(LAB_PRESETS[0].path);
  const [result, setResult] = useState<EvidenceAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Image exceeds 5 MB limit.');
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPreviewUrl(dataUrl);
      setImageBase64(dataUrl);
      setDemoAssetPath(undefined);
      setResult(null);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/ai/analyze-evidence', {
        method: 'POST',
        body: JSON.stringify({
          imageBase64,
          demoAssetPath,
          selectedCategory,
        }),
      });
      const data = (await res.json()) as {
        analysis?: EvidenceAnalysisResult;
        error?: string;
      };
      if (!res.ok || !data.analysis) {
        throw new Error(data.error || 'Analysis failed.');
      }
      setResult(data.analysis);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evidence analysis unavailable.');
    } finally {
      setLoading(false);
    }
  };

  const handlePromoteToReport = () => {
    if (!result) return;
    setPendingEvidenceDraft({
      analysis: result,
      imageBase64,
      demoPhotoPath: demoAssetPath,
      previewUrl,
    });
    navigate('report');
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-medium text-cyan-300">
          Module 02 · Multimodal Inspection & Honest Limitations
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
          AI Evidence Analysis Lab
        </h1>
        <p className="mt-1 text-sm text-slate-400 max-w-3xl">
          Inspect field photographs using Gemini multimodal vision when configured on the server, or run transparent file-integrity diagnostics with explicit manual verification fallback when vision credentials are absent.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT: INPUT & CONTROLS */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0B111E] p-5 space-y-4">
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#070B14]">
            <img
              src={previewUrl}
              alt="Infrastructure evidence preview"
              referrerPolicy="no-referrer"
              className="h-64 w-full object-cover"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-[#080D1A] px-4 py-2.5 text-xs font-medium text-white hover:border-cyan-400 min-h-[44px]">
              <Upload className="h-4 w-4 text-cyan-400" />
              <span>Upload Field Photo</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <select
              aria-label="Category hint"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as IssueCategory)}
              className="rounded-xl border border-slate-700 bg-[#070B14] px-3 py-2.5 text-xs text-slate-100 min-h-[44px]"
            >
              {(Object.keys(CATEGORY_META) as IssueCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  Hint: {CATEGORY_META[cat].label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 border-t border-slate-800 pt-3">
            <div className="text-[11px] font-medium text-slate-400">
              Demonstration Field Photographs:
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {LAB_PRESETS.map((p) => (
                <button
                  key={p.path}
                  type="button"
                  onClick={() => {
                    setPreviewUrl(p.path);
                    setDemoAssetPath(p.path);
                    setImageBase64(undefined);
                    setSelectedCategory(p.category);
                    setResult(null);
                  }}
                  className={`rounded-xl border p-2.5 text-left text-[11px] font-medium transition-colors ${
                    demoAssetPath === p.path
                      ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-200'
                      : 'border-slate-800 bg-[#080D1A] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleAnalyze()}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60 min-h-[48px]"
          >
            <Camera className="h-4 w-4" />
            {loading ? 'Inspecting Photograph...' : 'Run Evidence Classification'}
          </button>
        </div>

        {/* RIGHT: ANALYSIS OUTPUT */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#0B111E] p-6 flex flex-col justify-between">
          {!result ? (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center px-4">
              <Info className="h-8 w-8 text-slate-500" />
              <h2 className="mt-3 font-display text-lg font-semibold text-white">
                Ready for Visual Inspection
              </h2>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
                Select a demo photograph or upload your own street-level image and click &ldquo;Run Evidence Classification&rdquo; to inspect structured observations, confidence score, and model limitations.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <div>
                  <div
                    className={`text-xs font-semibold ${
                      result.aiClassificationActive ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {result.modelLabel}
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-bold text-white">
                    {result.detectedCategory
                      ? CATEGORY_META[result.detectedCategory].label
                      : `Manual Verification Required (Hint: ${CATEGORY_META[result.userHintCategory].label})`}
                  </h2>
                </div>
                <div className="text-right">
                  <div
                    className={`font-mono text-2xl font-bold tabular-nums ${
                      result.confidence !== null ? 'text-cyan-300' : 'text-amber-300'
                    }`}
                  >
                    {result.confidence !== null ? `${Math.round(result.confidence * 100)}%` : 'N/A'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {result.severityEstimate !== null
                      ? `Confidence · Est. Severity ${result.severityEstimate}/5`
                      : 'Confidence & Severity withheld (unverified)'}
                  </div>
                </div>
              </div>

              {result.fileDiagnostics && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-xl border border-slate-800 bg-[#080D1A] p-3 text-[11px]">
                  <div>
                    <div className="text-slate-500">Format</div>
                    <div className="font-mono font-semibold text-slate-200">
                      {result.fileDiagnostics.format}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Resolution</div>
                    <div className="font-mono font-semibold text-slate-200">
                      {result.fileDiagnostics.dimensionsLabel}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Size</div>
                    <div className="font-mono font-semibold tabular-nums text-slate-200">
                      {result.fileDiagnostics.sizeKb} KB
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">SHA-256</div>
                    <div className="font-mono font-semibold text-cyan-300 truncate">
                      {result.fileDiagnostics.sha256Prefix}…
                    </div>
                  </div>
                </div>
              )}

              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">
                  {result.aiClassificationActive
                    ? 'Visual Evidence Observations'
                    : 'Integrity & Inspection Checks'}
                </div>
                <ul className="space-y-2">
                  {result.visualObservations.map((obs, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-slate-200">
                      <CheckCircle2 className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{obs}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-4 text-xs">
                <div className="font-semibold text-violet-200">
                  {result.aiClassificationActive
                    ? 'Immediate Cascade Trigger Risk'
                    : 'Conditional Cascade Risk (Pending Field Confirmation)'}
                </div>
                <p className="mt-1 leading-relaxed text-slate-200">{result.cascadeTriggerRisk}</p>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Model Scope & Limitations</span>
                </div>
                <p className="mt-1 leading-relaxed text-slate-200">{result.limitations}</p>
                {result.fallbackReason && (
                  <p className="mt-1.5 font-mono text-[11px] text-amber-200/80">
                    Status note: {result.fallbackReason}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handlePromoteToReport}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400 min-h-[44px]"
              >
                <span>Promote Reviewed Evidence to Issue Report</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
