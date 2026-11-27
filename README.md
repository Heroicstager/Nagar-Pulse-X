# Nagar Pulse X

**Explainable AI-Powered Urban Infrastructure Cascade Intelligence & Preventive Intervention System**

> Understand the chain. Prevent the crisis.

Nagar Pulse X is a competition prototype for turning citizen-reported infrastructure defects into explainable risk chains and prioritized preventive interventions. It demonstrates how a blocked drain, damaged road, leak, waterlogging event, waste accumulation, or pedestrian hazard can be assessed as a connected urban-systems problem.

## What makes the project different

Most civic-reporting prototypes stop at collecting a complaint and displaying a pin. Nagar Pulse X adds a decision-support layer:

1. **Evidence intake** — citizens submit a report, location, description, and optional photograph.
2. **Evidence inspection** — Gemini Vision can classify visible defects when configured. The fallback deliberately reports that no AI inference ran; it never fabricates confidence.
3. **City Domino Engine** — a causal graph traces possible downstream effects and distinguishes documented engineering links from plausible contextual risks.
4. **Preventive Intervention Optimizer** — compares proposed actions against a budget and ranks a portfolio using transparent scoring.
5. **Scenario Simulator** — lets evaluators test how severity, rainfall, connected problems, budget, and response strategy affect modeled outcomes.
6. **Governance layer** — roles, report status, interventions, and audit events make the workflow inspectable.
7. **Spatial and operational views** — map, analytics, city selection, weather context, PWA/offline shell, and CSV export support a live demonstration.

## Important evidence and integrity rules

- Seed records are **demonstration/reference data**, not live municipal complaints.
- The application does **not** claim BMC/municipal SCADA integration or access to internal government systems.
- A model-generated visual classification is an aid, not an engineering inspection or proof of structural condition.
- Cascade edges marked **plausible-cascade-risk** are hypotheses that depend on local conditions; they must not be presented as proven causation.
- Intervention cost and impact values are illustrative planning estimates, not official tender rates or guaranteed savings.
- Weather and geocoding depend on third-party services and may fall back when unavailable.
- Do not use this prototype to make emergency dispatch, public-safety, or capital-allocation decisions without qualified human review and verified local data.

## Technology

- React 19 + TypeScript + Vite
- Express API + SQLite (`sql.js`)
- Gemini API for optional image understanding
- Leaflet / OpenStreetMap for mapping
- Recharts for analytics
- PWA service worker and offline fallback

## Run locally

### Requirements

- Node.js 22.12+ (Node 22 LTS or newer recommended)
- npm
- A Gemini API key only if you want live image classification

### 1. Install dependencies

```bash
npm install
```

### 2. Create environment file

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set:

```dotenv
PORT=3000
GEMINI_API_KEY=your_google_ai_studio_api_key
GEMINI_MODEL=gemini-3.8-flash
SESSION_SECRET=replace_with_a_random_secret_at_least_32_characters
ADMIN_PASSCODE=choose_a_one_time_admin_setup_passcode
DEMO_MODE=true
```

Generate a strong session secret in PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

Keep `.env` private. Never commit API keys, session secrets, administrator passcodes, database files, or uploaded citizen images.

### 3. Start the application

```bash
npm run dev
```

Open `http://localhost:3000`.

### 4. Production build

```bash
npm run check
npm run start
```

`npm run check` runs TypeScript checking, the intelligence-engine test suite, and the production frontend build. Run it before submitting a new build.

Production requires `SESSION_SECRET` (at least 32 characters). First-run administrator claiming also requires `ADMIN_PASSCODE`. Configure both in the hosting provider's secret manager, not in source code.

## Suggested Buildathon evaluation walkthrough (5–7 minutes)

1. **Landing page (30 sec):** explain the difference between complaint collection and infrastructure cascade intelligence.
2. **Demo workspace (45 sec):** select Mumbai and identify the clearly labelled reference/demo dataset.
3. **Map + report (60 sec):** inspect a known demonstration corridor; submit a sample report with a photo and location.
4. **Evidence Lab (60 sec):** run the image analysis. Show the model label, confidence, observations, and limitations. If the key is absent, explicitly show the honest fallback.
5. **City Domino (75 sec):** open the report's graph. Explain one documented engineering link and one plausible cascade risk; do not conflate them.
6. **Optimizer (60 sec):** set a constrained budget, compare interventions, and explain why the chosen portfolio ranks higher.
7. **Simulator + analytics (60 sec):** change rainfall/severity, show scenario sensitivity, and export the issue registry.
8. **Close (30 sec):** state the next validation milestone: connect verified ward-level asset, rainfall, traffic, and work-order datasets with municipal partners.

## Judge-facing value proposition

**Problem:** urban infrastructure failures are interconnected, but complaint systems commonly represent them as isolated tickets.

**Solution:** Nagar Pulse X connects field evidence to an explainable cascade graph, then to budget-aware preventive action.

**Differentiator:** the project makes uncertainty visible. It separates model output from human verification, engineering mechanisms from plausible consequences, and demonstration data from live operational feeds.

**Expected impact (to be validated):** faster triage, better prioritization of preventive maintenance, and clearer reasoning for why one intervention should be funded before another. No percentage improvement is claimed without a pilot study.

## Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `PORT` | No | HTTP port; defaults to `3000` |
| `GEMINI_API_KEY` | No | Enables Gemini image analysis; absent key uses transparent fallback |
| `GEMINI_MODEL` | No | Model ID; defaults to `gemini-3.8-flash` |
| `SESSION_SECRET` | Production | Stable HMAC signing key; minimum 32 characters |
| `ADMIN_PASSCODE` | Production bootstrap | Protects first administrator claim |
| `DEMO_MODE` | No | Set `false` to disable demo persona login |

## Known limitations / next engineering milestones

- Replace seeded corridor examples with sourced, versioned ward-level datasets and data-refresh timestamps.
- Validate hydraulic and pavement cascade parameters with a civil engineer and local field measurements.
- Add automated unit/integration tests for optimizer scoring, graph generation, authorization, and report validation.
- Add durable database backups, migration/version management, and persistent token revocation for multi-instance deployment.
- Add consent, retention, deletion, and redaction workflows before handling real citizen photographs or personal data.
- Add monitoring and operational alerting before any public pilot.
- Conduct accessibility, mobile-device, load, and security testing.

## License and attribution

Review the licences and attribution requirements of all third-party services and map data before public deployment. OpenStreetMap data is subject to ODbL; third-party API availability and terms can change.

https://nagar-pulse-x.onrender.com/
