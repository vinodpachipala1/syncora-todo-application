import express from 'express';
import { getTodos, createTodo, updateTodo, deleteTodo, getTodoById, approveTask } from '../controllers/todoController.js';

import { authenticate, authorizeTaskAccess } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', authenticate, getTodos);
router.post('/', authenticate, createTodo);

router.get('/:id', authenticate, authorizeTaskAccess, getTodoById);
router.put('/:id', authenticate, authorizeTaskAccess, updateTodo);
router.delete('/:id', authenticate, authorizeTaskAccess, deleteTodo);

router.put('/:id/approve', authenticate, authorizeTaskAccess, approveTask);
export default router;