import { Router } from 'express';
import { getDb } from '../db/index.js';

const router = Router();

router.get('/categories', async (_req, res, next) => {
  try {
    const db = getDb();
    const result = await db.query<{
      id: number;
      name: string;
      slug: string;
      description: string;
      post_count: number;
    }>(
      `SELECT c.id, c.name, c.slug, c.description,
              COUNT(p.id) FILTER (WHERE p.status = 'published')::int AS post_count
       FROM categories c
       LEFT JOIN posts p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.name ASC`
    );
    res.json({
      categories: result.rows.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description || '',
        postCount: Number(c.post_count || 0),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/tags', async (_req, res, next) => {
  try {
    const db = getDb();
    const result = await db.query<{
      id: number;
      name: string;
      slug: string;
      post_count: number;
    }>(
      `SELECT t.id, t.name, t.slug,
              COUNT(p.id) FILTER (WHERE p.status = 'published')::int AS post_count
       FROM tags t
       LEFT JOIN post_tags pt ON pt.tag_id = t.id
       LEFT JOIN posts p ON p.id = pt.post_id
       GROUP BY t.id
       ORDER BY post_count DESC, t.name ASC`
    );
    res.json({
      tags: result.rows.map((t) => ({
        id: t.id,
        name: t.name,
        slug: t.slug,
        postCount: Number(t.post_count || 0),
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
