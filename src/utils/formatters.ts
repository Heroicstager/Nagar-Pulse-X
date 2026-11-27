import type {
  CityConfig,
  DataProvenance,
  IssueCategory,
  IssueStatus,
  UnitSystem,
} from '../types';

export const CATEGORY_META: Record<
  IssueCategory,
  { label: string; shortLabel: string; accentColor: string }
> = {
  drainage_blockage: {
    label: 'Drainage Blockage',
    shortLabel: 'Drainage',
    accentColor: '#06B6D4',
  },
  potholes_road_damage: {
    label: 'Potholes & Road Damage',
    shortLabel: 'Road Damage',
    accentColor: '#F59E0B',
  },
  water_leakage: {
    label: 'Water Leakage',
    shortLabel: 'Water Leak',
    accentColor: '#38BDF8',
  },
  garbage_accumulation: {
    label: 'Garbage Accumulation',
    shortLabel: 'Solid Waste',
    accentColor: '#A78BFA',
  },
  waterlogging: {
    label: 'Waterlogging',
    shortLabel: 'Waterlogging',
    accentColor: '#EF4444',
  },
  pedestrian_hazard: {
    label: 'Pedestrian Infrastructure Hazard',
    shortLabel: 'Pedestrian',
    accentColor: '#10B981',
  },
};

export const STATUS_META: Record<
  IssueStatus,
  { label: string; textClass: string }
> = {
  reported: { label: 'Reported', textClass: 'text-amber-400' },
  in_review: { label: 'In Review', textClass: 'text-sky-400' },
  verified: { label: 'Verified', textClass: 'text-cyan-300' },
  intervention_planned: { label: 'Intervention Planned', textClass: 'text-violet-300' },
  resolved: { label: 'Resolved', textClass: 'text-emerald-400' },
};

export const PROVENANCE_LABELS: Record<DataProvenance, string> = {
  'demo-dataset': 'Simulated Demo Record',
  'user-submitted': 'User-Submitted Report',
  'imported-ogd-reference': 'Reference Corridor Pattern (OGD/BMC)',
};

export function formatCurrencyFromInr(
  amountInr: number,
  city?: CityConfig
): string {
  if (!city || city.currencyCode === 'INR') {
    if (amountInr >= 100000) {
      return `₹${(amountInr / 100000).toFixed(2)}L`;
    }
    return `₹${Math.round(amountInr).toLocaleString('en-IN')}`;
  }
  const converted = amountInr * city.exchangeRateFromInr;
  return `${city.currencySymbol}${Math.round(converted).toLocaleString('en-US')}`;
}

export function formatRainfall(mm: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    return `${(mm / 25.4).toFixed(2)} in`;
  }
  return `${mm.toFixed(1)} mm`;
}

export function formatTemperature(celsius: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    return `${((celsius * 9) / 5 + 32).toFixed(1)} °F`;
  }
  return `${celsius.toFixed(1)} °C`;
}

export function formatWind(kph: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    return `${(kph * 0.621371).toFixed(1)} mph`;
  }
  return `${kph.toFixed(1)} km/h`;
}

export function formatLocalTime(iso: string, timezone = 'Asia/Kolkata'): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: timezone,
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleString();
  }
}

export function severityLabel(severity: number): { text: string; colorClass: string } {
  if (severity >= 5) return { text: 'Critical (5/5)', colorClass: 'text-rose-400' };
  if (severity === 4) return { text: 'High (4/5)', colorClass: 'text-amber-400' };
  if (severity === 3) return { text: 'Moderate (3/5)', colorClass: 'text-cyan-300' };
  return { text: `Low (${severity}/5)`, colorClass: 'text-slate-300' };
}
