import { Router, Response } from 'express';
import { uploadImage } from '../middleware/upload.js';
import { authenticateToken, AuthenticatedRequest } from '../middleware/auth.js';
import { sendSuccess, sendError } from '../utils/response.js';

const router = Router();

router.post('/image', authenticateToken, uploadImage.single('file'), (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    sendError(res, 'No file was uploaded', 400);
    return;
  }

  // Construct URL path
  const fileUrl = `/uploads/${req.file.filename}`;
  sendSuccess(res, {
    url: fileUrl,
    filename: req.file.filename,
    mimetype: req.file.mimetype,
    size: req.file.size,
  }, 'File uploaded successfully', 201);
});

export default router;
