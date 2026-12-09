import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { sanitizePlainText } from '../utils/sanitize.js';

const router = Router();

const commentBodySchema = z.object({
  body: z
    .string()
    .trim()
    .min(2, 'Comment must be at least 2 characters.')
    .max(2000, 'Comment cannot exceed 2000 characters.'),
});

interface RawCommentRow {
  id: number;
  post_id: number;
  user_id: number;
  body: string;
  created_at: string;
  updated_at: string;
  username: string;
  display_name: string;
  avatar_url: string;
}

function serializeComment(r: RawCommentRow) {
  return {
    id: r.id,
    postId: r.post_id,
    body: r.body,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    isEdited: new Date(r.updated_at).getTime() - new Date(r.created_at).getTime() > 1500,
    author: {
      id: r.user_id,
      username: r.username,
      displayName: r.display_name,
      avatarUrl: r.avatar_url || '',
    },
  };
}

router.get('/posts/:postId/comments', optionalAuth, async (req, res, next) => {
  try {
    const postId = Number(req.params.postId);
    if (!Number.isInteger(postId) || postId <= 0) {
      throw new AppError(400, 'Invalid post ID.', 'INVALID_ID');
    }

    const db = getDb();
    const postCheck = await db.query<{ id: number; status: string; author_id: number }>(
      'SELECT id, status, author_id FROM posts WHERE id = $1 LIMIT 1',
      [postId]
    );
    const post = postCheck.rows[0];
    if (!post || (post.status === 'draft' && req.user?.id !== post.author_id)) {
      throw new AppError(404, 'Post not found.', 'NOT_FOUND');
    }

    const commentsRes = await db.query<RawCommentRow>(
      `SELECT c.id, c.post_id, c.user_id, c.body, c.created_at, c.updated_at,
              u.username, u.display_name, u.avatar_url
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.post_id = $1
       ORDER BY c.created_at ASC, c.id ASC`,
      [postId]
    );

    res.json({
      comments: commentsRes.rows.map(serializeComment),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/posts/:postId/comments', requireAuth, async (req, res, next) => {
  try {
    const postId = Number(req.params.postId);
    if (!Number.isInteger(postId) || postId <= 0) {
      throw new AppError(400, 'Invalid post ID.', 'INVALID_ID');
    }

    const parsed = commentBodySchema.parse(req.body);
    const body = sanitizePlainText(parsed.body);
    if (body.length < 2) {
      throw new AppError(400, 'Comment must be at least 2 characters.', 'VALIDATION_ERROR');
    }

    const db = getDb();
    const postCheck = await db.query<{ id: number; status: string; author_id: number }>(
      'SELECT id, status, author_id FROM posts WHERE id = $1 LIMIT 1',
      [postId]
    );
    const post = postCheck.rows[0];
    if (!post || (post.status === 'draft' && req.user!.id !== post.author_id)) {
      throw new AppError(404, 'Post not found.', 'NOT_FOUND');
    }

    const insertRes = await db.query<{ id: number }>(
      'INSERT INTO comments (post_id, user_id, body) VALUES ($1, $2, $3) RETURNING id',
      [postId, req.user!.id, body]
    );

    const createdRes = await db.query<RawCommentRow>(
      `SELECT c.id, c.post_id, c.user_id, c.body, c.created_at, c.updated_at,
              u.username, u.display_name, u.avatar_url
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.id = $1`,
      [insertRes.rows[0].id]
    );

    res.status(201).json({
      comment: serializeComment(createdRes.rows[0]),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/comments/:id', requireAuth, async (req, res, next) => {
  try {
    const commentId = Number(req.params.id);
    if (!Number.isInteger(commentId) || commentId <= 0) {
      throw new AppError(400, 'Invalid comment ID.', 'INVALID_ID');
    }

    const parsed = commentBodySchema.parse(req.body);
    const body = sanitizePlainText(parsed.body);
    if (body.length < 2) {
      throw new AppError(400, 'Comment must be at least 2 characters.', 'VALIDATION_ERROR');
    }

    const db = getDb();
    const existingRes = await db.query<{ id: number; user_id: number }>(
      'SELECT id, user_id FROM comments WHERE id = $1 LIMIT 1',
      [commentId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      throw new AppError(404, 'Comment not found.', 'NOT_FOUND');
    }
    if (existing.user_id !== req.user!.id) {
      throw new AppError(403, 'You can only edit your own comments.', 'FORBIDDEN');
    }

    await db.query(
      'UPDATE comments SET body = $1, updated_at = NOW() WHERE id = $2',
      [body, commentId]
    );

    const updatedRes = await db.query<RawCommentRow>(
      `SELECT c.id, c.post_id, c.user_id, c.body, c.created_at, c.updated_at,
              u.username, u.display_name, u.avatar_url
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.id = $1`,
      [commentId]
    );

    res.json({
      comment: serializeComment(updatedRes.rows[0]),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/comments/:id', requireAuth, async (req, res, next) => {
  try {
    const commentId = Number(req.params.id);
    if (!Number.isInteger(commentId) || commentId <= 0) {
      throw new AppError(400, 'Invalid comment ID.', 'INVALID_ID');
    }

    const db = getDb();
    const existingRes = await db.query<{ id: number; user_id: number }>(
      'SELECT id, user_id FROM comments WHERE id = $1 LIMIT 1',
      [commentId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      throw new AppError(404, 'Comment not found.', 'NOT_FOUND');
    }
    if (existing.user_id !== req.user!.id) {
      throw new AppError(403, 'You can only delete your own comments.', 'FORBIDDEN');
    }

    await db.query('DELETE FROM comments WHERE id = $1', [commentId]);
    res.json({ message: 'Comment deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

export default router;
