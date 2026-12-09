import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.post('/', requireAuth, imageUpload.single('image'), (req, res, next) => {
  if (!req.file) {
    next(new AppError(400, 'Please attach an image file under the "image" field.', 'NO_FILE'));
    return;
  }
  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    filename: req.file.filename,
    size: req.file.size,
  });
});

export default router;
