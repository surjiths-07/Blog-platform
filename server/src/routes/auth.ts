import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { AUTH_COOKIE_NAME, requireAuth, signAuthToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { config } from '../config.js';
import { isValidImageUrl, sanitizePlainText } from '../utils/sanitize.js';

const router = Router();

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(40, 'Username cannot exceed 40 characters.')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username may only contain letters, numbers, underscores, and hyphens.'),
  email: z.string().trim().email('Please enter a valid email address.').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(128),
  displayName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters.')
    .max(80, 'Display name cannot exceed 80 characters.'),
  avatarUrl: z.string().trim().optional().default(''),
  bio: z.string().trim().max(400).optional().default(''),
  location: z.string().trim().max(120).optional().default(''),
});

const loginSchema = z.object({
  emailOrUsername: z.string().trim().min(1, 'Please enter your email or username.'),
  password: z.string().min(1, 'Please enter your password.'),
});

function setSessionCookie(res: import('express').Response, token: string) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body);
    const username = sanitizePlainText(parsed.username).toLowerCase();
    const email = sanitizePlainText(parsed.email).toLowerCase();
    const displayName = sanitizePlainText(parsed.displayName);
    const bio = sanitizePlainText(parsed.bio);
    const location = sanitizePlainText(parsed.location);
    const avatarUrl = parsed.avatarUrl.trim();

    if (avatarUrl && !isValidImageUrl(avatarUrl)) {
      throw new AppError(400, 'Avatar URL must be a valid http(s) URL or uploaded image path.', 'INVALID_AVATAR');
    }

    const db = getDb();
    const existing = await db.query<{ id: number; email: string; username: string }>(
      'SELECT id, email, username FROM users WHERE email = $1 OR username = $2 LIMIT 1',
      [email, username]
    );
    if (existing.rows[0]) {
      const match = existing.rows[0];
      if (match.email === email) {
        throw new AppError(409, 'An account with this email address already exists.', 'EMAIL_TAKEN');
      }
      throw new AppError(409, 'This username is already taken.', 'USERNAME_TAKEN');
    }

    const passwordHash = await bcrypt.hash(parsed.password, 10);
    const insertRes = await db.query<{
      id: number;
      username: string;
      email: string;
      display_name: string;
      avatar_url: string;
      bio: string;
      location: string;
      created_at: string;
    }>(
      `INSERT INTO users (username, email, password_hash, display_name, avatar_url, bio, location)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, username, email, display_name, avatar_url, bio, location, created_at`,
      [username, email, passwordHash, displayName, avatarUrl, bio, location]
    );

    const user = insertRes.rows[0];
    const token = signAuthToken(user.id);
    setSessionCookie(res, token);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.display_name,
        avatarUrl: user.avatar_url || '',
        bio: user.bio || '',
        location: user.location || '',
        createdAt: user.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const identifier = sanitizePlainText(parsed.emailOrUsername).toLowerCase();

    const db = getDb();
    const userRes = await db.query<{
      id: number;
      username: string;
      email: string;
      password_hash: string;
      display_name: string;
      avatar_url: string;
      bio: string;
      location: string;
      created_at: string;
    }>(
      `SELECT id, username, email, password_hash, display_name, avatar_url, bio, location, created_at
       FROM users
       WHERE LOWER(email) = $1 OR LOWER(username) = $1
       LIMIT 1`,
      [identifier]
    );

    const user = userRes.rows[0];
    if (!user) {
      throw new AppError(401, 'Invalid email/username or password.', 'INVALID_CREDENTIALS');
    }

    const ok = await bcrypt.compare(parsed.password, user.password_hash);
    if (!ok) {
      throw new AppError(401, 'Invalid email/username or password.', 'INVALID_CREDENTIALS');
    }

    const token = signAuthToken(user.id);
    setSessionCookie(res, token);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.display_name,
        avatarUrl: user.avatar_url || '',
        bio: user.bio || '',
        location: user.location || '',
        createdAt: user.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
  res.json({ message: 'Logged out successfully.' });
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const db = getDb();
    const userRes = await db.query<{
      id: number;
      username: string;
      email: string;
      display_name: string;
      avatar_url: string;
      bio: string;
      location: string;
      created_at: string;
    }>(
      `SELECT id, username, email, display_name, avatar_url, bio, location, created_at
       FROM users WHERE id = $1 LIMIT 1`,
      [req.user!.id]
    );
    const user = userRes.rows[0];
    if (!user) {
      throw new AppError(404, 'User account not found.', 'NOT_FOUND');
    }
    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        displayName: user.display_name,
        avatarUrl: user.avatar_url || '',
        bio: user.bio || '',
        location: user.location || '',
        createdAt: user.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
