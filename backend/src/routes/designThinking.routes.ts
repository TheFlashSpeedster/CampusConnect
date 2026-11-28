import { Router } from 'express';
import {
  getDesignThinkingRecords,
  createDesignThinkingRecord,
} from '../controllers/designThinkingController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', getDesignThinkingRecords);
router.post('/', optionalAuth, createDesignThinkingRecord);

export default router;
