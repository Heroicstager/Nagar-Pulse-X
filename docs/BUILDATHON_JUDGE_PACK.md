# Nagar Pulse X — Buildathon Judge Pack

## 30-second pitch

Cities do not experience infrastructure failures one complaint at a time. A blocked drain can create surface ponding, accelerate pavement damage, constrain traffic, and complicate emergency access. Nagar Pulse X turns a field report into an explainable infrastructure cascade, then ranks preventive actions against a constrained budget. Its differentiator is not a black-box risk score: the system exposes the evidence, causal mechanism, assumptions, uncertainty, and data provenance behind each decision.

## The problem

Conventional civic issue trackers are useful for collecting and routing complaints, but an isolated ticket does not explain:
- which downstream systems may be affected;
- which links are grounded in an engineering mechanism versus contextual risk;
- which intervention gives the best modeled risk reduction under a limited budget; or
- how the recommendation changes when rainfall, severity, and network connectivity change.

## The proposed innovation

**City Domino Engine + Explainable Budget Optimizer**

The City Domino Engine converts a defect category into a graph of trigger, primary cascade, secondary cascade, and civic-impact nodes. Each edge carries an evidence class:
- `documented-engineering-link`: a physical mechanism represented by the model and supported by the stated engineering reference;
- `plausible-cascade-risk`: a contingent downstream risk that depends on local traffic, network redundancy, exposure, or field conditions.

The optimizer generates multiple intervention strategies per issue and applies a multiple-choice knapsack dynamic program. It selects at most one strategy per issue while maximizing modeled mitigated Risk Exposure Units (REU) under the budget.

## Architecture

```mermaid
flowchart TD
  A[Citizen / Analyst] --> B[React + TypeScript PWA]
  B --> C[Express API]
  C --> D[SQLite Persistence]
  C --> E[Evidence Analysis]
  E --> F[Gemini Vision API]
  E --> G[Transparent No-AI Fallback]
  C --> H[City Domino Graph Engine]
  C --> I[Budget Optimizer]
  C --> J[Scenario Simulator]
  C --> K[Weather + Geocoding Providers]
  H --> L[Explainable Cascade View]
  I --> M[Ranked Intervention Portfolio]
  J --> N[Before / After Scenario]
  D --> O[Audit Trail + Analytics]
```

## Technical differentiators

1. **Evidence-aware AI:** model output is labelled separately from user hints; fallback mode explicitly withholds confidence and severity when no vision model ran.
2. **Causal transparency:** every graph edge has a mechanism, source label, and evidence class.
3. **Budget-constrained selection:** the optimizer is not a simple sort; it uses a multiple-choice knapsack DP and enforces one selected strategy per issue.
4. **Scenario sensitivity:** the simulator exposes the variables and formula used to create hypothetical outcomes.
5. **Data provenance:** demo/reference records and user-submitted records are distinguishable.
6. **Governance:** role-aware workflows and audit entries make report and intervention actions traceable.
7. **Deployable prototype:** PWA support, responsive layouts, local persistence, CSV export, and offline shell support a practical demonstration.

## Recommended 6-minute live demo

| Time | Screen | What to demonstrate |
|---|---|---|
| 0:00–0:30 | Landing | Explain the gap between complaint tracking and cascade intelligence |
| 0:30–1:00 | Dashboard + Map | Identify Mumbai pilot and explain the demo/reference provenance |
| 1:00–2:00 | Evidence Lab | Analyze a sample photo; show Gemini result or honest no-AI fallback |
| 2:00–3:15 | City Domino | Trace blocked drain → waterlogging → pavement stress; distinguish documented vs plausible edges |
| 3:15–4:30 | Optimizer | Set a constrained budget; explain REU and why a portfolio is selected |
| 4:30–5:15 | Simulator | Increase rainfall/severity and compare modeled baseline vs intervention |
| 5:15–6:00 | Analytics + close | Export issue registry; state the field-validation roadmap |

## Judge questions and concise answers

**How is this different from a complaint app?**  
It models possible downstream infrastructure effects and connects those risks to a budget-constrained preventive portfolio.

**Is every cascade link proven?**  
No. The interface distinguishes documented engineering mechanisms from plausible contextual risks. The latter require local validation.

**Is the AI making the final decision?**  
No. Image analysis is an assistive classification step. Human inspection is required before a report is treated as verified evidence.

**Are the city statistics live BMC data?**  
No. The current Mumbai corridor examples are demonstration/reference data. The project does not claim live BMC SCADA or internal municipal integration.

**Are the savings guaranteed?**  
No. Cost and mitigation values are illustrative model estimates. They need calibration against actual work orders, local rates, and field outcomes.

**What would be required for a real pilot?**  
Verified ward asset inventories, rainfall and waterlogging observations, traffic/network data, municipal work-order history, a civil-engineering validation partner, privacy controls, and a measured pilot evaluation.

## Evidence needed before claiming real-world impact

- Dataset name, owner, licence, extraction date, geography, and refresh cadence.
- Field verification status and timestamp for each real issue.
- Calibration data for cost, risk-reduction, and propagation assumptions.
- Baseline and post-intervention outcome measures.
- Independent validation by civil/transport engineering stakeholders.
- User consent, data retention, deletion, and access-control policies.

## Claims to avoid during judging

Do not claim that the prototype:
- is integrated with BMC internal systems or live municipal sensors;
- predicts actual flood depth or ambulance arrival time;
- proves a causal chain solely from a photograph;
- guarantees a particular percentage reduction in incidents or costs;
- replaces civil engineers, emergency services, or municipal decision-makers.

## Competition improvement roadmap

**Phase 1 — Prototype reliability:** finish automated tests, production build validation, deployment secrets, backups, and security review.

**Phase 2 — Evidence quality:** add source registry records, data timestamps, confidence calibration, and human verification workflow.

**Phase 3 — Pilot readiness:** partner with one ward, validate a small corridor dataset, compare predictions with field observations, and measure maintenance outcomes.

**Phase 4 — Scale:** expand city configuration only after local datasets and engineering parameters are validated.
