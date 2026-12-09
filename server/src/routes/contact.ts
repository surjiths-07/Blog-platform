import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../db/index.js';
import { sanitizePlainText } from '../utils/sanitize.js';

const router = Router();

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name (at least 2 characters).').max(120),
  email: z.string().trim().email('Please provide a valid email address.').max(255),
  subject: z.string().trim().min(3, 'Please enter a subject.').max(200),
  message: z.string().trim().min(10, 'Message must be at least 10 characters.').max(3000),
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = contactSchema.parse(req.body);
    const db = getDb();
    const result = await db.query<{ id: number; created_at: string }>(
      `INSERT INTO contact_messages (name, email, subject, message)
       VALUES ($1, $2, $3, $4)
       RETURNING id, created_at`,
      [
        sanitizePlainText(parsed.name),
        sanitizePlainText(parsed.email).toLowerCase(),
        sanitizePlainText(parsed.subject),
        sanitizePlainText(parsed.message),
      ]
    );

    res.status(201).json({
      message: 'Thank you for writing to The Roam Report. Your note has been received.',
      submission: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

export default router;
