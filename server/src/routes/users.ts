import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { isValidImageUrl, sanitizePlainText } from '../utils/sanitize.js';

const router = Router();

const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters.')
    .max(80, 'Display name cannot exceed 80 characters.'),
  avatarUrl: z.string().trim().optional().default(''),
  bio: z.string().trim().max(400, 'Bio cannot exceed 400 characters.').optional().default(''),
  location: z.string().trim().max(120, 'Location cannot exceed 120 characters.').optional().default(''),
});

router.get('/me/posts', requireAuth, async (req, res, next) => {
  try {
    const db = getDb();
    const postsRes = await db.query(
      `SELECT
         p.id, p.title, p.slug, p.excerpt, p.cover_image, p.location, p.coordinates,
         p.reading_time, p.status, p.featured, p.published_at, p.created_at, p.updated_at,
         c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
         (SELECT COUNT(*)::int FROM comments cm WHERE cm.post_id = p.id) AS comment_count
       FROM posts p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.author_id = $1
       ORDER BY COALESCE(p.published_at, p.created_at) DESC`,
      [req.user!.id]
    );

    res.json({
      posts: postsRes.rows.map((r: Record<string, unknown>) => ({
        id: r.id,
        title: r.title,
        slug: r.slug,
        excerpt: r.excerpt,
        coverImage: r.cover_image,
        location: r.location || '',
        coordinates: r.coordinates || '',
        readingTime: r.reading_time,
        status: r.status,
        featured: Boolean(r.featured),
        publishedAt: r.published_at,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        commentCount: Number(r.comment_count || 0),
        category: r.category_id
          ? { id: r.category_id, name: r.category_name, slug: r.category_slug }
          : null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const parsed = updateProfileSchema.parse(req.body);
    const displayName = sanitizePlainText(parsed.displayName);
    const bio = sanitizePlainText(parsed.bio);
    const location = sanitizePlainText(parsed.location);
    const avatarUrl = parsed.avatarUrl.trim();

    if (avatarUrl && !isValidImageUrl(avatarUrl)) {
      throw new AppError(400, 'Avatar URL must be a valid http(s) URL or uploaded image path.', 'INVALID_AVATAR');
    }

    const db = getDb();
    const updateRes = await db.query<{
      id: number;
      username: string;
      email: string;
      display_name: string;
      avatar_url: string;
      bio: string;
      location: string;
      created_at: string;
    }>(
      `UPDATE users
       SET display_name = $1, avatar_url = $2, bio = $3, location = $4, updated_at = NOW()
       WHERE id = $5
       RETURNING id, username, email, display_name, avatar_url, bio, location, created_at`,
      [displayName, avatarUrl, bio, location, req.user!.id]
    );

    const user = updateRes.rows[0];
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

router.get('/:identifier', optionalAuth, async (req, res, next) => {
  try {
    const identifier = String(req.params.identifier || '').trim();
    const isNumeric = /^\d+$/.test(identifier);

    const db = getDb();
    const userRes = await db.query<{
      id: number;
      username: string;
      display_name: string;
      avatar_url: string;
      bio: string;
      location: string;
      created_at: string;
    }>(
      isNumeric
        ? 'SELECT id, username, display_name, avatar_url, bio, location, created_at FROM users WHERE id = $1 LIMIT 1'
        : 'SELECT id, username, display_name, avatar_url, bio, location, created_at FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1',
      [isNumeric ? Number(identifier) : identifier]
    );

    const user = userRes.rows[0];
    if (!user) {
      throw new AppError(404, 'Author profile not found.', 'NOT_FOUND');
    }

    const includeDrafts = req.user?.id === user.id;
    const postsRes = await db.query(
      `SELECT
         p.id, p.title, p.slug, p.excerpt, p.cover_image, p.location, p.coordinates,
         p.reading_time, p.status, p.featured, p.published_at, p.created_at,
         c.id AS category_id, c.name AS category_name, c.slug AS category_slug,
         (SELECT COUNT(*)::int FROM comments cm WHERE cm.post_id = p.id) AS comment_count
       FROM posts p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.author_id = $1 ${includeDrafts ? '' : "AND p.status = 'published'"}
       ORDER BY COALESCE(p.published_at, p.created_at) DESC`,
      [user.id]
    );

    res.json({
      user: {
        id: user.id,
        username: user.username,
        displayName: user.display_name,
        avatarUrl: user.avatar_url || '',
        bio: user.bio || '',
        location: user.location || '',
        createdAt: user.created_at,
      },
      posts: postsRes.rows.map((r: Record<string, unknown>) => ({
        id: r.id,
        title: r.title,
        slug: r.slug,
        excerpt: r.excerpt,
        coverImage: r.cover_image,
        location: r.location || '',
        coordinates: r.coordinates || '',
        readingTime: r.reading_time,
        status: r.status,
        featured: Boolean(r.featured),
        publishedAt: r.published_at,
        createdAt: r.created_at,
        commentCount: Number(r.comment_count || 0),
        category: r.category_id
          ? { id: r.category_id, name: r.category_name, slug: r.category_slug }
          : null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
