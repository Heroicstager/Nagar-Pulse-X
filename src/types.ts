export type IssueCategory =
  | 'drainage_blockage'
  | 'potholes_road_damage'
  | 'water_leakage'
  | 'garbage_accumulation'
  | 'waterlogging'
  | 'pedestrian_hazard';

export type IssueStatus =
  | 'reported'
  | 'verified'
  | 'in_review'
  | 'intervention_planned'
  | 'resolved';

export type DataProvenance =
  | 'demo-dataset'
  | 'user-submitted'
  | 'imported-ogd-reference';

export type UserRole = 'citizen' | 'analyst' | 'admin';

export type UnitSystem = 'metric' | 'imperial';

export interface CityConfig {
  id: string;
  name: string;
  country: string;
  timezone: string;
  currencyCode: 'INR' | 'USD' | 'GBP' | 'SGD';
  currencySymbol: string;
  exchangeRateFromInr: number;
  lat: number;
  lng: number;
  zoom: number;
  monsoonBaselineMm: number;
  dataContextNote: string;
}

export interface InfrastructureIssue {
  id: string;
  title: string;
  category: IssueCategory;
  severity: number; // 1 to 5
  status: IssueStatus;
  cityId: string;
  wardOrDistrict: string;
  addressLabel: string;
  lat: number;
  lng: number;
  description: string;
  photoUrl: string | null;
  aiClassification: IssueCategory | null;
  aiConfidence: number | null;
  aiMethod: string | null;
  aiLimitations: string | null;
  dataProvenance: DataProvenance;
  populationAffectedEst: number;
  infrastructureImportance: number; // 1 to 5
  reporterId: string;
  reporterName: string;
  createdAt: string;
  updatedAt: string;
}

export interface ImageFileDiagnostics {
  format: string;
  sizeKb: number;
  dimensionsLabel: string;
  sha256Prefix: string;
}

export interface EvidenceAnalysisResult {
  aiClassificationActive: boolean;
  detectedCategory: IssueCategory | null;
  userHintCategory: IssueCategory;
  confidence: number | null;
  severityEstimate: number | null;
  visualObservations: string[];
  cascadeTriggerRisk: string;
  limitations: string;
  method: string;
  modelLabel: string;
  fallbackReason?: string;
  fileDiagnostics?: ImageFileDiagnostics;
}

export interface DominoNodeSpec {
  id: string;
  label: string;
  stage: 'trigger' | 'primary_cascade' | 'secondary_cascade' | 'civic_impact' | 'intervention_point';
  severity: number;
  propagationWindow: string;
  explanation: string;
  supportingEvidence: string;
  sourceCitation: string;
  evidenceType: 'documented-engineering-link' | 'plausible-cascade-risk';
  interventionHint: string;
}

export interface DominoEdgeSpec {
  id: string;
  source: string;
  target: string;
  label: string;
  evidenceType: 'documented-engineering-link' | 'plausible-cascade-risk';
  mechanism: string;
}

export interface DominoGraphModel {
  issueId: string;
  issueTitle: string;
  rootCategory: IssueCategory;
  nodes: DominoNodeSpec[];
  edges: DominoEdgeSpec[];
}

export interface PriorityScoreBreakdown {
  severityPts: number;
  cascadePts: number;
  exposurePts: number;
  importancePts: number;
  confidencePts: number;
  efficiencyPts: number;
  baselineReu: number;
  mitigatedReu: number;
}

export interface InterventionCandidate {
  id: string;
  issueId: string;
  issueTitle: string;
  wardOrDistrict: string;
  actionTitle: string;
  strategyType: 'emergency_clearance' | 'structural_retrofit' | 'monitoring_containment' | 'preventive_rehab';
  estimatedCostInr: number;
  riskReductionPct: number;
  connectedRisksCount: number;
  populationAffectedEst: number;
  infrastructureImportance: number;
  urgencyScore: number; // 0-100
  evidenceConfidence: number; // 0-1
  priorityScore: number; // 0-100 transparent formula
  scoreBreakdown: PriorityScoreBreakdown;
  reasoning: string;
  costBasisNote: string;
  selectedInBudget?: boolean;
}

export interface OptimizationPortfolioResult {
  budgetInr: number;
  totalAllocatedInr: number;
  budgetUtilizationPct: number;
  totalBaselineReu: number;
  totalMitigatedReu: number;
  expectedAggregateRiskReductionPct: number;
  selectedInterventions: InterventionCandidate[];
  alternativeOptions: InterventionCandidate[];
  scoringFormulaSummary: string;
}

export interface SavedIntervention {
  id: string;
  issueId: string;
  issueTitle: string;
  actionTitle: string;
  strategyType: string;
  estimatedCostInr: number;
  riskReductionPct: number;
  priorityScore: number;
  budgetLimitInr: number;
  status: 'proposed' | 'approved' | 'scheduled' | 'completed';
  reasoning: string;
  approvedBy: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: 'issue' | 'intervention' | 'user' | 'evidence';
  entityId: string;
  details: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  cityPreference: string;
  unitPreference: UnitSystem;
  isDemoAccount: boolean;
  createdAt: string;
}

export interface WeatherSnapshot {
  cityId: string;
  temperatureC: number;
  precipitationMm: number;
  rainProbabilityPct: number;
  windKph: number;
  conditionLabel: string;
  source: 'Open-Meteo Real-Time API' | 'Cached Monsoon Reference (Offline/Fallback)';
  retrievedAt: string;
}

export interface SimulationParams {
  severity: number; // 1-5
  connectedProblems: number; // 2-6
  rainfallMmHr: number; // 0-120
  costMultiplier: number; // 0.7 - 1.5
  budgetInr: number; // 100000 - 5000000
  strategy: 'none' | 'emergency_clearance' | 'structural_retrofit' | 'hybrid_preventive';
}

export interface SimulationOutcome {
  baselineRiskIndex: number;
  postInterventionRiskIndex: number;
  riskReductionPct: number;
  estimatedCostInr: number;
  budgetUtilizationPct: number;
  withinBudget: boolean;
  cascadeStages: Array<{
    stage: string;
    beforeExposure: number;
    afterExposure: number;
  }>;
  formulaSummary: string;
  assumptions: string[];
  uncertaintyBandPct: number;
}
