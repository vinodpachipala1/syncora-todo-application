import express from 'express';
import { getComments, createComment } from '../controllers/commentController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/:todoId', authenticate, getComments);
router.post('/', authenticate, createComment);

export default router;