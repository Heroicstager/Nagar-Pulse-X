import {
  Camera,
  CheckCircle2,
  Crosshair,
  GitBranch,
  Image as ImageIcon,
  Shield,
  Sparkles,
  Upload,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { CityMapWidget } from '../components/CityMapWidget';
import { useApp } from '../context/AppContext';
import type { EvidenceAnalysisResult, IssueCategory } from '../types';
import { CATEGORY_META } from '../utils/formatters';

const DEMO_PHOTO_PRESETS: Array<{
  label: string;
  category: IssueCategory;
  path: string;
  titleSuggestion: string;
  wardSuggestion: string;
}> = [
  {
    label: 'Dadar Blocked Storm Drain (Demo)',
    category: 'drainage_blockage',
    path: '/demo-assets/demo_drainage_blockage_1795433691840.jpg',
    titleSuggestion: 'Stormwater Grate Blocked by Silt & Plastic Debris',
    wardSuggestion: 'F/North Ward · Dadar East',
  },
  {
    label: 'Water-Filled Road Pothole (Demo)',
    category: 'potholes_road_damage',
    path: '/demo-assets/demo_pothole_road_1795433691705.jpg',
    titleSuggestion: 'Deep Rain-Filled Pothole on Arterial Carriageway',
    wardSuggestion: 'H/West Ward · Santacruz',
  },
  {
    label: 'Junction Waterlogging (Demo)',
    category: 'waterlogging',
    path: '/demo-assets/demo_waterlogging_junction_1795433691174.jpg',
    titleSuggestion: 'Ankle-Deep Stormwater Pooling Across Crossing',
    wardSuggestion: 'F/South Ward · Parel',
  },
];

export const ReportIssuePage: React.FC = () => {
  const {
    activeCity,
    activeCityId,
    issues,
    user,
    loginDemoPersona,
    apiFetch,
    refreshIssues,
    refreshGovernanceData,
    pushNotification,
    pendingEvidenceDraft,
    setPendingEvidenceDraft,
    navigate,
  } = useApp();

  const [title, setTitle] = useState(
    'Blocked Stormwater Drain Grate near Dadar Arterial Curb'
  );
  const [category, setCategory] = useState<IssueCategory>('drainage_blockage');
  const [severity, setSeverity] = useState<number>(4);
  const [wardOrDistrict, setWardOrDistrict] = useState('F/North Ward · Dadar East');
  const [addressLabel, setAddressLabel] = useState(
    'Dr. Babasaheb Ambedkar Rd, Dadar TT, Mumbai'
  );
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: activeCity?.lat ?? 19.0178,
    lng: activeCity?.lng ?? 72.8478,
  });
  const [description, setDescription] = useState(
    'Stormwater drain inlet partially occluded with plastic packaging and wet silt; shallow ponding forming beside curb.'
  );
  const [privacyMaskCoordinates, setPrivacyMaskCoordinates] = useState(false);

  const [previewUrl, setPreviewUrl] = useState<string>(
    DEMO_PHOTO_PRESETS[0].path
  );
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [demoPhotoPath, setDemoPhotoPath] = useState<string | undefined>(
    DEMO_PHOTO_PRESETS[0].path
  );
  const [analysis, setAnalysis] = useState<EvidenceAnalysisResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdIssueId, setCreatedIssueId] = useState<string | null>(null);

  useEffect(() => {
    if (pendingEvidenceDraft) {
      setAnalysis(pendingEvidenceDraft.analysis);
      setCategory(
        pendingEvidenceDraft.analysis.detectedCategory ??
          pendingEvidenceDraft.analysis.userHintCategory
      );
      if (pendingEvidenceDraft.analysis.severityEstimate !== null) {
        setSeverity(pendingEvidenceDraft.analysis.severityEstimate);
      }
      setPreviewUrl(pendingEvidenceDraft.previewUrl);
      setImageBase64(pendingEvidenceDraft.imageBase64);
      setDemoPhotoPath(pendingEvidenceDraft.demoPhotoPath);
      setPendingEvidenceDraft(null);
    }
  }, [pendingEvidenceDraft, setPendingEvidenceDraft]);

  useEffect(() => {
    if (activeCity) {
      setCoords({ lat: activeCity.lat, lng: activeCity.lng });
    }
  }, [activeCity]);

  const handleUseCurrentGPS = () => {
    setError(null);
    if (!navigator.geolocation) {
      setError('Geolocation is unavailable in this browser. Tap the map to select coordinates.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setAddressLabel(
          `GPS Pin (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`
        );
      },
      () => {
        setError('Location permission denied. Tap anywhere on the map below to set the pin.');
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Photograph must be under 5 MB.');
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      setPreviewUrl(result);
      setImageBase64(result);
      setDemoPhotoPath(undefined);
      setAnalysis(null);
    };
    reader.readAsDataURL(file);
  };

  const handleRunPreCheck = async () => {
    setAnalyzing(true);
    setError(null);
    try {
      const res = await apiFetch('/api/ai/analyze-evidence', {
        method: 'POST',
        body: JSON.stringify({
          imageBase64,
          demoAssetPath: demoPhotoPath,
          selectedCategory: category,
        }),
      });
      const data = (await res.json()) as {
        analysis?: EvidenceAnalysisResult;
        error?: string;
      };
      if (!res.ok || !data.analysis) {
        throw new Error(data.error || 'Analysis failed.');
      }
      setAnalysis(data.analysis);
      if (data.analysis.detectedCategory) {
        setCategory(data.analysis.detectedCategory);
      }
      if (data.analysis.severityEstimate !== null) {
        setSeverity(data.analysis.severityEstimate);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze evidence.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (!user) {
        await loginDemoPersona('citizen');
      }

      const res = await apiFetch('/api/issues', {
        method: 'POST',
        body: JSON.stringify({
          title,
          category,
          severity,
          cityId: activeCityId,
          wardOrDistrict,
          addressLabel,
          lat: coords.lat,
          lng: coords.lng,
          description,
          imageBase64,
          demoPhotoPath,
          privacyMaskCoordinates,
          aiClassification: analysis?.detectedCategory ?? null,
          aiConfidence: analysis?.confidence ?? null,
          aiMethod: analysis?.method ?? null,
          aiLimitations: analysis?.limitations ?? null,
        }),
      });

      const data = (await res.json()) as { issue?: { id: string; title: string }; error?: string };
      if (!res.ok || !data.issue) {
        throw new Error(data.error || 'Could not submit report.');
      }

      setCreatedIssueId(data.issue.id);
      await Promise.all([refreshIssues(), refreshGovernanceData()]);
      pushNotification({
        title: 'Infrastructure Report Logged',
        detail: `${data.issue.title} persisted and ready for City Domino analysis.`,
        tone: 'success',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdIssueId) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-500/35 bg-[#0B111E] p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3 text-emerald-300">
          <CheckCircle2 className="h-6 w-6 shrink-0" />
          <h1 className="font-display text-2xl font-bold text-white">
            Report Persisted & Ready for Cascade Analysis
          </h1>
        </div>
        <p className="text-sm text-slate-300">
          Your report has been saved to the workspace database with an audit trail entry. Open the City Domino Engine to trace downstream infrastructure risks or track its status in My Reports.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('domino', { issueId: createdIssueId })}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-400 min-h-[44px]"
          >
            <GitBranch className="h-4 w-4" />
            Open City Domino Chain
          </button>
          <button
            type="button"
            onClick={() => navigate('my-reports')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#080D1A] px-5 py-3 text-sm font-medium text-slate-100 hover:border-cyan-500/50 min-h-[44px]"
          >
            Track in My Reports
          </button>
          <button
            type="button"
            onClick={() => setCreatedIssueId(null)}
            className="text-xs font-medium text-cyan-300 hover:text-cyan-200 px-3"
          >
            Submit Another Report
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="text-xs font-medium text-cyan-300">
          Field Reporting & Evidence Intake · {activeCity?.name || 'Mumbai'}
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
          Report Infrastructure Issue
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Upload a photograph or select a demonstration sample, confirm coordinates on the map, and optionally run AI evidence inspection before submitting.
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmitReport(e)} className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: PHOTO + AI PRE-CHECK */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">
                01. Photographic Evidence
              </h2>
              <Camera className="h-4 w-4 text-cyan-400" />
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#070B14]">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Selected infrastructure evidence preview"
                  referrerPolicy="no-referrer"
                  className="h-52 w-full object-cover"
                />
              ) : (
                <div className="flex h-52 items-center justify-center text-xs text-slate-500">
                  No photograph selected
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-xs font-medium text-slate-100 hover:border-cyan-500/50 min-h-[44px]">
                <Upload className="h-3.5 w-3.5 text-cyan-400" />
                <span>Capture / Upload Photo</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => void handleRunPreCheck()}
                disabled={analyzing || (!imageBase64 && !demoPhotoPath)}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-500/20 border border-violet-500/40 px-3.5 py-2.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/30 disabled:opacity-50 min-h-[44px]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {analyzing ? 'Analyzing...' : 'Run AI Pre-Check'}
              </button>
            </div>

            {/* 1-Click Demo Photo Samples */}
            <div className="border-t border-slate-800 pt-3">
              <div className="text-[11px] font-medium text-slate-400 mb-2 flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5" />
                Or load a competition demo photo:
              </div>
              <div className="space-y-1.5">
                {DEMO_PHOTO_PRESETS.map((preset) => (
                  <button
                    key={preset.path}
                    type="button"
                    onClick={() => {
                      setPreviewUrl(preset.path);
                      setDemoPhotoPath(preset.path);
                      setImageBase64(undefined);
                      setCategory(preset.category);
                      setTitle(preset.titleSuggestion);
                      setWardOrDistrict(preset.wardSuggestion);
                      setAnalysis(null);
                    }}
                    className={`w-full text-left rounded-lg border px-3 py-2 text-xs transition-colors ${
                      demoPhotoPath === preset.path
                        ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-200'
                        : 'border-slate-800 bg-[#080D1A] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {analysis && (
              <div className="rounded-xl border border-slate-700 bg-[#080D1A] p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-semibold ${
                      analysis.aiClassificationActive ? 'text-cyan-300' : 'text-amber-300'
                    }`}
                  >
                    {analysis.modelLabel}
                  </span>
                  <span className="font-mono tabular-nums text-white shrink-0">
                    {analysis.confidence !== null
                      ? `${Math.round(analysis.confidence * 100)}% conf.`
                      : 'Conf: N/A'}
                  </span>
                </div>
                <div className="text-slate-300">
                  {analysis.detectedCategory ? (
                    <>
                      AI Suggested:{' '}
                      <strong>{CATEGORY_META[analysis.detectedCategory].label}</strong>
                      {analysis.severityEstimate !== null
                        ? ` (Sev ${analysis.severityEstimate}/5)`
                        : ''}
                    </>
                  ) : (
                    <>
                      Manual classification active (User selected:{' '}
                      <strong>{CATEGORY_META[category].label}</strong>)
                    </>
                  )}
                </div>
                {analysis.fileDiagnostics && (
                  <div className="font-mono text-[11px] text-slate-400">
                    File verified: {analysis.fileDiagnostics.format} ·{' '}
                    {analysis.fileDiagnostics.dimensionsLabel} · {analysis.fileDiagnostics.sizeKb}{' '}
                    KB
                  </div>
                )}
                <p className="text-[11px] text-slate-400">{analysis.limitations}</p>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: CATEGORY, DETAILS, MAP PIN */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-[#0B111E] p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-white">
              02. Issue Classification & Location
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-2">
                Infrastructure Category
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(Object.keys(CATEGORY_META) as IssueCategory[]).map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors min-h-[44px] ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-800 bg-[#080D1A] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {CATEGORY_META[cat].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="rep-title" className="block text-xs font-medium text-slate-300">
                  Issue Summary Title
                </label>
                <input
                  id="rep-title"
                  type="text"
                  required
                  minLength={4}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="rep-ward" className="block text-xs font-medium text-slate-300">
                  Ward / District
                </label>
                <input
                  id="rep-ward"
                  type="text"
                  required
                  value={wardOrDistrict}
                  onChange={(e) => setWardOrDistrict(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none min-h-[44px]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="rep-sev" className="block text-xs font-medium text-slate-300">
                  Observed Severity ({severity}/5)
                </label>
                <input
                  id="rep-sev"
                  type="range"
                  min={1}
                  max={5}
                  value={severity}
                  onChange={(e) => setSeverity(Number(e.target.value))}
                  className="mt-3 w-full accent-cyan-400"
                />
              </div>

              <div>
                <label htmlFor="rep-addr" className="block text-xs font-medium text-slate-300">
                  Street / Landmark Description
                </label>
                <input
                  id="rep-addr"
                  type="text"
                  value={addressLabel}
                  onChange={(e) => setAddressLabel(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rep-desc" className="block text-xs font-medium text-slate-300">
                Field Notes
              </label>
              <textarea
                id="rep-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            {/* Interactive Location Picker */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-300">
                  Location Pin:{' '}
                  <span className="font-mono tabular-nums text-cyan-300">
                    {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleUseCurrentGPS}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#080D1A] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400 min-h-[38px]"
                >
                  <Crosshair className="h-3.5 w-3.5 text-cyan-400" />
                  Use Device GPS
                </button>
              </div>

              <CityMapWidget
                centerLat={coords.lat}
                centerLng={coords.lng}
                zoom={13}
                issues={issues}
                pickLocationMode
                pickedCoords={coords}
                onPickCoords={(c) => setCoords(c)}
                heightClass="h-[240px]"
              />

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={privacyMaskCoordinates}
                  onChange={(e) => setPrivacyMaskCoordinates(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 accent-cyan-400"
                />
                <Shield className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span>
                  Privacy-mask exact GPS coordinates (round to ~110 m block precision before saving)
                </span>
              </label>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-cyan-500 py-3.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:opacity-60 min-h-[48px]"
            >
              {submitting
                ? 'Saving Report...'
                : user
                ? 'Submit Infrastructure Report'
                : 'Sign In as Demo Citizen & Submit Report'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
