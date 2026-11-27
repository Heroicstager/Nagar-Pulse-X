import type {
  DominoEdgeSpec,
  DominoGraphModel,
  DominoNodeSpec,
  InfrastructureIssue,
  InterventionCandidate,
  IssueCategory,
  OptimizationPortfolioResult,
  SimulationOutcome,
  SimulationParams,
} from '../src/types.ts';

export const CATEGORY_LABELS: Record<IssueCategory, string> = {
  drainage_blockage: 'Drainage Blockage',
  potholes_road_damage: 'Potholes & Road Damage',
  water_leakage: 'Water Leakage',
  garbage_accumulation: 'Garbage Accumulation',
  waterlogging: 'Waterlogging',
  pedestrian_hazard: 'Pedestrian Infrastructure Hazard',
};

interface DominoTemplate {
  nodes: DominoNodeSpec[];
  edges: DominoEdgeSpec[];
}

const DOMINO_TEMPLATES: Record<IssueCategory, DominoTemplate> = {
  drainage_blockage: {
    nodes: [
      {
        id: 'n1',
        label: 'Blocked Stormwater Inlet / Drain',
        stage: 'trigger',
        severity: 4,
        propagationWindow: 'Immediate (T+0 hrs)',
        explanation:
          'Silt, solid waste, and plastic film seal curbside grate openings, reducing hydraulic intake area by 45–80%.',
        supportingEvidence:
          'Field imagery and visual grate occlusion assessment.',
        sourceCitation: 'CPHEEO Manual on Storm Water Drainage Systems (2019)',
        evidenceType: 'documented-engineering-link',
        interventionHint:
          'Deploy mechanical jetting + manual grate clearance before next rain spell.',
      },
      {
        id: 'n2',
        label: 'Localized Surface Waterlogging',
        stage: 'primary_cascade',
        severity: 4,
        propagationWindow: '15–45 mins under >=25 mm/hr rain',
        explanation:
          'Runoff unable to enter subsurface trunk drains accumulates across low-camber road shoulders and curb lanes.',
        supportingEvidence:
          'Hydraulic continuity principle: blocked inlet inflow forces surface ponding at topographic low points.',
        sourceCitation: 'NDMA Urban Flooding Management Guidelines',
        evidenceType: 'documented-engineering-link',
        interventionHint:
          'Install debris baffle / silt trap basket & clear downstream manhole throat.',
      },
      {
        id: 'n3',
        label: 'Asphalt Stripping & Pothole Formation',
        stage: 'secondary_cascade',
        severity: 4,
        propagationWindow: '12–72 hrs of traffic over ponded surface',
        explanation:
          'Standing water infiltrates micro-cracks; cyclic tyre hydrostatic pressure strips bitumen binder from aggregate.',
        supportingEvidence:
          'Moisture-induced pavement stripping accelerates exponentially when wearing course remains submerged.',
        sourceCitation: 'IRC:SP:42-2014 Guidelines on Road Drainage',
        evidenceType: 'documented-engineering-link',
        interventionHint:
          'Seal shoulder cracks and restore positive cross-fall after dewatering.',
      },
      {
        id: 'n4',
        label: 'Arterial Traffic Bottleneck & Bus Delay',
        stage: 'civic_impact',
        severity: 4,
        propagationWindow: '30–90 mins post-ponding',
        explanation:
          'Vehicles decelerate or merge away from submerged outer lanes and water-obscured potholes, halving corridor throughput.',
        supportingEvidence:
          'Observed correlation on multi-lane urban corridors during monsoon peak hours.',
        sourceCitation: 'Urban Arterial Capacity Reduction Literature (HCM)',
        evidenceType: 'plausible-cascade-risk',
        interventionHint:
          'Issue commuter advisory & stage traffic marshals if depth exceeds 150 mm.',
      },
      {
        id: 'n5',
        label: 'Delayed Emergency Vehicle Access',
        stage: 'civic_impact',
        severity: 5,
        propagationWindow: 'During peak gridlock / >=300 mm depth',
        explanation:
          'Ambulance and fire response times degrade when alternative arterial detours are simultaneously congested.',
        supportingEvidence:
          'Plausible downstream societal risk contingent on road network redundancy and flood depth.',
        sourceCitation: 'Mumbai Disaster Management Plan — Hospital Corridor Assessment',
        evidenceType: 'plausible-cascade-risk',
        interventionHint:
          'Pre-position mobile suction pump & enforce zero-parking buffer around hospital feeder.',
      },
    ],
    edges: [
      {
        id: 'e1-2',
        source: 'n1',
        target: 'n2',
        label: 'Intake capacity loss forces surface ponding',
        evidenceType: 'documented-engineering-link',
        mechanism: 'Grate occlusion blocks vertical stormwater entry into lateral pipe.',
      },
      {
        id: 'e2-3',
        source: 'n2',
        target: 'n3',
        label: 'Submerged bitumen undergoes hydraulic stripping',
        evidenceType: 'documented-engineering-link',
        mechanism: 'Tyre load pumps trapped water into asphalt voids, breaking binder adhesion.',
      },
      {
        id: 'e3-4',
        source: 'n3',
        target: 'n4',
        label: 'Lane avoidance compresses corridor capacity',
        evidenceType: 'plausible-cascade-risk',
        mechanism: 'Drivers brake and weave around submerged craters, triggering queue shockwaves.',
      },
      {
        id: 'e2-4',
        source: 'n2',
        target: 'n4',
        label: 'Standing water slows kerbside transit lanes',
        evidenceType: 'documented-engineering-link',
        mechanism: 'Shallow flooding forces speed drop below 15 km/h.',
      },
      {
        id: 'e4-5',
        source: 'n4',
        target: 'n5',
        label: 'Gridlock delays ambulance & emergency routing',
        evidenceType: 'plausible-cascade-risk',
        mechanism: 'Constrained arterial width prevents emergency vehicle overtaking.',
      },
    ],
  },
  potholes_road_damage: {
    nodes: [
      {
        id: 'n1',
        label: 'Asphalt Surface Failure / Pothole',
        stage: 'trigger',
        severity: 4,
        propagationWindow: 'Immediate (T+0 hrs)',
        explanation:
          'Fractured wearing course exposes granular base layer to direct moisture and dynamic axle loads.',
        supportingEvidence: 'Visible pavement crater and cracked perimeter.',
        sourceCitation: 'IRC:82-2015 Code of Practice for Maintenance of Bituminous Surfaces',
        evidenceType: 'documented-engineering-link',
        interventionHint: 'Square-cut edges, tack coat, and compact dense bituminous patch.',
      },
      {
        id: 'n2',
        label: 'Sub-Base Saturation & Cavity Expansion',
        stage: 'primary_cascade',
        severity: 4,
        propagationWindow: '6–48 hrs during wet weather',
        explanation:
          'Rainwater pools inside the crater, softening underlying WMM sub-base and doubling crater diameter.',
        supportingEvidence: 'Hydro-mechanical pumping under heavy axle traffic.',
        sourceCitation: 'IRC:SP:42 Road Drainage Guidelines',
        evidenceType: 'documented-engineering-link',
        interventionHint: 'Dewater cavity and stabilize base prior to patching.',
      },
      {
        id: 'n3',
        label: 'Two-Wheeler Skid & Pedestrian Splash Hazard',
        stage: 'secondary_cascade',
        severity: 5,
        propagationWindow: 'Immediate under low visibility',
        explanation:
          'Water-filled potholes disguise depth, risking sudden wheel drop for motorcycles and auto-rickshaws.',
        supportingEvidence: 'Road safety collision risk factor on mixed-traffic Indian arterials.',
        sourceCitation: 'MoRTH Road Safety Engineering Guidelines',
        evidenceType: 'plausible-cascade-risk',
        interventionHint: 'Place reflective barricades immediately until permanent patch.',
      },
      {
        id: 'n4',
        label: 'Congestion Spillback & Swerve Collisions',
        stage: 'civic_impact',
        severity: 4,
        propagationWindow: 'Peak traffic hours',
        explanation:
          'Abrupt lane-change maneuvers around craters create rear-end friction and upstream junction lock.',
        supportingEvidence: 'Traffic flow bottleneck observed at lane-constricted segments.',
        sourceCitation: 'Urban Traffic Operations Assessment',
        evidenceType: 'plausible-cascade-risk',
        interventionHint: 'Prioritize overnight milling and rapid-set repair.',
      },
    ],
    edges: [
      {
        id: 'e1-2',
        source: 'n1',
        target: 'n2',
        label: 'Ponded cavity softens granular base',
        evidenceType: 'documented-engineering-link',
        mechanism: 'Water trapped in unsealed depression weakens load-bearing sub-base.',
      },
      {
        id: 'e1-3',
        source: 'n1',
        target: 'n3',
        label: 'Submerged depth creates severe two-wheeler risk',
        evidenceType: 'plausible-cascade-risk',
        mechanism: 'Opaque puddle surface masks vertical drop-off.',
      },
      {
        id: 'e2-4',
        source: 'n2',
        target: 'n4',
        label: 'Expanding crater narrows usable carriageway',
        evidenceType: 'plausible-cascade-risk',
        mechanism: 'Effective lane count drops as traffic avoids damaged wheel-path.',
      },
    ],
  },
  water_leakage: {
    nodes: [
      {
        id: 'n1',
        label: 'Pressurized Main / Valve Seepage',
        stage: 'trigger',
        severity: 4,
        propagationWindow: 'Immediate (T+0 hrs)',
        explanation:
          'Gasket fatigue or joint fracture releases treated municipal water continuously into surrounding bedding.',
        supportingEvidence: 'Persistent surface wetting unrelated to rainfall.',
        sourceCitation: 'CPHEEO Manual on Water Supply and Treatment',
        evidenceType: 'documented-engineering-link',
        interventionHint: 'Isolate sector valve and pressure-test flanged joint.',
      },
      {
        id: 'n2',
        label: 'Sub-Grade Soil Washout & Voiding',
        stage: 'primary_cascade',
        severity: 4,
        propagationWindow: '24–96 hrs continuous seepage',
        explanation:
          'Escaping pressurized water erodes fine soil particles beneath pavement slabs, creating hidden cavities.',
        supportingEvidence: 'Geotechnical piping erosion beneath utility trenches.',
        sourceCitation: 'ASCE Pipeline Trench Backfill Standards',
        evidenceType: 'documented-engineering-link',
        interventionHint: 'Acoustic leak localization and controlled trench excavation.',
      },
      {
        id: 'n3',
        label: 'Negative-Pressure Contamination Risk',
        stage: 'secondary_cascade',
        severity: 5,
        propagationWindow: 'During intermittent supply shutoff',
        explanation:
          'When supply pressure drops, surrounding groundwater or sewer seepage can intrude through the same fracture.',
        supportingEvidence:
          'Documented cross-contamination pathway in intermittent pressurized distribution networks.',
        sourceCitation: 'WHO Water Safety Plan Guidelines',
        evidenceType: 'plausible-cascade-risk',
        interventionHint: 'Issue precautionary boil-water advisory & residual chlorine test downstream.',
      },
      {
        id: 'n4',
        label: 'Road Cave-In & Utility Corridor Disruption',
        stage: 'civic_impact',
        severity: 4,
        propagationWindow: '3–14 days if unaddressed',
        explanation:
          'Loss of sub-grade support leads to sudden slab settlement, damaging adjacent power or telecom ducts.',
        supportingEvidence: 'Observed pavement subsidence over leaking distribution lines.',
        sourceCitation: 'Municipal Utility Coordination Records',
        evidenceType: 'plausible-cascade-risk',
        interventionHint: 'Compact flowable fill after clamp/gasket replacement.',
      },
    ],
    edges: [
      {
        id: 'e1-2',
        source: 'n1',
        target: 'n2',
        label: 'Pressurized flow erodes bedding fines',
        evidenceType: 'documented-engineering-link',
        mechanism: 'Continuous water jetting carries silt into adjacent storm ducts.',
      },
      {
        id: 'e1-3',
        source: 'n1',
        target: 'n3',
        label: 'Pressure drop enables back-siphonage risk',
        evidenceType: 'plausible-cascade-risk',
        mechanism: 'Intermittent supply cycles draw surrounding effluent into breach.',
      },
      {
        id: 'e2-4',
        source: 'n2',
        target: 'n4',
        label: 'Sub-surface void undermines road slab',
        evidenceType: 'documented-engineering-link',
        mechanism: 'Unbacked asphalt collapses under heavy commercial axles.',
      },
    ],
  },
  garbage_accumulation: {
    nodes: [
      {
        id: 'n1',
        label: 'Uncollected Solid Waste Mound',
        stage: 'trigger',
        severity: 3,
        propagationWindow: 'Immediate (T+0 hrs)',
        explanation:
          'Overflowing commercial and household plastics accumulate along road margins and open drainage channels.',
        supportingEvidence: 'Visible uncollected waste near curb or nallah edge.',
        sourceCitation: 'Swachh Bharat Urban Solid Waste Management Manual',
        evidenceType: 'documented-engineering-link',
        interventionHint: 'Schedule immediate compactor clearance and bin capacity upgrade.',
      },
      {
        id: 'n2',
        label: 'Stormwater Wash-In & Culvert Choking',
        stage: 'primary_cascade',
        severity: 4,
        propagationWindow: 'First rainfall >=15 mm/hr',
        explanation:
          'Sheet runoff carries lightweight plastics directly onto catch-basin grates and culvert trash screens.',
        supportingEvidence: 'Direct hydraulic transport of floatables into storm inlets.',
        sourceCitation: 'CPHEEO Urban Storm Drainage Manual',
        evidenceType: 'documented-engineering-link',
        interventionHint: 'Install kerbside mesh screen & clear upstream channel.',
      },
      {
        id: 'n3',
        label: 'Vector Breeding & Leachate Runoff',
        stage: 'secondary_cascade',
        severity: 4,
        propagationWindow: '48–96 hrs warm humid conditions',
        explanation:
          'Stagnant rainwater trapped in discarded containers creates mosquito breeding habitats and organic leachate.',
        supportingEvidence: 'Public health vector risk correlation during monsoon months.',
        sourceCitation: 'NVBDCP Urban Vector Control Protocol',
        evidenceType: 'plausible-cascade-risk',
        interventionHint: 'Sanitize pad and apply larvicide post waste removal.',
      },
      {
        id: 'n4',
        label: 'Ward Flood Amplification & Sanitation Alert',
        stage: 'civic_impact',
        severity: 4,
        propagationWindow: 'Next heavy rain event',
        explanation:
          'Downstream drainage chokepoint triggers localized flooding even in moderate rainfall.',
        supportingEvidence: 'Plausible cascading hydraulic restriction.',
        sourceCitation: 'Urban Flood Resilience Studies',
        evidenceType: 'plausible-cascade-risk',
        interventionHint: 'Establish daily micro-collection checkpoint before monsoon peak.',
      },
    ],
    edges: [
      {
        id: 'e1-2',
        source: 'n1',
        target: 'n2',
        label: 'Runoff sweeps floatables onto drain grates',
        evidenceType: 'documented-engineering-link',
        mechanism: 'Overland flow mobilizes plastic packaging into inlet throats.',
      },
      {
        id: 'e1-3',
        source: 'n1',
        target: 'n3',
        label: 'Organic waste & pooled water harbor vectors',
        evidenceType: 'plausible-cascade-risk',
        mechanism: 'Retained moisture accelerates mosquito larvae lifecycle.',
      },
      {
        id: 'e2-4',
        source: 'n2',
        target: 'n4',
        label: 'Choked culvert induces flash ponding',
        evidenceType: 'documented-engineering-link',
        mechanism: 'Reduced cross-sectional area forces upstream surcharge.',
      },
    ],
  },
  waterlogging: {
    nodes: [
      {
        id: 'n1',
        label: 'Active Carriageway Waterlogging',
        stage: 'trigger',
        severity: 5,
        propagationWindow: 'Immediate (T+0 hrs)',
        explanation:
          'Stormwater depth exceeds kerb height across low-lying intersection or underpass, submerging road crown.',
        supportingEvidence: 'Observed standing water depth and traffic splash wakes.',
        sourceCitation: 'NDMA Urban Flood Standard Operating Procedures',
        evidenceType: 'documented-engineering-link',
        interventionHint: 'Activate mobile dewatering pumps & verify outfall flap gate.',
      },
      {
        id: 'n2',
        label: 'Electrical Feeder & Signal Short-Circuit Risk',
        stage: 'primary_cascade',
        severity: 5,
        propagationWindow: 'When water exceeds 250 mm',
        explanation:
          'Rising water approaches kerbside pillar boxes and traffic signal controllers, prompting preventive power cutoffs.',
        supportingEvidence: 'Electrical safety clearance thresholds for street cabinets.',
        sourceCitation: 'CEA Safety Regulations for Urban Distribution',
        evidenceType: 'plausible-cascade-risk',
        interventionHint: 'Inspect pillar plinth elevation and de-energize compromised boxes.',
      },
      {
        id: 'n3',
        label: 'Transit Immobilization & Commuter Stranding',
        stage: 'secondary_cascade',
        severity: 4,
        propagationWindow: '30–120 mins',
        explanation:
          'Low-floor buses and passenger vehicles stall when water reaches air-intake level, blocking recovery lanes.',
        supportingEvidence: 'Vehicle wading depth limits (~300 mm for passenger cars).',
        sourceCitation: 'Metropolitan Transit Monsoon Contingency Manual',
        evidenceType: 'documented-engineering-link',
        interventionHint: 'Divert bus routes early and stage tow recovery unit.',
      },
      {
        id: 'n4',
        label: 'Emergency Corridor Isolation & Pavement Decay',
        stage: 'civic_impact',
        severity: 5,
        propagationWindow: '2–24 hrs post-event',
        explanation:
          'Hospital access corridors face severe delays while saturated asphalt develops widespread pothole clusters.',
        supportingEvidence: 'Compound infrastructure degradation observed after prolonged inundation.',
        sourceCitation: 'Post-Monsoon Road Audit Frameworks',
        evidenceType: 'plausible-cascade-risk',
        interventionHint: 'Schedule post-recession structural audit and holding-tank expansion.',
      },
    ],
    edges: [
      {
        id: 'e1-2',
        source: 'n1',
        target: 'n2',
        label: 'Rising water threatens kerbside power pillars',
        evidenceType: 'plausible-cascade-risk',
        mechanism: 'Ingress into low-mounted junction boxes triggers protective trip.',
      },
      {
        id: 'e1-3',
        source: 'n1',
        target: 'n3',
        label: 'Wading depth stalls low-clearance transit',
        evidenceType: 'documented-engineering-link',
        mechanism: 'Hydro-lock and exhaust backpressure halt vehicles in corridor.',
      },
      {
        id: 'e3-4',
        source: 'n3',
        target: 'n4',
        label: 'Stalled vehicles block emergency & maintenance access',
        evidenceType: 'plausible-cascade-risk',
        mechanism: 'Immobilized traffic prevents pump trucks and ambulances from passing.',
      },
    ],
  },
  pedestrian_hazard: {
    nodes: [
      {
        id: 'n1',
        label: 'Damaged Footpath / Missing Drain Cover',
        stage: 'trigger',
        severity: 4,
        propagationWindow: 'Immediate (T+0 hrs)',
        explanation:
          'Fractured concrete slab or dislodged manhole lid exposes pedestrians to falls or open drop hazards.',
        supportingEvidence: 'Visible walkway discontinuity or uncovered trench.',
        sourceCitation: 'IRC:103-2012 Guidelines for Pedestrian Facilities',
        evidenceType: 'documented-engineering-link',
        interventionHint: 'Install temporary safety barricades and replace precast FRC slab.',
      },
      {
        id: 'n2',
        label: 'Forced Pedestrian Spillover onto Carriageway',
        stage: 'primary_cascade',
        severity: 4,
        propagationWindow: 'Continuous during peak commuter hours',
        explanation:
          'Walkers step off unusable sidewalks directly into active motor-vehicle lanes.',
        supportingEvidence: 'Direct pedestrian trajectory displacement around footpath obstructions.',
        sourceCitation: 'Urban Street Design Guidelines (MoHUA)',
        evidenceType: 'documented-engineering-link',
        interventionHint: 'Create protected temporary pedestrian walkway channel.',
      },
      {
        id: 'n3',
        label: 'Elevated Vehicle–Pedestrian Conflict Risk',
        stage: 'secondary_cascade',
        severity: 5,
        propagationWindow: 'Dusk / low visibility / rain',
        explanation:
          'Mixed pedestrian and heavy transit flow in outer lane raises collision probability, especially near schools and stations.',
        supportingEvidence: 'Plausible injury severity escalation when lighting or drainage is poor.',
        sourceCitation: 'WHO Pedestrian Safety Manual',
        evidenceType: 'plausible-cascade-risk',
        interventionHint: 'Add high-visibility cones and expedited 24-hour slab restoration.',
      },
      {
        id: 'n4',
        label: 'Debris Entry into Sub-Footpath Utility Drain',
        stage: 'civic_impact',
        severity: 3,
        propagationWindow: 'Next rain event',
        explanation:
          'Broken slab openings permit road silt and litter to fall directly into roadside box drains.',
        supportingEvidence: 'Observed drain clogging downstream of broken footpath covers.',
        sourceCitation: 'Municipal Storm Drain Maintenance Audit',
        evidenceType: 'plausible-cascade-risk',
        interventionHint: 'Clear trench cavity before seating locked FRC cover.',
      },
    ],
    edges: [
      {
        id: 'e1-2',
        source: 'n1',
        target: 'n2',
        label: 'Impassable sidewalk pushes walkers into traffic',
        evidenceType: 'documented-engineering-link',
        mechanism: 'Physical gap forces detours around curb edge.',
      },
      {
        id: 'e2-3',
        source: 'n2',
        target: 'n3',
        label: 'Shared lane increases pedestrian collision exposure',
        evidenceType: 'plausible-cascade-risk',
        mechanism: 'Reduced lateral clearance between buses/cars and commuters.',
      },
      {
        id: 'e1-4',
        source: 'n1',
        target: 'n4',
        label: 'Open slab gap admits street debris into drain',
        evidenceType: 'plausible-cascade-risk',
        mechanism: 'Unprotected opening acts as sediment funnel during runoff.',
      },
    ],
  },
};

export function buildDominoGraphForIssue(issue: InfrastructureIssue): DominoGraphModel {
  const template = DOMINO_TEMPLATES[issue.category] ?? DOMINO_TEMPLATES.drainage_blockage;
  const nodes = template.nodes.map((n, index) => {
    const adjustedSeverity =
      index === 0
        ? issue.severity
        : Math.min(5, Math.max(2, Math.round((n.severity + issue.severity) / 2)));
    return {
      ...n,
      severity: adjustedSeverity,
      label: index === 0 ? `${n.label} (${issue.wardOrDistrict.split('·')[0].trim()})` : n.label,
    };
  });

  return {
    issueId: issue.id,
    issueTitle: issue.title,
    rootCategory: issue.category,
    nodes,
    edges: template.edges,
  };
}

interface StrategyBlueprint {
  strategyType: InterventionCandidate['strategyType'];
  actionTitle: string;
  baseCostInr: number;
  baseRiskReductionPct: number;
  urgencyBoost: number;
  costBasisNote: string;
}

const STRATEGY_LIBRARY: Record<IssueCategory, StrategyBlueprint[]> = {
  drainage_blockage: [
    {
      strategyType: 'emergency_clearance',
      actionTitle: 'Mechanical Jetting & Catch-Basin Grate Desilting',
      baseCostInr: 120000,
      baseRiskReductionPct: 64,
      urgencyBoost: 15,
      costBasisNote: 'Illustrative benchmark estimate for 1-day suction-jetting crew & silt disposal.',
    },
    {
      strategyType: 'structural_retrofit',
      actionTitle: 'High-Flow Grate Retrofit + Stainless Silt Trap Basket',
      baseCostInr: 340000,
      baseRiskReductionPct: 86,
      urgencyBoost: 8,
      costBasisNote: 'Illustrative benchmark estimate including fabricated inlet frame & civil collar.',
    },
  ],
  waterlogging: [
    {
      strategyType: 'monitoring_containment',
      actionTitle: 'Mobile Dewatering Pump Staging & Outfall Flap Check',
      baseCostInr: 380000,
      baseRiskReductionPct: 62,
      urgencyBoost: 18,
      costBasisNote: 'Illustrative benchmark estimate for temporary pump deployment & operator shift.',
    },
    {
      strategyType: 'structural_retrofit',
      actionTitle: 'Micro-Tunnel Relief Drain & Sump Capacity Augmentation',
      baseCostInr: 950000,
      baseRiskReductionPct: 88,
      urgencyBoost: 6,
      costBasisNote: 'Illustrative benchmark estimate for sub-surface lateral relief connector.',
    },
  ],
  potholes_road_damage: [
    {
      strategyType: 'emergency_clearance',
      actionTitle: 'Dewatering & Rapid Cold-Mix Bituminous Patching',
      baseCostInr: 95000,
      baseRiskReductionPct: 58,
      urgencyBoost: 14,
      costBasisNote: 'Illustrative benchmark estimate for emergency wet-weather patching batch.',
    },
    {
      strategyType: 'preventive_rehab',
      actionTitle: 'Full-Depth Milling, Sub-Base Stabilization & Hot-Mix Resurfacing',
      baseCostInr: 410000,
      baseRiskReductionPct: 89,
      urgencyBoost: 7,
      costBasisNote: 'Illustrative benchmark estimate for 60 sqm structural pavement rehabilitation.',
    },
  ],
  water_leakage: [
    {
      strategyType: 'emergency_clearance',
      actionTitle: 'Valve Chamber Isolation & High-Pressure Clamp Repair',
      baseCostInr: 185000,
      baseRiskReductionPct: 76,
      urgencyBoost: 16,
      costBasisNote: 'Illustrative benchmark estimate for main isolation, clamp fitment & backfill.',
    },
    {
      strategyType: 'structural_retrofit',
      actionTitle: 'Corroded Pipe Segment Replacement & Acoustic Pressure Logger',
      baseCostInr: 460000,
      baseRiskReductionPct: 92,
      urgencyBoost: 6,
      costBasisNote: 'Illustrative benchmark estimate for ductile-iron spool replacement & telemetry.',
    },
  ],
  garbage_accumulation: [
    {
      strategyType: 'emergency_clearance',
      actionTitle: 'Compactor Clearance, Drain Edge Sweep & Larvicide Sanitization',
      baseCostInr: 75000,
      baseRiskReductionPct: 68,
      urgencyBoost: 14,
      costBasisNote: 'Illustrative benchmark estimate for rapid crew clearance and channel sweep.',
    },
    {
      strategyType: 'preventive_rehab',
      actionTitle: 'Covered Transfer Bin Enclosure & Culvert Debris Screen',
      baseCostInr: 230000,
      baseRiskReductionPct: 84,
      urgencyBoost: 7,
      costBasisNote: 'Illustrative benchmark estimate for covered bin bay and galvanized trash rack.',
    },
  ],
  pedestrian_hazard: [
    {
      strategyType: 'emergency_clearance',
      actionTitle: 'Safety Barricading & Precast FRC Drain Cover Replacement',
      baseCostInr: 110000,
      baseRiskReductionPct: 72,
      urgencyBoost: 15,
      costBasisNote: 'Illustrative benchmark estimate for heavy-duty FRC slab seating and curb repair.',
    },
    {
      strategyType: 'preventive_rehab',
      actionTitle: 'Continuous Tactile Footpath Reconstruction & Bollard Guard',
      baseCostInr: 360000,
      baseRiskReductionPct: 90,
      urgencyBoost: 6,
      costBasisNote: 'Illustrative benchmark estimate for 40m accessible footpath reconstruction.',
    },
  ],
};

export function computeBaselineReu(
  issue: InfrastructureIssue,
  connectedRisksCount: number
): number {
  // Dimensionless Risk Exposure Units: Severity (1-5) * Criticality (1-5) * Cascade Multiplier * log10(Pop)
  const cascadeMultiplier = 1 + 0.15 * connectedRisksCount;
  const popScale = Math.log10(Math.max(10, issue.populationAffectedEst));
  return Number(
    (issue.severity * issue.infrastructureImportance * cascadeMultiplier * popScale).toFixed(2)
  );
}

export function generateInterventionCandidates(
  issues: InfrastructureIssue[]
): InterventionCandidate[] {
  const activeIssues = issues.filter((i) => i.status !== 'resolved');
  if (activeIssues.length === 0) return [];

  interface RawCandidate {
    issue: InfrastructureIssue;
    strat: StrategyBlueprint;
    connectedRisksCount: number;
    estimatedCostInr: number;
    confidence: number;
    urgencyScore: number;
    baselineReu: number;
    mitigatedReu: number;
    efficiencyRatio: number;
  }

  const rawList: RawCandidate[] = [];

  for (const issue of activeIssues) {
    const graph = buildDominoGraphForIssue(issue);
    const connectedRisksCount = graph.edges.length;
    const strategies = STRATEGY_LIBRARY[issue.category] ?? STRATEGY_LIBRARY.drainage_blockage;

    // Conservative evidence confidence: live AI score if present, else status-based field prior (0.60 verified, 0.45 unverified)
    const confidence =
      issue.aiConfidence !== null && issue.aiConfidence !== undefined
        ? issue.aiConfidence
        : issue.status === 'verified' || issue.status === 'intervention_planned'
        ? 0.6
        : 0.45;

    const baselineReu = computeBaselineReu(issue, connectedRisksCount);

    for (const strat of strategies) {
      const severityFactor = 0.75 + issue.severity * 0.1;
      const estimatedCostInr = Math.round((strat.baseCostInr * severityFactor) / 5000) * 5000;
      const urgencyScore = Math.min(
        100,
        Math.round(issue.severity * 15 + strat.urgencyBoost + issue.infrastructureImportance * 2)
      );
      const mitigatedReu = Number((baselineReu * (strat.baseRiskReductionPct / 100)).toFixed(2));
      const efficiencyRatio = mitigatedReu / Math.max(1, estimatedCostInr / 100000);

      rawList.push({
        issue,
        strat,
        connectedRisksCount,
        estimatedCostInr,
        confidence,
        urgencyScore,
        baselineReu,
        mitigatedReu,
        efficiencyRatio,
      });
    }
  }

  // Dynamic city-scoped normalization against observed maximums (no hardcoded magic ceilings)
  const maxPop = Math.max(1, ...rawList.map((r) => r.issue.populationAffectedEst));
  const maxCascade = Math.max(1, ...rawList.map((r) => r.connectedRisksCount));
  const maxEfficiency = Math.max(0.01, ...rawList.map((r) => r.efficiencyRatio));

  const candidates: InterventionCandidate[] = rawList.map((r) => {
    const severityNorm = (r.issue.severity / 5) * 100;
    const cascadeNorm = (r.connectedRisksCount / maxCascade) * 100;
    const popNorm = (Math.log10(Math.max(10, r.issue.populationAffectedEst)) / Math.log10(Math.max(10, maxPop))) * 100;
    const infraNorm = (r.issue.infrastructureImportance / 5) * 100;
    const confNorm = r.confidence * 100;
    const efficiencyNorm = (r.efficiencyRatio / maxEfficiency) * 100;

    const severityPts = Number((0.25 * severityNorm).toFixed(1));
    const cascadePts = Number((0.2 * cascadeNorm).toFixed(1));
    const exposurePts = Number((0.2 * popNorm).toFixed(1));
    const importancePts = Number((0.15 * infraNorm).toFixed(1));
    const confidencePts = Number((0.1 * confNorm).toFixed(1));
    const efficiencyPts = Number((0.1 * efficiencyNorm).toFixed(1));

    const priorityScore = Number(
      (
        severityPts +
        cascadePts +
        exposurePts +
        importancePts +
        confidencePts +
        efficiencyPts
      ).toFixed(1)
    );

    const reasoning = `Baseline ${r.baselineReu} REU · Mitigates ${r.mitigatedReu} REU (-${r.strat.baseRiskReductionPct}%) · Severity ${r.issue.severity}/5 · ${r.connectedRisksCount} cascade links · ~${r.issue.populationAffectedEst.toLocaleString()} exposed.`;

    return {
      id: `cand-${r.issue.id}-${r.strat.strategyType}`,
      issueId: r.issue.id,
      issueTitle: r.issue.title,
      wardOrDistrict: r.issue.wardOrDistrict,
      actionTitle: r.strat.actionTitle,
      strategyType: r.strat.strategyType,
      estimatedCostInr: r.estimatedCostInr,
      riskReductionPct: r.strat.baseRiskReductionPct,
      connectedRisksCount: r.connectedRisksCount,
      populationAffectedEst: r.issue.populationAffectedEst,
      infrastructureImportance: r.issue.infrastructureImportance,
      urgencyScore: r.urgencyScore,
      evidenceConfidence: r.confidence,
      priorityScore,
      scoreBreakdown: {
        severityPts,
        cascadePts,
        exposurePts,
        importancePts,
        confidencePts,
        efficiencyPts,
        baselineReu: r.baselineReu,
        mitigatedReu: r.mitigatedReu,
      },
      reasoning,
      costBasisNote: r.strat.costBasisNote,
    };
  });

  return candidates.sort((a, b) => b.priorityScore - a.priorityScore);
}

export function optimizeInterventionPortfolio(
  issues: InfrastructureIssue[],
  budgetInr: number
): OptimizationPortfolioResult {
  const allCandidates = generateInterventionCandidates(issues);
  const unit = 5000;
  const maxUnits = Math.max(0, Math.floor(budgetInr / unit));

  // Group candidates by issueId so at most one strategy is selected per issue
  const byIssue = new Map<string, InterventionCandidate[]>();
  for (const cand of allCandidates) {
    const arr = byIssue.get(cand.issueId) ?? [];
    arr.push(cand);
    byIssue.set(cand.issueId, arr);
  }
  const groups = Array.from(byIssue.values());

  // Total baseline Risk Exposure Units (REU) across all unique active issues
  const totalBaselineReu = Number(
    groups
      .reduce((sum, g) => sum + (g[0]?.scoreBreakdown.baselineReu ?? 0), 0)
      .toFixed(2)
  );

  // Exact Multiple-Choice Knapsack DP maximizing total mitigated REU under budget constraint
  const dp = new Float64Array(maxUnits + 1);
  const choice: Array<Map<number, InterventionCandidate>> = groups.map(() => new Map());

  for (let g = 0; g < groups.length; g++) {
    const group = groups[g];
    const nextDp = new Float64Array(dp);
    for (let w = maxUnits; w >= 0; w--) {
      for (const item of group) {
        const costUnits = Math.ceil(item.estimatedCostInr / unit);
        if (costUnits <= w) {
          const itemValue = item.scoreBreakdown.mitigatedReu;
          const candidateVal = dp[w - costUnits] + itemValue;
          if (candidateVal > nextDp[w]) {
            nextDp[w] = candidateVal;
            choice[g].set(w, item);
          }
        }
      }
    }
    dp.set(nextDp);
  }

  // Backtrack selected items
  const selected: InterventionCandidate[] = [];
  let remW = maxUnits;
  for (let g = groups.length - 1; g >= 0; g--) {
    const picked = choice[g].get(remW);
    if (picked) {
      selected.push({ ...picked, selectedInBudget: true });
      remW -= Math.ceil(picked.estimatedCostInr / unit);
    }
  }
  selected.sort((a, b) => b.priorityScore - a.priorityScore);

  const selectedIds = new Set(selected.map((s) => s.id));
  const alternativeOptions = allCandidates
    .filter((c) => !selectedIds.has(c.id))
    .slice(0, 12);

  const totalAllocatedInr = selected.reduce((sum, s) => sum + s.estimatedCostInr, 0);
  const budgetUtilizationPct =
    budgetInr > 0 ? Number(((totalAllocatedInr / budgetInr) * 100).toFixed(1)) : 0;

  const totalMitigatedReu = Number(
    selected.reduce((sum, s) => sum + s.scoreBreakdown.mitigatedReu, 0).toFixed(2)
  );

  const expectedAggregateRiskReductionPct =
    totalBaselineReu > 0
      ? Number(Math.min(100, (totalMitigatedReu / totalBaselineReu) * 100).toFixed(1))
      : 0;

  return {
    budgetInr,
    totalAllocatedInr,
    budgetUtilizationPct,
    totalBaselineReu,
    totalMitigatedReu,
    expectedAggregateRiskReductionPct,
    selectedInterventions: selected,
    alternativeOptions,
    scoringFormulaSummary:
      'REU_i = Sev·Imp·(1+0.15·Links)·log10(Pop). Multiple-Choice Knapsack maximizes Σ ΔREU = Σ(REU_i · RiskCut_s) subject to Σ Cost ≤ Budget; Priority Score normalizes weights dynamically against active city maxima.',
  };
}

export function runSimulation(params: SimulationParams): SimulationOutcome {
  const rainFactor = Math.min(2.0, 0.55 + params.rainfallMmHr / 65);
  const severityBase = (params.severity / 5) * 62;
  const cascadeAmplifier = 1 + (params.connectedProblems - 1) * 0.11;
  const baselineRiskIndex = Math.min(
    100,
    Number((severityBase * rainFactor * cascadeAmplifier).toFixed(1))
  );

  const strategyProfile = {
    none: { mitigation: 0, baseCost: 0, uncertainty: 18 },
    emergency_clearance: { mitigation: 0.48, baseCost: 150000, uncertainty: 16 },
    structural_retrofit: { mitigation: 0.78, baseCost: 480000, uncertainty: 12 },
    hybrid_preventive: { mitigation: 0.86, baseCost: 620000, uncertainty: 10 },
  }[params.strategy];

  const estimatedCostInr = Math.round(
    strategyProfile.baseCost * params.costMultiplier * (0.7 + params.connectedProblems * 0.12)
  );
  const withinBudget = estimatedCostInr <= params.budgetInr;
  const budgetEfficiency =
    estimatedCostInr === 0
      ? 0
      : withinBudget
      ? 1
      : Math.max(0.25, params.budgetInr / estimatedCostInr);

  const effectiveMitigation = strategyProfile.mitigation * budgetEfficiency;
  const postInterventionRiskIndex = Number(
    Math.max(4, baselineRiskIndex * (1 - effectiveMitigation)).toFixed(1)
  );
  const riskReductionPct = Number(
    (
      ((baselineRiskIndex - postInterventionRiskIndex) / Math.max(1, baselineRiskIndex)) *
      100
    ).toFixed(1)
  );

  const stageNames = [
    '01. Trigger Node',
    '02. Surface Ponding',
    '03. Pavement Decay',
    '04. Traffic Bottleneck',
    '05. Emergency Access',
    '06. Ward Spillover',
  ].slice(0, params.connectedProblems);

  const cascadeStages = stageNames.map((stage, idx) => {
    const decay = Math.pow(0.91, idx);
    const beforeExposure = Math.min(100, Number((baselineRiskIndex * decay).toFixed(1)));
    const afterMitigationDecay = Math.min(1, effectiveMitigation * (1 + idx * 0.04));
    const afterExposure = Math.max(
      2,
      Number((beforeExposure * (1 - afterMitigationDecay)).toFixed(1))
    );
    return { stage, beforeExposure, afterExposure };
  });

  return {
    baselineRiskIndex,
    postInterventionRiskIndex,
    riskReductionPct,
    estimatedCostInr,
    budgetUtilizationPct:
      params.budgetInr > 0
        ? Number(((estimatedCostInr / params.budgetInr) * 100).toFixed(1))
        : 0,
    withinBudget,
    cascadeStages,
    uncertaintyBandPct: strategyProfile.uncertainty,
    formulaSummary:
      'BaselineRisk = min(100, 62·(Severity/5)·min(2, 0.55 + Rain/65)·(1 + 0.11·(Nodes - 1))); EffectiveMitigation = StrategyFactor · min(1, Budget / Cost).',
    assumptions: [
      `Hypothetical rainfall stress tested at ${params.rainfallMmHr} mm/hr (runoff stress factor ${rainFactor.toFixed(2)}x); tidal backflow not modeled dynamically.`,
      `Cascade amplification factor is ${cascadeAmplifier.toFixed(2)}x across ${params.connectedProblems} connected nodes assuming standard arterial drainage geometry.`,
      `Estimated cost reflects illustrative unit rates scaled by ${params.costMultiplier.toFixed(2)}x and ${params.connectedProblems} cascade links.`,
      !withinBudget && params.strategy !== 'none'
        ? 'Selected strategy exceeds available budget; modeled mitigation is proportionally constrained.'
        : 'Strategy fits within specified hypothetical budget envelope.',
    ],
  };
}
