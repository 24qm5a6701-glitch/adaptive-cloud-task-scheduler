import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { db } from '../database/db';
import { User, Application, UserRole } from '../database/types';

const JWT_SECRET = process.env.JWT_SECRET || 'adaptive-ai-cloud-scheduler-academic-secret-key-2026';
const TOKEN_EXPIRY = '24h';

export interface AuthenticatedRequest extends Request {
  user?: User;
  application?: Application;
  authType?: 'JWT' | 'API_KEY';
}

export function hashPassword(plainText: string): string {
  return bcrypt.hashSync(plainText, 10);
}

export function verifyPassword(plainText: string, hash: string): boolean {
  // If bcrypt matches or simplified fallback for preseeded demo
  try {
    return bcrypt.compareSync(plainText, hash);
  } catch {
    return false;
  }
}

export function generateToken(user: User): string {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY }
  );
}

export function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

export function generateApiKey(): { rawKey: string; keyHash: string; preview: string } {
  const rawKey = 'sk_live_' + crypto.randomBytes(24).toString('hex');
  const keyHash = hashApiKey(rawKey);
  const preview = rawKey.slice(0, 10) + '...' + rawKey.slice(-4);
  return { rawKey, keyHash, preview };
}

// Middleware: Authenticate via Bearer JWT or X-API-Key
export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  // Check for X-API-Key header (external applications)
  const apiKey = req.headers['x-api-key'] as string;
  if (apiKey) {
    const hash = hashApiKey(apiKey);
    const app = db.getApplicationByApiKeyHash(hash);
    if (!app || app.status !== 'ACTIVE') {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid or inactive API Key provided.',
      });
      return;
    }
    req.application = app;
    req.authType = 'API_KEY';
    // Link an application user if available
    const appUser = db.getUserById(app.ownerId);
    if (appUser) req.user = appUser;
    next();
    return;
  }

  // Check Bearer token
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Missing or invalid Authorization header. Provide a valid Bearer token or X-API-Key.',
    });
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { id: string; username: string; role: UserRole };
    const user = db.getUserById(payload.id);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized', message: 'User not found in system.' });
      return;
    }
    req.user = user;
    req.authType = 'JWT';
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized', message: 'Token is expired or invalid.' });
  }
}

// Middleware: Optional Authentication (allows both guest demo usage and authenticated usage)
export function optionalAuthenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const apiKey = req.headers['x-api-key'] as string;
  if (apiKey) {
    const hash = hashApiKey(apiKey);
    const app = db.getApplicationByApiKeyHash(hash);
    if (app && app.status === 'ACTIVE') {
      req.application = app;
      req.authType = 'API_KEY';
      const appUser = db.getUserById(app.ownerId);
      if (appUser) req.user = appUser;
    }
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const payload = jwt.verify(token, JWT_SECRET) as { id: string; username: string; role: UserRole };
      const user = db.getUserById(payload.id);
      if (user) {
        req.user = user;
        req.authType = 'JWT';
      }
    } catch {
      // Ignored for optional auth
    }
  }

  next();
}

// Middleware: Role-based Authorization
export function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized', message: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: 'Forbidden',
        message: `Access denied. Requires one of roles: ${allowedRoles.join(', ')}. Current role: ${req.user.role}`,
      });
      return;
    }
    next();
  };
}
