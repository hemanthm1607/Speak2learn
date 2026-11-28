import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { NextFunction, Request, Response } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface VerifiedRequestUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: VerifiedRequestUser;
}

function loadFirebaseProjectId(): string | null {
  if (process.env.FIREBASE_PROJECT_ID?.trim()) {
    return process.env.FIREBASE_PROJECT_ID.trim();
  }
  try {
    const cfgPath = path.resolve(__dirname, '..', 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { projectId?: string };
      if (parsed.projectId && parsed.projectId !== 'remixed-project-id') {
        return parsed.projectId;
      }
    }
  } catch {
    // Ignore malformed file
  }
  return null;
}

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
);

const PROJECT_ID = loadFirebaseProjectId();

/**
 * Verifies a Firebase Auth ID Token sent in `Authorization: Bearer <token>`
 * against Google's official SecureToken public JWKS keys (zero IAM required).
 * Enforces valid signature, unexpired token, matching Firebase project audience/issuer,
 * non-empty subject (uid), and verified email.
 */
export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!PROJECT_ID) {
    res.status(503).json({
      error: 'Authentication is not configured on the server.',
      code: 'AUTH_NOT_CONFIGURED',
    });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Please sign in with Google to use Speak2Learn AI features.',
      code: 'UNAUTHORIZED',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 8192) {
    res.status(401).json({
      error: 'Invalid authentication token. Please sign in again.',
      code: 'UNAUTHORIZED',
    });
    return;
  }

  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${PROJECT_ID}`,
      audience: PROJECT_ID,
      algorithms: ['RS256'],
    });

    const uid = typeof payload.sub === 'string' && payload.sub.trim() ? payload.sub.trim() : '';
    const email = typeof payload.email === 'string' ? payload.email : '';
    const emailVerified = payload.email_verified === true;
    const authTime = typeof payload.auth_time === 'number' ? payload.auth_time : 0;
    const nowSec = Math.floor(Date.now() / 1000);

    if (!uid || uid.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(uid)) {
      res.status(401).json({
        error: 'Authentication token is missing a valid user identity.',
        code: 'UNAUTHORIZED',
      });
      return;
    }

    if (!authTime || authTime > nowSec + 300) {
      res.status(401).json({
        error: 'Authentication token timestamp is invalid. Please sign in again.',
        code: 'UNAUTHORIZED',
      });
      return;
    }

    if (!emailVerified) {
      res.status(403).json({
        error: 'Please sign in with a verified Google email account to use Speak2Learn AI features.',
        code: 'EMAIL_NOT_VERIFIED',
      });
      return;
    }

    req.user = { uid, email, emailVerified };
    next();
  } catch {
    res.status(401).json({
      error: 'Your session expired or is invalid. Please sign in with Google again.',
      code: 'UNAUTHORIZED',
    });
  }
}
