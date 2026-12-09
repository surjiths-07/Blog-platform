import { Router } from 'express';
import { z } from 'zod';
import { getDb, withTransaction } from '../db/index.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  computeReadingTime,
  isValidImageUrl,
  sanitizeArticleBody,
  sanitizePlainText,
  slugify,
} from '../utils/sanitize.js';

const router = Router();

const postInputSchema = z.object({
  title: z.string().trim().min(4, 'Title must be at least 4 characters.').max(200),
  excerpt: z.string().trim().min(10, 'Excerpt must be at least 10 characters.').max(500),
  coverImage: z.string().trim().min(1, 'Please provide a cover image URL or upload an image.'),
  body: z.string().trim().min(30, 'Article body must be at least 30 characters.').max(50000),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).optional().default([]),
  location: z.string().trim().max(120).optional().default(''),
  coordinates: z.string().trim().max(80).optional().default(''),
  readingTime: z.coerce.number().int().min(1).max(120).optional(),
  status: z.enum(['draft', 'published']).optional().default('published'),
  featured: z.boolean().optional().default(false),
  publishedAt: z.string().datetime().optional().nullable(),
});

const postUpdateSchema = postInputSchema.partial();

interface RawPostRow {
  id: number;
  author_id: number;
  category_id: number | null;
  title: string;
  slug: string;
  excerpt: string;
  cover_image: string;
  body: string;
  location: string;
  coordinates: string;
  reading_time: number;
  status: 'draft' | 'published';
  featured: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author_username: string;
  author_display_name: string;
  author_avatar_url: string;
  author_bio: string;
  author_location: string;
  category_name: string | null;
  category_slug: string | null;
  comment_count: number;
}

async function fetchTagsForPostIds(postIds: number[]): Promise<Map<number, Array<{ id: number; name: string; slug: string }>>> {
  const map = new Map<number, Array<{ id: number; name: string; slug: string }>>();
  if (postIds.length === 0) return map;

  const db = getDb();
  const placeholders = postIds.map((_, idx) => `$${idx + 1}`).join(', ');
  const res = await db.query<{ post_id: number; id: number; name: string; slug: string }>(
    `SELECT pt.post_id, t.id, t.name, t.slug
     FROM post_tags pt
     JOIN tags t ON t.id = pt.tag_id
     WHERE pt.post_id IN (${placeholders})
     ORDER BY t.name ASC`,
    postIds
  );

  for (const row of res.rows) {
    const list = map.get(row.post_id) || [];
    list.push({ id: row.id, name: row.name, slug: row.slug });
    map.set(row.post_id, list);
  }
  return map;
}

function serializePost(
  r: RawPostRow,
  tags: Array<{ id: number; name: string; slug: string }>,
  includeBody = true
) {
  return {
    id: r.id,
    title: r.title,
    slug: r.slug,
    excerpt: r.excerpt,
    coverImage: r.cover_image,
    ...(includeBody ? { body: r.body } : {}),
    location: r.location || '',
    coordinates: r.coordinates || '',
    readingTime: Number(r.reading_time || 1),
    status: r.status,
    featured: Boolean(r.featured),
    publishedAt: r.published_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    commentCount: Number(r.comment_count || 0),
    author: {
      id: r.author_id,
      username: r.author_username,
      displayName: r.author_display_name,
      avatarUrl: r.author_avatar_url || '',
      bio: r.author_bio || '',
      location: r.author_location || '',
    },
    category: r.category_id
      ? { id: r.category_id, name: r.category_name!, slug: r.category_slug! }
      : null,
    tags,
  };
}

async function generateUniqueSlug(title: string, excludePostId?: number): Promise<string> {
  const db = getDb();
  const base = slugify(title);
  let candidate = base;
  let counter = 2;

  while (true) {
    const res = await db.query<{ id: number }>(
      excludePostId
        ? 'SELECT id FROM posts WHERE slug = $1 AND id <> $2 LIMIT 1'
        : 'SELECT id FROM posts WHERE slug = $1 LIMIT 1',
      excludePostId ? [candidate, excludePostId] : [candidate]
    );
    if (res.rows.length === 0) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 6) || 6));
    const offset = (page - 1) * limit;

    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const tag = typeof req.query.tag === 'string' ? req.query.tag.trim() : '';
    const searchRaw =
      typeof req.query.q === 'string'
        ? req.query.q
        : typeof req.query.search === 'string'
          ? req.query.search
          : '';
    const search = searchRaw.trim();
    const featuredParam = req.query.featured;
    const authorParam = typeof req.query.author === 'string' ? req.query.author.trim() : '';
    const statusParam = typeof req.query.status === 'string' ? req.query.status.trim() : 'published';

    const where: string[] = [];
    const params: unknown[] = [];

    if (statusParam === 'all' && req.user) {
      where.push(`(p.status = 'published' OR p.author_id = $${params.length + 1})`);
      params.push(req.user.id);
    } else if (statusParam === 'draft') {
      if (!req.user) {
        throw new AppError(401, 'Sign in to view draft articles.', 'UNAUTHORIZED');
      }
      where.push(`p.status = 'draft' AND p.author_id = $${params.length + 1}`);
      params.push(req.user.id);
    } else {
      where.push(`p.status = 'published'`);
    }

    if (category && category !== 'all') {
      params.push(category);
      where.push(`c.slug = $${params.length}`);
    }

    if (tag) {
      params.push(tag);
      where.push(
        `EXISTS (SELECT 1 FROM post_tags pt JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id = p.id AND t.slug = $${params.length})`
      );
    }

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      where.push(
        `(p.title ILIKE $${idx} OR p.excerpt ILIKE $${idx} OR p.body ILIKE $${idx} OR p.location ILIKE $${idx})`
      );
    }

    if (featuredParam === 'true') {
      where.push('p.featured = TRUE');
    } else if (featuredParam === 'false') {
      where.push('p.featured = FALSE');
    }

    if (authorParam) {
      if (/^\d+$/.test(authorParam)) {
        params.push(Number(authorParam));
        where.push(`u.id = $${params.length}`);
      } else {
        params.push(authorParam.toLowerCase());
        where.push(`LOWER(u.username) = $${params.length}`);
      }
    }

    const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const db = getDb();

    const countRes = await db.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM posts p
       JOIN users u ON u.id = p.author_id
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereClause}`,
      params
    );
    const total = Number(countRes.rows[0]?.total || 0);

    const listParams = [...params, limit, offset];
    const rowsRes = await db.query<RawPostRow>(
      `SELECT
         p.id, p.author_id, p.category_id, p.title, p.slug, p.excerpt, p.cover_image,
         p.body, p.location, p.coordinates, p.reading_time, p.status, p.featured,
         p.published_at, p.created_at, p.updated_at,
         u.username AS author_username, u.display_name AS author_display_name,
         u.avatar_url AS author_avatar_url, u.bio AS author_bio, u.location AS author_location,
         c.name AS category_name, c.slug AS category_slug,
         (SELECT COUNT(*)::int FROM comments cm WHERE cm.post_id = p.id) AS comment_count
       FROM posts p
       JOIN users u ON u.id = p.author_id
       LEFT JOIN categories c ON c.id = p.category_id
       ${whereClause}
       ORDER BY p.featured DESC, COALESCE(p.published_at, p.created_at) DESC, p.id DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    const tagsMap = await fetchTagsForPostIds(rowsRes.rows.map((r) => r.id));
    const totalPages = Math.max(1, Math.ceil(total / limit));

    res.json({
      posts: rowsRes.rows.map((r) => serializePost(r, tagsMap.get(r.id) || [], false)),
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:slugOrId', optionalAuth, async (req, res, next) => {
  try {
    const slugOrId = String(req.params.slugOrId || '').trim();
    const isNumeric = /^\d+$/.test(slugOrId);

    const db = getDb();
    const postRes = await db.query<RawPostRow>(
      `SELECT
         p.id, p.author_id, p.category_id, p.title, p.slug, p.excerpt, p.cover_image,
         p.body, p.location, p.coordinates, p.reading_time, p.status, p.featured,
         p.published_at, p.created_at, p.updated_at,
         u.username AS author_username, u.display_name AS author_display_name,
         u.avatar_url AS author_avatar_url, u.bio AS author_bio, u.location AS author_location,
         c.name AS category_name, c.slug AS category_slug,
         (SELECT COUNT(*)::int FROM comments cm WHERE cm.post_id = p.id) AS comment_count
       FROM posts p
       JOIN users u ON u.id = p.author_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${isNumeric ? 'p.id = $1' : 'p.slug = $1'}
       LIMIT 1`,
      [isNumeric ? Number(slugOrId) : slugOrId]
    );

    const row = postRes.rows[0];
    if (!row) {
      throw new AppError(404, 'Travel story not found.', 'NOT_FOUND');
    }

    if (row.status === 'draft' && req.user?.id !== row.author_id) {
      throw new AppError(404, 'Travel story not found.', 'NOT_FOUND');
    }

    const relatedRes = await db.query<RawPostRow>(
      `SELECT
         p.id, p.author_id, p.category_id, p.title, p.slug, p.excerpt, p.cover_image,
         p.body, p.location, p.coordinates, p.reading_time, p.status, p.featured,
         p.published_at, p.created_at, p.updated_at,
         u.username AS author_username, u.display_name AS author_display_name,
         u.avatar_url AS author_avatar_url, u.bio AS author_bio, u.location AS author_location,
         c.name AS category_name, c.slug AS category_slug,
         (SELECT COUNT(*)::int FROM comments cm WHERE cm.post_id = p.id) AS comment_count
       FROM posts p
       JOIN users u ON u.id = p.author_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.status = 'published' AND p.id <> $1
       ORDER BY (CASE WHEN p.category_id = $2 THEN 0 ELSE 1 END), COALESCE(p.published_at, p.created_at) DESC
       LIMIT 4`,
      [row.id, row.category_id]
    );

    const allIds = [row.id, ...relatedRes.rows.map((r) => r.id)];
    const tagsMap = await fetchTagsForPostIds(allIds);

    res.json({
      post: serializePost(row, tagsMap.get(row.id) || [], true),
      relatedPosts: relatedRes.rows.map((r) => serializePost(r, tagsMap.get(r.id) || [], false)),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = postInputSchema.parse(req.body);

    const title = sanitizePlainText(parsed.title);
    const excerpt = sanitizePlainText(parsed.excerpt);
    const body = sanitizeArticleBody(parsed.body);
    const location = sanitizePlainText(parsed.location || '');
    const coordinates = sanitizePlainText(parsed.coordinates || '');
    const coverImage = parsed.coverImage.trim();

    if (!isValidImageUrl(coverImage)) {
      throw new AppError(400, 'Cover image must be a valid http(s) URL or uploaded image path.', 'INVALID_IMAGE');
    }

    const slug = await generateUniqueSlug(title);
    const readingTime = parsed.readingTime || computeReadingTime(body);
    const publishedAt =
      parsed.status === 'published'
        ? parsed.publishedAt || new Date().toISOString()
        : null;

    const db = getDb();
    if (parsed.categoryId) {
      const catCheck = await db.query('SELECT id FROM categories WHERE id = $1 LIMIT 1', [parsed.categoryId]);
      if (catCheck.rows.length === 0) {
        throw new AppError(400, 'Selected category does not exist.', 'INVALID_CATEGORY');
      }
    }

    const createdId = await withTransaction(async (tx) => {
      if (parsed.featured && parsed.status === 'published') {
        await tx.query('UPDATE posts SET featured = FALSE WHERE featured = TRUE');
      }

      const insertRes = await tx.query<{ id: number }>(
        `INSERT INTO posts (
           author_id, category_id, title, slug, excerpt, cover_image,
           body, location, coordinates, reading_time, status, featured, published_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING id`,
        [
          req.user!.id,
          parsed.categoryId ?? null,
          title,
          slug,
          excerpt,
          coverImage,
          body,
          location,
          coordinates,
          readingTime,
          parsed.status,
          parsed.featured,
          publishedAt,
        ]
      );
      const postId = insertRes.rows[0].id;

      const uniqueTagNames = Array.from(
        new Set(parsed.tags.map((t) => sanitizePlainText(t)).filter(Boolean))
      );
      for (const tagName of uniqueTagNames) {
        const tagSlug = slugify(tagName);
        if (!tagSlug) continue;
        const tagRes = await tx.query<{ id: number }>(
          `INSERT INTO tags (name, slug)
           VALUES ($1, $2)
           ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
           RETURNING id`,
          [tagName, tagSlug]
        );
        await tx.query(
          'INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [postId, tagRes.rows[0].id]
        );
      }
      return postId;
    });

    const createdRes = await db.query<RawPostRow>(
      `SELECT
         p.id, p.author_id, p.category_id, p.title, p.slug, p.excerpt, p.cover_image,
         p.body, p.location, p.coordinates, p.reading_time, p.status, p.featured,
         p.published_at, p.created_at, p.updated_at,
         u.username AS author_username, u.display_name AS author_display_name,
         u.avatar_url AS author_avatar_url, u.bio AS author_bio, u.location AS author_location,
         c.name AS category_name, c.slug AS category_slug,
         0::int AS comment_count
       FROM posts p
       JOIN users u ON u.id = p.author_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = $1`,
      [createdId]
    );
    const tagsMap = await fetchTagsForPostIds([createdId]);

    res.status(201).json({
      post: serializePost(createdRes.rows[0], tagsMap.get(createdId) || [], true),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId) || postId <= 0) {
      throw new AppError(400, 'Invalid post ID.', 'INVALID_ID');
    }

    const db = getDb();
    const existingRes = await db.query<{
      id: number;
      author_id: number;
      title: string;
      slug: string;
      excerpt: string;
      cover_image: string;
      body: string;
      category_id: number | null;
      location: string;
      coordinates: string;
      reading_time: number;
      status: 'draft' | 'published';
      featured: boolean;
      published_at: string | null;
    }>('SELECT * FROM posts WHERE id = $1 LIMIT 1', [postId]);

    const existing = existingRes.rows[0];
    if (!existing) {
      throw new AppError(404, 'Travel story not found.', 'NOT_FOUND');
    }

    if (existing.author_id !== req.user!.id) {
      throw new AppError(403, 'You do not have permission to edit another author\'s story.', 'FORBIDDEN');
    }

    const parsed = postUpdateSchema.parse(req.body);
    const title = parsed.title !== undefined ? sanitizePlainText(parsed.title) : existing.title;
    const excerpt = parsed.excerpt !== undefined ? sanitizePlainText(parsed.excerpt) : existing.excerpt;
    const body = parsed.body !== undefined ? sanitizeArticleBody(parsed.body) : existing.body;
    const location = parsed.location !== undefined ? sanitizePlainText(parsed.location) : existing.location;
    const coordinates =
      parsed.coordinates !== undefined ? sanitizePlainText(parsed.coordinates) : existing.coordinates;
    const coverImage =
      parsed.coverImage !== undefined ? parsed.coverImage.trim() : existing.cover_image;

    if (!isValidImageUrl(coverImage)) {
      throw new AppError(400, 'Cover image must be a valid http(s) URL or uploaded image path.', 'INVALID_IMAGE');
    }

    const categoryId = parsed.categoryId !== undefined ? parsed.categoryId : existing.category_id;
    if (categoryId) {
      const catCheck = await db.query('SELECT id FROM categories WHERE id = $1 LIMIT 1', [categoryId]);
      if (catCheck.rows.length === 0) {
        throw new AppError(400, 'Selected category does not exist.', 'INVALID_CATEGORY');
      }
    }

    const status = parsed.status ?? existing.status;
    const featured = parsed.featured ?? existing.featured;
    const readingTime = parsed.readingTime ?? computeReadingTime(body);
    const slug =
      parsed.title && parsed.title !== existing.title
        ? await generateUniqueSlug(title, postId)
        : existing.slug;

    let publishedAt = existing.published_at;
    if (status === 'published' && !publishedAt) {
      publishedAt = new Date().toISOString();
    } else if (parsed.publishedAt !== undefined) {
      publishedAt = parsed.publishedAt;
    }

    await withTransaction(async (tx) => {
      if (featured && status === 'published' && !existing.featured) {
        await tx.query('UPDATE posts SET featured = FALSE WHERE featured = TRUE AND id <> $1', [postId]);
      }

      await tx.query(
        `UPDATE posts
         SET category_id = $1, title = $2, slug = $3, excerpt = $4, cover_image = $5,
             body = $6, location = $7, coordinates = $8, reading_time = $9,
             status = $10, featured = $11, published_at = $12, updated_at = NOW()
         WHERE id = $13`,
        [
          categoryId ?? null,
          title,
          slug,
          excerpt,
          coverImage,
          body,
          location,
          coordinates,
          readingTime,
          status,
          featured,
          publishedAt,
          postId,
        ]
      );

      if (parsed.tags !== undefined) {
        await tx.query('DELETE FROM post_tags WHERE post_id = $1', [postId]);
        const uniqueTagNames = Array.from(
          new Set(parsed.tags.map((t) => sanitizePlainText(t)).filter(Boolean))
        );
        for (const tagName of uniqueTagNames) {
          const tagSlug = slugify(tagName);
          if (!tagSlug) continue;
          const tagRes = await tx.query<{ id: number }>(
            `INSERT INTO tags (name, slug)
             VALUES ($1, $2)
             ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
             RETURNING id`,
            [tagName, tagSlug]
          );
          await tx.query(
            'INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [postId, tagRes.rows[0].id]
          );
        }
      }
    });

    const updatedRes = await db.query<RawPostRow>(
      `SELECT
         p.id, p.author_id, p.category_id, p.title, p.slug, p.excerpt, p.cover_image,
         p.body, p.location, p.coordinates, p.reading_time, p.status, p.featured,
         p.published_at, p.created_at, p.updated_at,
         u.username AS author_username, u.display_name AS author_display_name,
         u.avatar_url AS author_avatar_url, u.bio AS author_bio, u.location AS author_location,
         c.name AS category_name, c.slug AS category_slug,
         (SELECT COUNT(*)::int FROM comments cm WHERE cm.post_id = p.id) AS comment_count
       FROM posts p
       JOIN users u ON u.id = p.author_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.id = $1`,
      [postId]
    );
    const tagsMap = await fetchTagsForPostIds([postId]);

    res.json({
      post: serializePost(updatedRes.rows[0], tagsMap.get(postId) || [], true),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const postId = Number(req.params.id);
    if (!Number.isInteger(postId) || postId <= 0) {
      throw new AppError(400, 'Invalid post ID.', 'INVALID_ID');
    }

    const db = getDb();
    const existingRes = await db.query<{ id: number; author_id: number }>(
      'SELECT id, author_id FROM posts WHERE id = $1 LIMIT 1',
      [postId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      throw new AppError(404, 'Travel story not found.', 'NOT_FOUND');
    }
    if (existing.author_id !== req.user!.id) {
      throw new AppError(403, 'You do not have permission to delete another author\'s story.', 'FORBIDDEN');
    }

    await db.query('DELETE FROM posts WHERE id = $1', [postId]);
    res.json({ message: 'Story deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
