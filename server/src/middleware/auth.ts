import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { getDb } from '../db/index.js';
import { AppError } from './errorHandler.js';

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  displayName: string;
  avatarUrl: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const AUTH_COOKIE_NAME = 'roam_session';

export function signAuthToken(userId: number): string {
  return jwt.sign({ sub: userId }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

async function resolveUserFromToken(token: string): Promise<AuthUser | null> {
  try {
    const payload = jwt.verify(token, config.jwtSecret) as { sub?: number | string };
    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) return null;

    const db = getDb();
    const res = await db.query<{
      id: number;
      username: string;
      email: string;
      display_name: string;
      avatar_url: string;
    }>(
      'SELECT id, username, email, display_name, avatar_url FROM users WHERE id = $1 LIMIT 1',
      [userId]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      username: row.username,
      email: row.email,
      displayName: row.display_name,
      avatarUrl: row.avatar_url || '',
    };
  } catch {
    return null;
  }
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractToken(req);
  if (token) {
    const user = await resolveUserFromToken(token);
    if (user) req.user = user;
  }
  next();
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractToken(req);
  if (!token) {
    next(new AppError(401, 'Authentication required. Please sign in to continue.', 'UNAUTHORIZED'));
    return;
  }
  const user = await resolveUserFromToken(token);
  if (!user) {
    next(new AppError(401, 'Your session has expired or is invalid. Please sign in again.', 'UNAUTHORIZED'));
    return;
  }
  req.user = user;
  next();
}
