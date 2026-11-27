import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import http from 'http';
import path from 'path';
import type {
  InfrastructureIssue,
  IssueCategory,
  IssueStatus,
  SavedIntervention,
  SimulationParams,
  UnitSystem,
  UserRole,
  WeatherSnapshot,
} from './src/types.ts';
import {
  attachUserIfPresent,
  type AuthenticatedRequest,
  extractBearerToken,
  issueSessionToken,
  requireAuth,
  requireRole,
  revokeSessionToken,
} from './server/auth.ts';
import {
  appendAuditLog,
  createIntervention,
  createIssue,
  createUser,
  findUserByEmail,
  getDb,
  getIssueById,
  hasNonDemoAdmin,
  hashPassword,
  listAuditLogs,
  listCities,
  listInterventions,
  listIssues,
  listUsers,
  toUserProfile,
  updateIssueStatus,
  updateUserPreferences,
  updateUserRole,
  UPLOADS_DIR,
  verifyPassword,
} from './server/db.ts';
import { analyzeEvidenceImage } from './server/gemini.ts';
import {
  buildDominoGraphForIssue,
  optimizeInterventionPortfolio,
  runSimulation,
} from './server/intelligence.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_CATEGORIES = new Set<IssueCategory>([
  'drainage_blockage',
  'potholes_road_damage',
  'water_leakage',
  'garbage_accumulation',
  'waterlogging',
  'pedestrian_hazard',
]);

const VALID_STATUSES = new Set<IssueStatus>([
  'reported',
  'verified',
  'in_review',
  'intervention_planned',
  'resolved',
]);

function detectImageMagic(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: 'png', mime: 'image/png' };
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

function saveBase64Image(dataUrlOrBase64: string): string | null {
  const cleaned = dataUrlOrBase64.includes(',')
    ? dataUrlOrBase64.split(',')[1]
    : dataUrlOrBase64;
  const buf = Buffer.from(cleaned, 'base64');
  if (buf.length === 0 || buf.length > 5 * 1024 * 1024) {
    return null;
  }
  const detected = detectImageMagic(buf);
  if (!detected) return null;
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const filename = `${crypto.randomUUID()}.${detected.ext}`;
  const dest = path.resolve(UPLOADS_DIR, filename);
  if (!dest.startsWith(UPLOADS_DIR + path.sep)) return null;
  fs.writeFileSync(dest, buf);
  return `/api/uploads/${filename}`;
}

async function startServer() {
  if (IS_PROD) {
    const sessionSecret = process.env.SESSION_SECRET || '';
    if (sessionSecret.length < 32) {
      throw new Error('SESSION_SECRET must be configured with at least 32 characters in production.');
    }
    if (!(process.env.ADMIN_PASSCODE || '').trim()) {
      console.warn('ADMIN_PASSCODE is not configured; first-run administrator claiming will be disabled.');
    }
  }
  await getDb();

  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers without blocking AI Studio preview iframe
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(self)');
    next();
  });

  app.use(express.json({ limit: '7mb' }));

  // Rate limits
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please wait a moment.' },
  });

  const aiLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    limit: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'AI analysis rate limit reached. Please retry shortly.' },
  });

  const apiLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    limit: 240,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api', apiLimiter);
  app.use('/api', attachUserIfPresent);

  // Serve bundled demonstration images directly from the project image directory.
  // This keeps existing /src/assets/images/... URLs working in both dev and production,
  // without relying on a separate public/demo-assets copy that may not exist.
  app.get('/src/assets/images/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-z0-9_]+\.jpg$/i.test(filename)) {
      res.status(400).json({ error: 'Invalid demonstration image filename.' });
      return;
    }

    const imagesDir = path.resolve(process.cwd(), 'src', 'assets', 'images');
    const imagePath = path.resolve(imagesDir, filename);
    if (!imagePath.startsWith(`${imagesDir}${path.sep}`) || !fs.existsSync(imagePath)) {
      res.status(404).json({ error: 'Demonstration image not found.' });
      return;
    }

    res.sendFile(imagePath, (error) => {
      if (error && !res.headersSent) {
        res.status(404).json({ error: 'Demonstration image could not be served.' });
      }
    });
  });

  // Serve uploaded images safely with path confinement
  app.get('/api/uploads/:filename', (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(rawName)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.sendFile(resolved);
  });

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'nagar-pulse-x', timestamp: new Date().toISOString() });
  });

  // --- AUTHENTICATION ROUTES ---
  app.get('/api/auth/me', (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user ?? null });
  });

  app.post('/api/auth/register', authLimiter, async (req: Request, res: Response) => {
    try {
      const { name, email, password, cityPreference } = req.body as {
        name?: string;
        email?: string;
        password?: string;
        cityPreference?: string;
      };
      if (!name || name.trim().length < 2 || name.trim().length > 80) {
        res.status(400).json({ error: 'Please provide a valid full name (2–80 characters).' });
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (!password || password.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters long.' });
        return;
      }
      const existing = await findUserByEmail(email.trim());
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const user = await createUser({
        id: `usr-${crypto.randomUUID().slice(0, 12)}`,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        passwordHash: hashPassword(password),
        role: 'citizen', // Never trust role from client registration
        cityPreference: cityPreference || 'mumbai',
      });

      const token = issueSessionToken(user);
      await appendAuditLog({
        id: `aud-${crypto.randomUUID().slice(0, 10)}`,
        actorId: user.id,
        actorName: user.name,
        actorRole: user.role,
        action: 'USER_REGISTERED',
        entityType: 'user',
        entityId: user.id,
        details: `New citizen account registered for ${user.cityPreference}.`,
        createdAt: new Date().toISOString(),
      });

      res.status(201).json({ user, token });
    } catch {
      res.status(500).json({ error: 'Unable to complete registration.' });
    }
  });

  app.post('/api/auth/login', authLimiter, async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body as { email?: string; password?: string };
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const row = await findUserByEmail(email.trim());
      if (!row || !verifyPassword(password, row.password_hash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }
      const user = toUserProfile(row);
      const token = issueSessionToken(user);
      res.json({ user, token });
    } catch {
      res.status(500).json({ error: 'Authentication failed.' });
    }
  });

  // Demo Mode restricted strictly to non-admin evaluation sandboxes
  app.post('/api/auth/demo-login', authLimiter, async (req: Request, res: Response) => {
    try {
      if (process.env.DEMO_MODE === 'false') {
        res.status(403).json({ error: 'Demo mode is disabled in this environment.' });
        return;
      }
      const { persona } = req.body as { persona?: string };
      if (persona === 'admin') {
        res.status(403).json({
          error:
            'Administrator role cannot be accessed via Demo Mode. Use credentialed Sign In or First-Run Admin Claim.',
        });
        return;
      }
      const emailMap: Record<string, string> = {
        citizen: 'citizen@nagarpulse.demo',
        analyst: 'analyst@nagarpulse.demo',
      };
      const targetEmail = emailMap[persona || 'citizen'];
      if (!targetEmail) {
        res.status(400).json({ error: 'Invalid demo persona.' });
        return;
      }
      const row = await findUserByEmail(targetEmail);
      if (!row) {
        res.status(404).json({ error: 'Demo persona unavailable.' });
        return;
      }
      const user = toUserProfile(row);
      const token = issueSessionToken(user);
      res.json({ user, token });
    } catch {
      res.status(500).json({ error: 'Unable to start demo session.' });
    }
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      revokeSessionToken(token);
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/admin-status', async (_req: Request, res: Response) => {
    const adminConfigured = await hasNonDemoAdmin();
    const envPasscodeActive = Boolean((process.env.ADMIN_PASSCODE || '').trim());
    res.json({ adminConfigured, envPasscodeActive });
  });

  app.post('/api/auth/claim-admin', authLimiter, async (req: Request, res: Response) => {
    try {
      const { name, email, password, passcode } = req.body as {
        name?: string;
        email?: string;
        password?: string;
        passcode?: string;
      };

      const adminAlreadyExists = await hasNonDemoAdmin();
      if (adminAlreadyExists) {
        res.status(403).json({
          error: 'Administrator account is already claimed. Please sign in with admin credentials.',
        });
        return;
      }

      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      if (IS_PROD && envPasscode.length === 0) {
        res.status(503).json({
          error: 'Administrator bootstrap is locked. Configure ADMIN_PASSCODE in the deployment secrets before claiming the first admin account.',
        });
        return;
      }
      if (envPasscode.length > 0) {
        const provided = (passcode || '').trim();
        const expectedDigest = crypto.createHash('sha256').update(envPasscode).digest();
        const providedDigest = crypto.createHash('sha256').update(provided).digest();
        if (!provided || !crypto.timingSafeEqual(expectedDigest, providedDigest)) {
          res.status(403).json({ error: 'Invalid administrator setup passcode.' });
          return;
        }
      }

      if (!name || name.trim().length < 2 || name.trim().length > 80) {
        res.status(400).json({ error: 'Please provide a valid administrator name (2–80 characters).' });
        return;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        res.status(400).json({ error: 'Please provide a valid administrator email address.' });
        return;
      }
      if (!password || password.length < 10) {
        res.status(400).json({ error: 'Administrator password must be at least 10 characters long.' });
        return;
      }

      const existingEmail = await findUserByEmail(email.trim());
      if (existingEmail) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const adminUser = await createUser({
        id: `usr-adm-${crypto.randomUUID().slice(0, 10)}`,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        passwordHash: hashPassword(password),
        role: 'admin',
        cityPreference: 'mumbai',
      });

      const token = issueSessionToken(adminUser);
      await appendAuditLog({
        id: `aud-${crypto.randomUUID().slice(0, 10)}`,
        actorId: adminUser.id,
        actorName: adminUser.name,
        actorRole: adminUser.role,
        action: 'ADMIN_CLAIMED',
        entityType: 'user',
        entityId: adminUser.id,
        details: `Verified administrator account provisioned (${adminUser.email}).`,
        createdAt: new Date().toISOString(),
      });

      res.status(201).json({ user: adminUser, token });
    } catch {
      res.status(500).json({ error: 'Unable to complete administrator bootstrap.' });
    }
  });

  app.patch('/api/profile/preferences', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const { cityPreference, unitPreference } = req.body as {
      cityPreference?: string;
      unitPreference?: UnitSystem;
    };
    const safeUnit: UnitSystem = unitPreference === 'imperial' ? 'imperial' : 'metric';
    const updated = await updateUserPreferences(
      req.user!.id,
      cityPreference || req.user!.cityPreference,
      safeUnit
    );
    res.json({ user: updated });
  });

  // --- CITIES & GEOCODING & LIVE WEATHER ---
  app.get('/api/cities', async (_req: Request, res: Response) => {
    const cities = await listCities();
    res.json({ cities });
  });

  app.get('/api/weather', async (req: Request, res: Response) => {
    const cityId = String(req.query.cityId || 'mumbai');
    const lat = Number(req.query.lat ?? 19.045);
    const lng = Number(req.query.lng ?? 72.862);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      res.status(400).json({ error: 'Invalid coordinates.' });
      return;
    }

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=temperature_2m,precipitation,wind_speed_10m,weather_code&hourly=precipitation_probability&forecast_days=1&timezone=auto`;
      const upstream = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (!upstream.ok) throw new Error('Open-Meteo HTTP error');
      const data = (await upstream.json()) as {
        current?: {
          temperature_2m?: number;
          precipitation?: number;
          wind_speed_10m?: number;
          weather_code?: number;
        };
        hourly?: { precipitation_probability?: number[] };
      };
      const code = Number(data.current?.weather_code ?? 0);
      const conditionLabel =
        code >= 80
          ? 'Rain Showers'
          : code >= 61
          ? 'Rainfall Active'
          : code >= 51
          ? 'Light Drizzle'
          : code >= 3
          ? 'Overcast Cloud Cover'
          : 'Clear / Partly Cloudy';

      const snapshot: WeatherSnapshot = {
        cityId,
        temperatureC: Number(data.current?.temperature_2m ?? 29.4),
        precipitationMm: Number(data.current?.precipitation ?? 0),
        rainProbabilityPct: Number(data.hourly?.precipitation_probability?.[0] ?? 15),
        windKph: Number(data.current?.wind_speed_10m ?? 14),
        conditionLabel,
        source: 'Open-Meteo Real-Time API',
        retrievedAt: new Date().toISOString(),
      };
      res.json({ weather: snapshot });
    } catch {
      const fallback: WeatherSnapshot = {
        cityId,
        temperatureC: 29.2,
        precipitationMm: 0.0,
        rainProbabilityPct: 25,
        windKph: 14.5,
        conditionLabel: 'Reference Baseline (Live weather unreachable)',
        source: 'Cached Monsoon Reference (Offline/Fallback)',
        retrievedAt: new Date().toISOString(),
      };
      res.json({ weather: fallback });
    }
  });

  app.get('/api/geocode', async (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim();
    const cityName = String(req.query.city || 'Mumbai').trim();
    if (q.length < 2 || q.length > 120) {
      res.status(400).json({ error: 'Search query must be between 2 and 120 characters.' });
      return;
    }

    try {
      const searchUrl = new URL('https://nominatim.openstreetmap.org/search');
      searchUrl.searchParams.set('q', `${q}, ${cityName}`);
      searchUrl.searchParams.set('format', 'json');
      searchUrl.searchParams.set('limit', '5');
      const upstream = await fetch(searchUrl.toString(), {
        headers: {
          'User-Agent': 'NagarPulseX/1.0 (TuteDude-Buildathon-2026)',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(4500),
      });
      if (!upstream.ok) throw new Error('Nominatim error');
      const json = (await upstream.json()) as Array<{
        display_name: string;
        lat: string;
        lon: string;
      }>;
      res.json({
        source: 'OpenStreetMap Nominatim',
        results: json.map((item) => ({
          label: item.display_name,
          lat: Number(item.lat),
          lng: Number(item.lon),
        })),
      });
    } catch {
      // Honest offline/rate-limit fallback using known Mumbai pilot landmarks
      const localLandmarks = [
        { label: 'Dadar TT Circle, Dadar East, Mumbai', lat: 19.0178, lng: 72.8478 },
        { label: 'Hindmata Junction, Parel, Mumbai', lat: 19.0067, lng: 72.8423 },
        { label: 'Andheri Subway, S.V. Road, Mumbai', lat: 19.1197, lng: 72.8464 },
        { label: 'Milan Subway, Santacruz West, Mumbai', lat: 19.0869, lng: 72.8404 },
        { label: 'Sion Circle, Eastern Express Highway, Mumbai', lat: 19.0434, lng: 72.8634 },
        { label: 'Bandra Kurla Complex (BKC), Mumbai', lat: 19.0644, lng: 72.8682 },
      ].filter((l) => l.label.toLowerCase().includes(q.toLowerCase()));

      res.json({
        source: 'Local Landmark Index (OSM Fallback)',
        results: localLandmarks,
      });
    }
  });

  // --- ISSUES & REPORTING ---
  app.get('/api/issues', async (req: Request, res: Response) => {
    const cityId = req.query.cityId ? String(req.query.cityId) : undefined;
    const issues = await listIssues(cityId);
    res.json({ issues });
  });

  app.get('/api/issues/:id', async (req: Request, res: Response) => {
    const issue = await getIssueById(String(req.params.id));
    if (!issue) {
      res.status(404).json({ error: 'Issue not found.' });
      return;
    }
    res.json({ issue });
  });

  app.post('/api/issues', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body as {
        title?: string;
        category?: IssueCategory;
        severity?: number;
        cityId?: string;
        wardOrDistrict?: string;
        addressLabel?: string;
        lat?: number;
        lng?: number;
        description?: string;
        imageBase64?: string;
        demoPhotoPath?: string;
        privacyMaskCoordinates?: boolean;
        aiClassification?: IssueCategory | null;
        aiConfidence?: number | null;
        aiMethod?: string | null;
        aiLimitations?: string | null;
      };

      if (!body.title || body.title.trim().length < 4 || body.title.trim().length > 160) {
        res.status(400).json({ error: 'Issue title must be 4–160 characters.' });
        return;
      }
      if (!body.category || !VALID_CATEGORIES.has(body.category)) {
        res.status(400).json({ error: 'Please select a valid infrastructure category.' });
        return;
      }
      const severity = Math.min(5, Math.max(1, Math.round(Number(body.severity ?? 3))));
      const rawLat = Number(body.lat);
      const rawLng = Number(body.lng);
      if (!Number.isFinite(rawLat) || !Number.isFinite(rawLng) || Math.abs(rawLat) > 90 || Math.abs(rawLng) > 180) {
        res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
        return;
      }

      // Privacy-conscious location rounding (~110m precision when citizen opts into privacy masking)
      const lat = body.privacyMaskCoordinates ? Number(rawLat.toFixed(3)) : Number(rawLat.toFixed(5));
      const lng = body.privacyMaskCoordinates ? Number(rawLng.toFixed(3)) : Number(rawLng.toFixed(5));

      let photoUrl: string | null = null;
      if (body.imageBase64) {
        photoUrl = saveBase64Image(body.imageBase64);
        if (!photoUrl) {
          res.status(400).json({
            error: 'Uploaded image failed validation (only JPEG, PNG, or WebP up to 5MB allowed).',
          });
          return;
        }
      } else if (
        body.demoPhotoPath &&
        /^\/src\/assets\/images\/[a-z0-9_]+\.jpg$/i.test(body.demoPhotoPath)
      ) {
        photoUrl = body.demoPhotoPath;
      }

      const now = new Date().toISOString();
      const newIssue: InfrastructureIssue = {
        id: `iss-usr-${crypto.randomUUID().slice(0, 8)}`,
        title: body.title.trim(),
        category: body.category,
        severity,
        status: 'reported',
        cityId: body.cityId || 'mumbai',
        wardOrDistrict: (body.wardOrDistrict || 'Field Report Ward').trim().slice(0, 80),
        addressLabel: (body.addressLabel || `${lat}, ${lng}`).trim().slice(0, 180),
        lat,
        lng,
        description: (body.description || 'Submitted via Nagar Pulse X field reporting.').trim().slice(0, 1000),
        photoUrl,
        aiClassification: body.aiClassification ?? null,
        aiConfidence: body.aiConfidence ?? null,
        aiMethod: body.aiMethod ?? null,
        aiLimitations: body.aiLimitations ?? null,
        dataProvenance: 'user-submitted',
        populationAffectedEst: severity >= 4 ? 32000 : 14000,
        infrastructureImportance: Math.min(5, Math.max(2, severity)),
        reporterId: req.user!.id,
        reporterName: req.user!.name,
        createdAt: now,
        updatedAt: now,
      };

      const saved = await createIssue(newIssue);
      await appendAuditLog({
        id: `aud-${crypto.randomUUID().slice(0, 10)}`,
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: 'ISSUE_REPORTED',
        entityType: 'issue',
        entityId: saved.id,
        details: `Reported ${saved.category} in ${saved.wardOrDistrict} (Severity ${saved.severity}/5).`,
        createdAt: now,
      });

      res.status(201).json({ issue: saved });
    } catch {
      res.status(500).json({ error: 'Failed to store infrastructure report.' });
    }
  });

  // --- AI EVIDENCE ANALYSIS ---
  app.post('/api/ai/analyze-evidence', aiLimiter, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { imageBase64, mimeType, demoAssetPath, selectedCategory } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        demoAssetPath?: string;
        selectedCategory?: IssueCategory;
      };

      const safeCategory: IssueCategory =
        selectedCategory && VALID_CATEGORIES.has(selectedCategory)
          ? selectedCategory
          : 'drainage_blockage';

      let cleanBase64 = imageBase64;
      let cleanMime = mimeType;
      if (cleanBase64) {
        const raw = cleanBase64.includes(',') ? cleanBase64.split(',')[1] : cleanBase64;
        const buf = Buffer.from(raw, 'base64');
        if (buf.length > 5 * 1024 * 1024) {
          res.status(400).json({ error: 'Image exceeds 5MB upload limit.' });
          return;
        }
        const magic = detectImageMagic(buf);
        if (!magic) {
          res.status(400).json({ error: 'Unsupported image format. Please upload JPEG, PNG, or WebP.' });
          return;
        }
        cleanBase64 = raw;
        cleanMime = magic.mime;
      }

      const result = await analyzeEvidenceImage({
        imageBase64: cleanBase64,
        mimeType: cleanMime,
        demoAssetPath,
        selectedCategory: safeCategory,
      });

      if (req.user) {
        const confText =
          result.confidence !== null
            ? `${Math.round(result.confidence * 100)}% confidence`
            : 'confidence N/A';
        await appendAuditLog({
          id: `aud-${crypto.randomUUID().slice(0, 10)}`,
          actorId: req.user.id,
          actorName: req.user.name,
          actorRole: req.user.role,
          action: 'EVIDENCE_ANALYZED',
          entityType: 'evidence',
          entityId: safeCategory,
          details: `Ran ${result.method} inspection -> ${result.detectedCategory ?? 'manual-review-required'} (${confText}).`,
          createdAt: new Date().toISOString(),
        });
      }

      res.json({ analysis: result });
    } catch {
      res.status(500).json({ error: 'Evidence analysis failed.' });
    }
  });

  // --- CITY DOMINO ENGINE ---
  app.get('/api/domino/:issueId', async (req: Request, res: Response) => {
    const issue = await getIssueById(String(req.params.issueId));
    if (!issue) {
      res.status(404).json({ error: 'Issue not found for domino graph.' });
      return;
    }
    const graph = buildDominoGraphForIssue(issue);
    res.json({ graph, issue });
  });

  // --- INTERVENTION OPTIMIZER ---
  app.post('/api/optimizer/run', async (req: Request, res: Response) => {
    const { cityId, budgetInr } = req.body as { cityId?: string; budgetInr?: number };
    const safeBudget = Math.min(50000000, Math.max(50000, Number(budgetInr ?? 1200000)));
    const issues = await listIssues(cityId || 'mumbai');
    const result = optimizeInterventionPortfolio(issues, safeBudget);
    res.json({ result });
  });

  app.get('/api/interventions', async (_req: Request, res: Response) => {
    const interventions = await listInterventions();
    res.json({ interventions });
  });

  app.post('/api/interventions', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body as {
        issueId?: string;
        issueTitle?: string;
        actionTitle?: string;
        strategyType?: string;
        estimatedCostInr?: number;
        riskReductionPct?: number;
        priorityScore?: number;
        budgetLimitInr?: number;
        reasoning?: string;
      };
      if (!body.issueId || !body.actionTitle) {
        res.status(400).json({ error: 'issueId and actionTitle are required.' });
        return;
      }
      const linkedIssue = await getIssueById(body.issueId);
      if (!linkedIssue) {
        res.status(404).json({ error: 'The linked infrastructure issue does not exist.' });
        return;
      }
      const numericInputs = [
        body.estimatedCostInr ?? 150000,
        body.riskReductionPct ?? 60,
        body.priorityScore ?? 75,
        body.budgetLimitInr ?? 1200000,
      ];
      if (numericInputs.some((value) => !Number.isFinite(Number(value)))) {
        res.status(400).json({ error: 'Intervention cost, risk reduction, priority, and budget must be valid numbers.' });
        return;
      }

      const now = new Date().toISOString();
      const record: SavedIntervention = {
        id: `int-${crypto.randomUUID().slice(0, 8)}`,
        issueId: body.issueId,
        issueTitle: (body.issueTitle || 'Urban Infrastructure Corridor').slice(0, 160),
        actionTitle: body.actionTitle.slice(0, 160),
        strategyType: body.strategyType || 'emergency_clearance',
        estimatedCostInr: Math.max(0, Number(body.estimatedCostInr ?? 150000)),
        riskReductionPct: Math.min(100, Math.max(0, Number(body.riskReductionPct ?? 60))),
        priorityScore: Math.min(100, Math.max(0, Number(body.priorityScore ?? 75))),
        budgetLimitInr: Math.max(0, Number(body.budgetLimitInr ?? 1200000)),
        status: req.user!.role === 'citizen' ? 'proposed' : 'approved',
        reasoning: (body.reasoning || 'Recorded via Preventive Intervention Optimizer.').slice(0, 500),
        approvedBy: req.user!.name,
        createdAt: now,
      };

      const saved = await createIntervention(record);
      if (record.status === 'approved') {
        await updateIssueStatus(record.issueId, 'intervention_planned');
      }

      await appendAuditLog({
        id: `aud-${crypto.randomUUID().slice(0, 10)}`,
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: record.status === 'approved' ? 'INTERVENTION_APPROVED' : 'INTERVENTION_PROPOSED',
        entityType: 'intervention',
        entityId: saved.id,
        details: `${saved.actionTitle} for ${saved.issueTitle} (Est. ₹${(saved.estimatedCostInr / 100000).toFixed(2)}L, Priority ${saved.priorityScore}).`,
        createdAt: now,
      });

      res.status(201).json({ intervention: saved });
    } catch {
      res.status(500).json({ error: 'Failed to save intervention record.' });
    }
  });

  // --- PREVENTION SIMULATOR ---
  app.post('/api/simulator/run', (req: Request, res: Response) => {
    const body = req.body as Partial<SimulationParams>;
    const params: SimulationParams = {
      severity: Math.min(5, Math.max(1, Math.round(Number(body.severity ?? 4)))),
      connectedProblems: Math.min(6, Math.max(2, Math.round(Number(body.connectedProblems ?? 5)))),
      rainfallMmHr: Math.min(150, Math.max(0, Number(body.rainfallMmHr ?? 45))),
      costMultiplier: Math.min(2, Math.max(0.5, Number(body.costMultiplier ?? 1))),
      budgetInr: Math.min(10000000, Math.max(50000, Number(body.budgetInr ?? 800000))),
      strategy:
        body.strategy === 'none' ||
        body.strategy === 'emergency_clearance' ||
        body.strategy === 'structural_retrofit' ||
        body.strategy === 'hybrid_preventive'
          ? body.strategy
          : 'hybrid_preventive',
    };
    const outcome = runSimulation(params);
    res.json({ params, outcome });
  });

  // --- AUDIT TRAIL & ADMIN ---
  app.get('/api/audit-logs', requireRole('admin', 'analyst'), async (_req: AuthenticatedRequest, res: Response) => {
    const logs = await listAuditLogs(100);
    res.json({ logs });
  });

  app.get('/api/admin/users', requireRole('admin'), async (_req: AuthenticatedRequest, res: Response) => {
    const users = await listUsers();
    res.json({ users });
  });

  app.patch(
    '/api/admin/issues/:id/status',
    requireRole('admin', 'analyst'),
    async (req: AuthenticatedRequest, res: Response) => {
      const { status } = req.body as { status?: IssueStatus };
      if (!status || !VALID_STATUSES.has(status)) {
        res.status(400).json({ error: 'Invalid issue status.' });
        return;
      }
      const updated = await updateIssueStatus(String(req.params.id), status);
      if (!updated) {
        res.status(404).json({ error: 'Issue not found.' });
        return;
      }
      await appendAuditLog({
        id: `aud-${crypto.randomUUID().slice(0, 10)}`,
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: 'ISSUE_STATUS_UPDATED',
        entityType: 'issue',
        entityId: updated.id,
        details: `Updated status of "${updated.title}" to ${status}.`,
        createdAt: new Date().toISOString(),
      });
      res.json({ issue: updated });
    }
  );

  app.patch(
    '/api/admin/users/:id/role',
    requireRole('admin'),
    async (req: AuthenticatedRequest, res: Response) => {
      const { role } = req.body as { role?: UserRole };
      if (role !== 'citizen' && role !== 'analyst' && role !== 'admin') {
        res.status(400).json({ error: 'Invalid user role.' });
        return;
      }
      const updated = await updateUserRole(String(req.params.id), role);
      if (!updated) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      await appendAuditLog({
        id: `aud-${crypto.randomUUID().slice(0, 10)}`,
        actorId: req.user!.id,
        actorName: req.user!.name,
        actorRole: req.user!.role,
        action: 'USER_ROLE_UPDATED',
        entityType: 'user',
        entityId: updated.id,
        details: `Changed role for ${updated.email} to ${role}.`,
        createdAt: new Date().toISOString(),
      });
      res.json({ user: updated });
    }
  );

  // --- PROJECT ZIP ARCHIVE DOWNLOAD ---
  app.get('/nagar-pulse-x.zip', (_req: Request, res: Response) => {
    const zipPath = path.resolve(process.cwd(), 'nagar-pulse-x.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Project archive not found.' });
      return;
    }
    res.download(zipPath, 'nagar-pulse-x.zip');
  });

  const httpServer = http.createServer(app);

  // --- VITE DEV MIDDLEWARE OR PRODUCTION STATIC SERVING ---
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Nagar Pulse X server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Nagar Pulse X server:', err);
  process.exit(1);
});
