import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import type { UserProfile, UserRole } from '../src/types.ts';
import { findUserById, toUserProfile } from './db.ts';

// Resolve the key lazily so dotenv configuration in server.ts has already run.
// Production startup validates SESSION_SECRET and never relies on this ephemeral fallback.
let cachedSigningKey: string | null = null;
function getSigningKey(): string {
  if (!cachedSigningKey) {
    cachedSigningKey = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
  }
  return cachedSigningKey;
}
const revokedTokenHashes = new Set<string>();

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    return token || null;
  }
  return null;
}

export function revokeSessionToken(token: string): void {
  if (!token) return;
  revokedTokenHashes.add(hashToken(token));
}

interface TokenPayload {
  sub: string;
  role: UserRole;
  exp: number;
}

export function issueSessionToken(user: UserProfile): string {
  const payload: TokenPayload = {
    sub: user.id,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSigningKey())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  if (!token || revokedTokenHashes.has(hashToken(token))) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSigningKey())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface AuthenticatedRequest extends Request {
  user?: UserProfile;
}

export async function attachUserIfPresent(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifySessionToken(token);
    if (payload) {
      const dbUser = await findUserById(payload.sub);
      if (dbUser) {
        req.user = toUserProfile(dbUser);
      }
    }
  }
  next();
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required. Please sign in or launch Demo Mode.' });
    return;
  }
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: `Access restricted. Required role: ${allowedRoles.join(' or ')}.`,
      });
      return;
    }
    next();
  };
}
