import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import initSqlJs, { type Database } from 'sql.js';
import type {
  AuditLogEntry,
  CityConfig,
  InfrastructureIssue,
  SavedIntervention,
  UnitSystem,
  UserProfile,
  UserRole,
} from '../src/types.ts';
import {
  SEED_AUDIT_LOGS,
  SEED_CITIES,
  SEED_INTERVENTIONS,
  SEED_ISSUES,
} from './seedData.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'nagarpulse.sqlite');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

let dbInstance: Database | null = null;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function persistDb(): void {
  if (!dbInstance) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const binary = dbInstance.export();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, Buffer.from(binary));
  fs.renameSync(tmpFile, DB_FILE);
}

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const SQL = await initSqlJs();
  if (fs.existsSync(DB_FILE)) {
    const fileBuf = fs.readFileSync(DB_FILE);
    dbInstance = new SQL.Database(fileBuf);
  } else {
    dbInstance = new SQL.Database();
  }

  initializeSchema(dbInstance);
  seedInitialData(dbInstance);
  dbInstance.run("DELETE FROM users WHERE id = 'usr-admin-demo' AND is_demo_account = 1");
  persistDb();
  return dbInstance;
}

function initializeSchema(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'citizen',
      city_preference TEXT NOT NULL DEFAULT 'mumbai',
      unit_preference TEXT NOT NULL DEFAULT 'metric',
      is_demo_account INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cities (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      country TEXT NOT NULL,
      timezone TEXT NOT NULL,
      currency_code TEXT NOT NULL,
      currency_symbol TEXT NOT NULL,
      exchange_rate_from_inr REAL NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      zoom INTEGER NOT NULL,
      monsoon_baseline_mm REAL NOT NULL,
      data_context_note TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS issues (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      severity INTEGER NOT NULL,
      status TEXT NOT NULL,
      city_id TEXT NOT NULL,
      ward_or_district TEXT NOT NULL,
      address_label TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      description TEXT NOT NULL,
      photo_url TEXT,
      ai_classification TEXT,
      ai_confidence REAL,
      ai_method TEXT,
      ai_limitations TEXT,
      data_provenance TEXT NOT NULL,
      population_affected_est INTEGER NOT NULL,
      infrastructure_importance INTEGER NOT NULL,
      reporter_id TEXT NOT NULL,
      reporter_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS interventions (
      id TEXT PRIMARY KEY,
      issue_id TEXT NOT NULL,
      issue_title TEXT NOT NULL,
      action_title TEXT NOT NULL,
      strategy_type TEXT NOT NULL,
      estimated_cost_inr REAL NOT NULL,
      risk_reduction_pct REAL NOT NULL,
      priority_score REAL NOT NULL,
      budget_limit_inr REAL NOT NULL,
      status TEXT NOT NULL,
      reasoning TEXT NOT NULL,
      approved_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      details TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_issues_city_created
      ON issues(city_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_issues_status_severity
      ON issues(status, severity DESC);
    CREATE INDEX IF NOT EXISTS idx_interventions_issue_created
      ON interventions(issue_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created
      ON audit_logs(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_users_email_lower
      ON users(LOWER(email));
  `);
}

function queryScalar(db: Database, sql: string): number {
  const res = db.exec(sql);
  if (!res.length || !res[0].values.length) return 0;
  return Number(res[0].values[0][0] ?? 0);
}

function seedInitialData(db: Database): void {
  if (queryScalar(db, 'SELECT COUNT(*) FROM cities') === 0) {
    for (const c of SEED_CITIES) {
      db.run(
        `INSERT INTO cities (id, name, country, timezone, currency_code, currency_symbol, exchange_rate_from_inr, lat, lng, zoom, monsoon_baseline_mm, data_context_note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          c.id,
          c.name,
          c.country,
          c.timezone,
          c.currencyCode,
          c.currencySymbol,
          c.exchangeRateFromInr,
          c.lat,
          c.lng,
          c.zoom,
          c.monsoonBaselineMm,
          c.dataContextNote,
        ]
      );
    }
  }

  if (queryScalar(db, 'SELECT COUNT(*) FROM users') === 0) {
    const now = new Date().toISOString();
    // Non-privileged demo sandbox accounts only (Admin access requires credentialed bootstrap/login)
    const demoAccounts: Array<{
      id: string;
      name: string;
      email: string;
      role: UserRole;
    }> = [
      {
        id: 'usr-citizen-demo',
        name: 'Aarav Kulkarni (Demo Citizen)',
        email: 'citizen@nagarpulse.demo',
        role: 'citizen',
      },
      {
        id: 'usr-analyst-demo',
        name: 'Meera Deshmukh (Demo Analyst)',
        email: 'analyst@nagarpulse.demo',
        role: 'analyst',
      },
    ];

    for (const acc of demoAccounts) {
      const randomSecret = crypto.randomBytes(24).toString('hex');
      db.run(
        `INSERT INTO users (id, name, email, password_hash, role, city_preference, unit_preference, is_demo_account, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [acc.id, acc.name, acc.email, hashPassword(randomSecret), acc.role, 'mumbai', 'metric', 1, now]
      );
    }
  }

  if (queryScalar(db, 'SELECT COUNT(*) FROM issues') === 0) {
    for (const i of SEED_ISSUES) {
      db.run(
        `INSERT INTO issues (
          id, title, category, severity, status, city_id, ward_or_district, address_label,
          lat, lng, description, photo_url, ai_classification, ai_confidence, ai_method, ai_limitations,
          data_provenance, population_affected_est, infrastructure_importance, reporter_id, reporter_name,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          i.id,
          i.title,
          i.category,
          i.severity,
          i.status,
          i.cityId,
          i.wardOrDistrict,
          i.addressLabel,
          i.lat,
          i.lng,
          i.description,
          i.photoUrl,
          i.aiClassification,
          i.aiConfidence,
          i.aiMethod,
          i.aiLimitations,
          i.dataProvenance,
          i.populationAffectedEst,
          i.infrastructureImportance,
          i.reporterId,
          i.reporterName,
          i.createdAt,
          i.updatedAt,
        ]
      );
    }
  }

  if (queryScalar(db, 'SELECT COUNT(*) FROM interventions') === 0) {
    for (const iv of SEED_INTERVENTIONS) {
      db.run(
        `INSERT INTO interventions (
          id, issue_id, issue_title, action_title, strategy_type, estimated_cost_inr,
          risk_reduction_pct, priority_score, budget_limit_inr, status, reasoning, approved_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          iv.id,
          iv.issueId,
          iv.issueTitle,
          iv.actionTitle,
          iv.strategyType,
          iv.estimatedCostInr,
          iv.riskReductionPct,
          iv.priorityScore,
          iv.budgetLimitInr,
          iv.status,
          iv.reasoning,
          iv.approvedBy,
          iv.createdAt,
        ]
      );
    }
  }

  if (queryScalar(db, 'SELECT COUNT(*) FROM audit_logs') === 0) {
    for (const a of SEED_AUDIT_LOGS) {
      db.run(
        `INSERT INTO audit_logs (
          id, actor_id, actor_name, actor_role, action, entity_type, entity_id, details, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          a.id,
          a.actorId,
          a.actorName,
          a.actorRole,
          a.action,
          a.entityType,
          a.entityId,
          a.details,
          a.createdAt,
        ]
      );
    }
  }
}

function rowsToObjects<T>(db: Database, sql: string, params: unknown[] = []): T[] {
  const stmt = db.prepare(sql);
  stmt.bind(params as (string | number | Uint8Array | null)[]);
  const rows: T[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return rows;
}

export async function listCities(): Promise<CityConfig[]> {
  const db = await getDb();
  const rows = rowsToObjects<Record<string, unknown>>(db, 'SELECT * FROM cities');
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    country: String(r.country),
    timezone: String(r.timezone),
    currencyCode: r.currency_code as CityConfig['currencyCode'],
    currencySymbol: String(r.currency_symbol),
    exchangeRateFromInr: Number(r.exchange_rate_from_inr),
    lat: Number(r.lat),
    lng: Number(r.lng),
    zoom: Number(r.zoom),
    monsoonBaselineMm: Number(r.monsoon_baseline_mm),
    dataContextNote: String(r.data_context_note),
  }));
}

export async function listIssues(cityId?: string): Promise<InfrastructureIssue[]> {
  const db = await getDb();
  const sql = cityId
    ? 'SELECT * FROM issues WHERE city_id = ? ORDER BY created_at DESC'
    : 'SELECT * FROM issues ORDER BY created_at DESC';
  const rows = rowsToObjects<Record<string, unknown>>(db, sql, cityId ? [cityId] : []);
  return rows.map(mapIssueRow);
}

export async function getIssueById(id: string): Promise<InfrastructureIssue | null> {
  const db = await getDb();
  const rows = rowsToObjects<Record<string, unknown>>(
    db,
    'SELECT * FROM issues WHERE id = ?',
    [id]
  );
  return rows.length ? mapIssueRow(rows[0]) : null;
}

function mapIssueRow(r: Record<string, unknown>): InfrastructureIssue {
  return {
    id: String(r.id),
    title: String(r.title),
    category: r.category as InfrastructureIssue['category'],
    severity: Number(r.severity),
    status: r.status as InfrastructureIssue['status'],
    cityId: String(r.city_id),
    wardOrDistrict: String(r.ward_or_district),
    addressLabel: String(r.address_label),
    lat: Number(r.lat),
    lng: Number(r.lng),
    description: String(r.description),
    photoUrl: r.photo_url ? String(r.photo_url) : null,
    aiClassification: (r.ai_classification as InfrastructureIssue['aiClassification']) || null,
    aiConfidence: r.ai_confidence !== null && r.ai_confidence !== undefined ? Number(r.ai_confidence) : null,
    aiMethod: (r.ai_method as InfrastructureIssue['aiMethod']) || null,
    aiLimitations: r.ai_limitations ? String(r.ai_limitations) : null,
    dataProvenance: r.data_provenance as InfrastructureIssue['dataProvenance'],
    populationAffectedEst: Number(r.population_affected_est),
    infrastructureImportance: Number(r.infrastructure_importance),
    reporterId: String(r.reporter_id),
    reporterName: String(r.reporter_name),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export async function createIssue(issue: InfrastructureIssue): Promise<InfrastructureIssue> {
  const db = await getDb();
  db.run(
    `INSERT INTO issues (
      id, title, category, severity, status, city_id, ward_or_district, address_label,
      lat, lng, description, photo_url, ai_classification, ai_confidence, ai_method, ai_limitations,
      data_provenance, population_affected_est, infrastructure_importance, reporter_id, reporter_name,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      issue.id,
      issue.title,
      issue.category,
      issue.severity,
      issue.status,
      issue.cityId,
      issue.wardOrDistrict,
      issue.addressLabel,
      issue.lat,
      issue.lng,
      issue.description,
      issue.photoUrl,
      issue.aiClassification,
      issue.aiConfidence,
      issue.aiMethod,
      issue.aiLimitations,
      issue.dataProvenance,
      issue.populationAffectedEst,
      issue.infrastructureImportance,
      issue.reporterId,
      issue.reporterName,
      issue.createdAt,
      issue.updatedAt,
    ]
  );
  persistDb();
  return issue;
}

export async function updateIssueStatus(
  id: string,
  status: InfrastructureIssue['status']
): Promise<InfrastructureIssue | null> {
  const db = await getDb();
  const now = new Date().toISOString();
  db.run('UPDATE issues SET status = ?, updated_at = ? WHERE id = ?', [status, now, id]);
  persistDb();
  return getIssueById(id);
}

export async function listInterventions(): Promise<SavedIntervention[]> {
  const db = await getDb();
  const rows = rowsToObjects<Record<string, unknown>>(
    db,
    'SELECT * FROM interventions ORDER BY created_at DESC'
  );
  return rows.map((r) => ({
    id: String(r.id),
    issueId: String(r.issue_id),
    issueTitle: String(r.issue_title),
    actionTitle: String(r.action_title),
    strategyType: String(r.strategy_type),
    estimatedCostInr: Number(r.estimated_cost_inr),
    riskReductionPct: Number(r.risk_reduction_pct),
    priorityScore: Number(r.priority_score),
    budgetLimitInr: Number(r.budget_limit_inr),
    status: r.status as SavedIntervention['status'],
    reasoning: String(r.reasoning),
    approvedBy: String(r.approved_by),
    createdAt: String(r.created_at),
  }));
}

export async function createIntervention(item: SavedIntervention): Promise<SavedIntervention> {
  const db = await getDb();
  db.run(
    `INSERT INTO interventions (
      id, issue_id, issue_title, action_title, strategy_type, estimated_cost_inr,
      risk_reduction_pct, priority_score, budget_limit_inr, status, reasoning, approved_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.issueId,
      item.issueTitle,
      item.actionTitle,
      item.strategyType,
      item.estimatedCostInr,
      item.riskReductionPct,
      item.priorityScore,
      item.budgetLimitInr,
      item.status,
      item.reasoning,
      item.approvedBy,
      item.createdAt,
    ]
  );
  persistDb();
  return item;
}

export async function listAuditLogs(limit = 100): Promise<AuditLogEntry[]> {
  const db = await getDb();
  const rows = rowsToObjects<Record<string, unknown>>(
    db,
    'SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?',
    [limit]
  );
  return rows.map((r) => ({
    id: String(r.id),
    actorId: String(r.actor_id),
    actorName: String(r.actor_name),
    actorRole: r.actor_role as UserRole,
    action: String(r.action),
    entityType: r.entity_type as AuditLogEntry['entityType'],
    entityId: String(r.entity_id),
    details: String(r.details),
    createdAt: String(r.created_at),
  }));
}

export async function appendAuditLog(entry: AuditLogEntry): Promise<void> {
  const db = await getDb();
  db.run(
    `INSERT INTO audit_logs (
      id, actor_id, actor_name, actor_role, action, entity_type, entity_id, details, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      entry.id,
      entry.actorId,
      entry.actorName,
      entry.actorRole,
      entry.action,
      entry.entityType,
      entry.entityId,
      entry.details,
      entry.createdAt,
    ]
  );
  persistDb();
}

export interface DbUserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  city_preference: string;
  unit_preference: UnitSystem;
  is_demo_account: number;
  created_at: string;
}

export async function findUserByEmail(email: string): Promise<DbUserRow | null> {
  const db = await getDb();
  const rows = rowsToObjects<DbUserRow>(
    db,
    'SELECT * FROM users WHERE LOWER(email) = LOWER(?)',
    [email]
  );
  return rows.length ? rows[0] : null;
}

export async function findUserById(id: string): Promise<DbUserRow | null> {
  const db = await getDb();
  const rows = rowsToObjects<DbUserRow>(db, 'SELECT * FROM users WHERE id = ?', [id]);
  return rows.length ? rows[0] : null;
}

export async function listUsers(): Promise<UserProfile[]> {
  const db = await getDb();
  const rows = rowsToObjects<DbUserRow>(
    db,
    'SELECT id, name, email, role, city_preference, unit_preference, is_demo_account, created_at FROM users ORDER BY created_at DESC'
  );
  return rows.map(toUserProfile);
}

export function toUserProfile(row: Omit<DbUserRow, 'password_hash'> | DbUserRow): UserProfile {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    cityPreference: row.city_preference,
    unitPreference: row.unit_preference,
    isDemoAccount: Boolean(row.is_demo_account),
    createdAt: row.created_at,
  };
}

export async function createUser(params: {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  cityPreference?: string;
}): Promise<UserProfile> {
  const db = await getDb();
  const now = new Date().toISOString();
  db.run(
    `INSERT INTO users (id, name, email, password_hash, role, city_preference, unit_preference, is_demo_account, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'metric', 0, ?)`,
    [
      params.id,
      params.name,
      params.email,
      params.passwordHash,
      params.role,
      params.cityPreference || 'mumbai',
      now,
    ]
  );
  persistDb();
  return {
    id: params.id,
    name: params.name,
    email: params.email,
    role: params.role,
    cityPreference: params.cityPreference || 'mumbai',
    unitPreference: 'metric',
    isDemoAccount: false,
    createdAt: now,
  };
}

export async function updateUserPreferences(
  userId: string,
  cityPreference: string,
  unitPreference: UnitSystem
): Promise<UserProfile | null> {
  const db = await getDb();
  db.run('UPDATE users SET city_preference = ?, unit_preference = ? WHERE id = ?', [
    cityPreference,
    unitPreference,
    userId,
  ]);
  persistDb();
  const updated = await findUserById(userId);
  return updated ? toUserProfile(updated) : null;
}

export async function hasNonDemoAdmin(): Promise<boolean> {
  const db = await getDb();
  return (
    queryScalar(db, "SELECT COUNT(*) FROM users WHERE role = 'admin' AND is_demo_account = 0") > 0
  );
}

export async function updateUserRole(userId: string, role: UserRole): Promise<UserProfile | null> {
  const db = await getDb();
  db.run('UPDATE users SET role = ? WHERE id = ?', [role, userId]);
  persistDb();
  const updated = await findUserById(userId);
  return updated ? toUserProfile(updated) : null;
}
